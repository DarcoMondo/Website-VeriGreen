import logging
import os
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
from dotenv import load_dotenv
from services.auditor_service import AuditorService
from services.pdf_extractor import PDFExtractor
from middleware.auth import require_auth
from database import db, init_db

# Load environment variables from .env file in project root
env_paths = [
    os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env'),
    os.path.join(os.path.dirname(__file__), '.env'),
    '.env'
]
env_loaded = False
for env_path in env_paths:
    if os.path.exists(env_path):
        load_dotenv(env_path)
        env_loaded = True
        break
if not env_loaded:
    load_dotenv()

app = Flask(__name__)
# Prod: nginx aggiunge CORS. Dev: Flask-CORS (evitare header duplicati)
if os.getenv('FLASK_ENV') != 'production':
    CORS(app, origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://verigreen.ddns.net",
        "http://verigreen.ddns.net",
    ], allow_headers=["Content-Type", "Authorization", "Accept"])

UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'pdf'}

UPLOAD_FOLDER_ABS = os.path.abspath(UPLOAD_FOLDER)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER_ABS
app.config['MAX_CONTENT_LENGTH'] = 100 * 1024 * 1024  # 100MB

# Database configuration (database.py handles postgres:// -> postgresql://)
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv(
    'DATABASE_URL', 'sqlite:///verigreen.db'
)

os.makedirs(UPLOAD_FOLDER_ABS, exist_ok=True)

# Initialize database
init_db(app)

# Import models AFTER db init
from sqlalchemy import text
from models import Audit, User

logger = logging.getLogger(__name__)


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def get_or_create_user(user_sub):
    """Get user by sub, or create with default limits (Free: 3 docs, 3 scans/day)."""
    user = db.session.get(User, user_sub)
    if not user:
        user = User(user_sub=user_sub, document_limit=3, scans_limit=3)
        db.session.add(user)
        db.session.commit()
    return user


def count_audits_today(user_sub):
    """Count audits created today (UTC) for this user."""
    start_of_day = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    r = db.session.execute(
        text("SELECT COUNT(*) FROM audits WHERE user_sub = :sub AND created_at >= :start"),
        {"sub": user_sub, "start": start_of_day}
    ).scalar()
    return r or 0


# ============================================================
# HEALTH
# ============================================================
@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "healthy"}), 200


@app.route('/health/db', methods=['GET'])
def health_db():
    """Check database connectivity (no auth, for debugging)."""
    try:
        db.session.execute(text("SELECT 1"))
        return jsonify({"status": "ok", "database": "connected"}), 200
    except Exception as e:
        logger.exception("health_db: %s", e)
        return jsonify({"status": "error", "database": str(e)}), 500


# ============================================================
# CONTACT FORM (persistent log file on server: /var/log/verigreen-contact.log)
# ============================================================
CONTACT_LOG_FILE = os.getenv('CONTACT_LOG_FILE', '/var/log/verigreen-contact.log')


def append_contact_log(name, email, message, plan, user_sub=None, user_email=None):
    """Append one line per contact to a persistent log file. Returns (success, error_message)."""
    import json
    log_dir = os.path.dirname(CONTACT_LOG_FILE)
    if log_dir:
        os.makedirs(log_dir, exist_ok=True)
    record = {
        'ts': datetime.now(timezone.utc).isoformat(),
        'plan': plan,
        'name': name,
        'email': email,
        'message': message,
        'userSub': user_sub,
        'userEmail': user_email,
    }
    line = json.dumps(record, ensure_ascii=False) + '\n'
    try:
        with open(CONTACT_LOG_FILE, 'a', encoding='utf-8') as f:
            f.write(line)
        return True, None
    except Exception as e:
        return False, str(e)


@app.route('/api/contact', methods=['POST'])
def contact():
    """Accept contact form and append one log line to persistent file."""
    try:
        data = request.get_json() or {}
        name = (data.get('name') or '').strip()
        email = (data.get('email') or '').strip()
        message = (data.get('message') or '').strip()
        plan = (data.get('plan') or 'Not specified').strip()
        user_sub = (data.get('userSub') or None)
        user_email = (data.get('userEmail') or None)

        if not name or not email:
            return jsonify({"error": "Name and email are required"}), 400

        success, err = append_contact_log(name, email, message, plan, user_sub=user_sub, user_email=user_email)
        if not success:
            return jsonify({"error": f"Failed to write log: {err}"}), 500

        return jsonify({"message": "Message sent successfully"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================================
# USER LIMITS (document/scans per day)
# ============================================================
@app.route('/api/user/limits', methods=['GET'])
@require_auth
def user_limits():
    """Return current user's document/scans limits and usage for today."""
    try:
        user_sub = request.user.get('sub')
        if not user_sub:
            return jsonify({"error": "User sub missing"}), 401
        user = get_or_create_user(user_sub)
        used_today = count_audits_today(user_sub)
        return jsonify({
            'documentLimit': user.document_limit,
            'scansLimit': user.scans_limit,
            'documentsUsedToday': used_today,
            'scansUsedToday': used_today,
        }), 200
    except Exception as e:
        db.session.rollback()
        logger.exception("user_limits: %s", e)
        return jsonify({"error": str(e)}), 500


# ============================================================
# UPLOAD & AUDIT (now saves to DB)
# ============================================================
@app.route('/api/upload', methods=['POST'])
@require_auth
def upload_file():
    try:
        # Enforce daily limits (documents + scans per day)
        user = get_or_create_user(request.user['sub'])
        used_today = count_audits_today(request.user['sub'])
        if used_today >= user.document_limit or used_today >= user.scans_limit:
            return jsonify({
                "error": "You have reached your plan's daily limit. Contact us to upgrade.",
                "code": "LIMIT_EXCEEDED",
                "documentLimit": user.document_limit,
                "scansLimit": user.scans_limit,
                "usedToday": used_today,
            }), 402

        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400

        file = request.files['file']
        company_name = request.form.get('companyName', '')
        industry = request.form.get('industry', '')
        turnover = request.form.get('turnover', '0')
        language = (request.form.get('language') or 'en').strip().lower()
        if language not in ('en', 'it'):
            language = 'en'

        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400

        if not allowed_file(file.filename):
            return jsonify({"error": "Only PDF files are allowed"}), 400

        content_length = request.content_length
        max_size = 100 * 1024 * 1024
        if content_length and content_length > max_size:
            return jsonify({"error": f"File size ({content_length / 1024 / 1024:.2f}MB) exceeds maximum allowed size (100MB)"}), 413

        if not company_name or not industry:
            return jsonify({"error": "Company name and industry are required"}), 400

        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
        file.save(filepath)

        # PDF extraction e AuditorService init in parallelo (risparmio ~5–10s)
        with ThreadPoolExecutor(max_workers=2) as ex:
            pdf_future = ex.submit(PDFExtractor().extract_text, filepath)
            auditor_future = ex.submit(AuditorService)
            extracted_text, page_count = pdf_future.result()
            auditor = auditor_future.result()

        if not extracted_text:
            return jsonify({"error": "Could not extract text from PDF"}), 400

        # Run AI audit
        audit_result = auditor.run_audit(
            company_name=company_name,
            industry=industry,
            turnover=float(turnover) if turnover else 0,
            pdf_text=extracted_text,
            language=language,
        )

        # Clean up uploaded file
        if os.path.exists(filepath):
            try:
                os.remove(filepath)
            except Exception:
                pass

        # Extract score and risk level from results
        confidence_score = audit_result.get('regulatoryExposureIndicator', {}).get('confidenceIndicator', 0.5)
        risk_level = audit_result.get('regulatoryExposureIndicator', {}).get('level', 'medium')

        # Save to database
        audit = Audit(
            user_sub=request.user['sub'],
            user_email=request.user.get('email', ''),
            company_name=company_name,
            industry=industry,
            turnover=float(turnover) if turnover else 0,
            file_name=file.filename,
            file_pages=page_count,
            confidence_score=confidence_score,
            risk_level=risk_level,
            results=audit_result,
        )
        db.session.add(audit)
        db.session.commit()

        # Return results with audit ID for frontend reference
        audit_result['auditId'] = audit.id
        audit_result['auditUuid'] = audit.uuid
        return jsonify(audit_result), 200

    except Exception as e:
        db.session.rollback()
        error_msg = str(e)
        if '413' in error_msg or 'Request Entity Too Large' in error_msg:
            return jsonify({"error": "File too large. Maximum size is 100MB."}), 413
        return jsonify({"error": error_msg}), 500


# ============================================================
# AUDIT HISTORY
# ============================================================
@app.route('/api/audits', methods=['GET'])
@require_auth
def list_audits():
    """List all audits for the current user, most recent first."""
    try:
        user_sub = request.user.get('sub')
        if not user_sub:
            return jsonify({"error": "User sub missing"}), 401
        # Raw SQL to avoid ORM/psycopg2 issues with huge results column
        stmt = text("""
            SELECT id, uuid, company_name, industry, turnover, file_name, file_pages,
                   confidence_score, risk_level, created_at
            FROM audits WHERE user_sub = :user_sub ORDER BY created_at DESC
        """)
        rows = db.session.execute(stmt, {"user_sub": user_sub}).fetchall()

        summaries = []
        for r in rows:
            summaries.append({
                'id': r.id,
                'uuid': r.uuid or '',
                'companyName': r.company_name or '',
                'industry': r.industry or '',
                'turnover': r.turnover if r.turnover is not None else 0,
                'fileName': r.file_name or '',
                'filePages': r.file_pages,
                'confidenceScore': r.confidence_score,
                'riskLevel': r.risk_level or 'medium',
                'createdAt': r.created_at.isoformat() if r.created_at else None,
                'remediationCount': 0,
                'greenwashingDetected': False,
            })

        return jsonify({
            "audits": summaries,
            "total": len(summaries)
        }), 200
    except Exception as e:
        db.session.rollback()
        logger.exception("list_audits error: %s", e)
        return jsonify({"error": str(e)}), 500


@app.route('/api/audits/<int:audit_id>', methods=['GET'])
@require_auth
def get_audit(audit_id):
    """Get a specific audit by ID (must belong to current user)."""
    try:
        audit = Audit.query.filter_by(
            id=audit_id,
            user_sub=request.user['sub']
        ).first()

        if not audit:
            return jsonify({"error": "Audit not found"}), 404

        return jsonify(audit.to_dict()), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/audits/<int:audit_id>', methods=['DELETE'])
@require_auth
def delete_audit(audit_id):
    """Delete an audit (must belong to current user)."""
    try:
        audit = Audit.query.filter_by(
            id=audit_id,
            user_sub=request.user['sub']
        ).first()

        if not audit:
            return jsonify({"error": "Audit not found"}), 404

        db.session.delete(audit)
        db.session.commit()
        return jsonify({"message": "Audit deleted"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


# ============================================================
# STATS
# ============================================================
@app.route('/api/stats', methods=['GET'])
@require_auth
def user_stats():
    """Get aggregated stats for the current user."""
    try:
        user_sub = request.user.get('sub')
        if not user_sub:
            return jsonify({"error": "User sub missing"}), 401

        stmt = text("""
            SELECT confidence_score, risk_level, created_at, company_name
            FROM audits WHERE user_sub = :user_sub ORDER BY created_at DESC
        """)
        rows = db.session.execute(stmt, {"user_sub": user_sub}).fetchall()

        if not rows:
            return jsonify({
                "totalAudits": 0,
                "averageScore": None,
                "lastAuditDate": None,
                "riskDistribution": {"low": 0, "medium": 0, "high": 0},
                "scoreTrend": [],
            }), 200

        scores = [r.confidence_score for r in rows if r.confidence_score is not None]
        avg_score = sum(scores) / len(scores) if scores else None

        risk_dist = {"low": 0, "medium": 0, "high": 0}
        for r in rows:
            level = r.risk_level or 'medium'
            if level in risk_dist:
                risk_dist[level] += 1

        trend_rows = list(reversed(rows[:20]))
        score_trend = [
            {
                "date": r.created_at.isoformat() if r.created_at else None,
                "score": round((1 - r.confidence_score) * 100) if r.confidence_score is not None else None,
                "company": r.company_name,
                "riskLevel": r.risk_level,
            }
            for r in trend_rows
        ]

        return jsonify({
            "totalAudits": len(rows),
            "averageScore": round((1 - avg_score) * 100) if avg_score is not None else None,
            "lastAuditDate": rows[0].created_at.isoformat() if rows else None,
            "riskDistribution": risk_dist,
            "scoreTrend": score_trend,
        }), 200
    except Exception as e:
        db.session.rollback()
        logger.exception("user_stats: %s", e)
        return jsonify({"error": str(e)}), 500


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=os.getenv('FLASK_DEBUG', 'False').lower() == 'true')
