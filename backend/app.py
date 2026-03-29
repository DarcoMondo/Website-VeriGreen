import logging
import os
import threading
from datetime import datetime, timezone
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
from dotenv import load_dotenv
from services.audit_queue import enqueue_audit_job
from services.audit_lifecycle import reconcile_stuck_audits_for_user
from middleware.auth import require_auth
from database import db, init_db
from botocore.exceptions import ClientError, NoCredentialsError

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
from models import Audit, User, UploadQuotaLog

logger = logging.getLogger(__name__)


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def infer_plan_tier(document_limit: int, scans_limit: int) -> str:
    """Map stored limits to a plan tier for the client UI (must match landing tiers)."""
    d, s = int(document_limit), int(scans_limit)
    if d == 3 and s == 3:
        return 'free'
    if d == 50 and s == 50:
        return 'pro'
    if d == 200 and s == 200:
        return 'business'
    # Treat very high limits as enterprise / unlimited-style
    if min(d, s) >= 5000 or max(d, s) >= 10000:
        return 'enterprise'
    return 'custom'


def get_or_create_user(user_sub):
    """Get user by sub, or create with default limits (Free: 3 docs, 3 scans/day)."""
    user = db.session.get(User, user_sub)
    if not user:
        user = User(user_sub=user_sub, document_limit=3, scans_limit=3)
        db.session.add(user)
        db.session.commit()
    return user


def count_uploads_today(user_sub):
    """Upload events today (UTC). Not reduced when user deletes an audit."""
    start_of_day = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    r = db.session.execute(
        text(
            "SELECT COUNT(*) FROM upload_quota_log WHERE user_sub = :sub AND created_at >= :start"
        ),
        {"sub": user_sub, "start": start_of_day},
    ).scalar()
    return int(r or 0)


def count_user_audits(user_sub):
    """Current audits in history (deleting one frees a slot up to plan cap)."""
    r = db.session.execute(
        text("SELECT COUNT(*) FROM audits WHERE user_sub = :sub"),
        {"sub": user_sub},
    ).scalar()
    return int(r or 0)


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
        used_today = count_uploads_today(user_sub)
        in_history = count_user_audits(user_sub)
        cap = user.document_limit
        return jsonify({
            'documentLimit': cap,
            'historyLimit': cap,
            'documentsUsedToday': used_today,
            'documentsInHistory': in_history,
            'scansLimit': user.scans_limit,
            'scansUsedToday': used_today,
            'planTier': infer_plan_tier(user.document_limit, user.scans_limit),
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
        user = get_or_create_user(request.user['sub'])
        used_today = count_uploads_today(request.user['sub'])
        in_history = count_user_audits(request.user['sub'])
        cap = user.document_limit

        if used_today >= cap:
            return jsonify({
                "error": "You have reached your plan's daily upload limit (UTC). It resets at midnight UTC.",
                "code": "DAILY_LIMIT_EXCEEDED",
                "documentLimit": cap,
                "historyLimit": cap,
                "documentsUsedToday": used_today,
                "documentsInHistory": in_history,
            }), 402

        if in_history >= cap:
            return jsonify({
                "error": "Your history is full for this plan. Delete an audit to free a slot, or upgrade.",
                "code": "HISTORY_LIMIT_EXCEEDED",
                "documentLimit": cap,
                "historyLimit": cap,
                "documentsUsedToday": used_today,
                "documentsInHistory": in_history,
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

        os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

        audit = Audit(
            user_sub=request.user['sub'],
            user_email=request.user.get('email', ''),
            company_name=company_name,
            industry=industry,
            turnover=float(turnover) if turnover else 0,
            file_name=file.filename,
            file_pages=None,
            confidence_score=None,
            risk_level='pending',
            status='pending',
            results={},
            analysis_language=language,
        )
        db.session.add(audit)
        db.session.flush()

        safe_base = secure_filename(file.filename) or 'report.pdf'
        artifact_name = f"{audit.uuid}_{safe_base}"
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], artifact_name)
        file.save(filepath)
        audit.artifact_path = artifact_name
        log_ts = audit.created_at or datetime.now(timezone.utc)
        db.session.add(
            UploadQuotaLog(user_sub=request.user['sub'], created_at=log_ts)
        )
        db.session.commit()

        from worker_tasks import run_audit_pipeline

        def _run_audit_background(aid: int):
            with app.app_context():
                try:
                    logger.info("Thread background | PDF job started audit_id=%s", aid)
                    run_audit_pipeline(aid)
                except Exception as bg_err:
                    logger.exception("Background audit %s failed: %s", aid, bg_err)

        if enqueue_audit_job(audit.id):
            logger.info(
                "Upload | PDF audit_id=%s uuid=%s queued on Redis (RQ worker)",
                audit.id,
                audit.uuid,
            )
        else:
            logger.info(
                "Upload | PDF audit_id=%s uuid=%s processing started in background thread (no Redis)",
                audit.id,
                audit.uuid,
            )
            threading.Thread(
                target=_run_audit_background,
                args=(audit.id,),
                daemon=True,
                name=f"audit-{audit.id}",
            ).start()

        return jsonify({
            'auditId': audit.id,
            'auditUuid': audit.uuid,
            'status': 'pending',
            'async': True,
            'message': 'Audit is processing in the background. Check history for status.',
        }), 202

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
        reconcile_stuck_audits_for_user(db.session, user_sub)
        # Raw SQL to avoid ORM/psycopg2 issues with huge results column
        stmt = text("""
            SELECT id, uuid, company_name, industry, turnover, file_name, file_pages,
                   confidence_score, risk_level, created_at, status
            FROM audits WHERE user_sub = :user_sub ORDER BY created_at DESC
        """)
        rows = db.session.execute(stmt, {"user_sub": user_sub}).mappings().all()

        summaries = []
        for r in rows:
            st = r.get('status') or 'completed'
            summaries.append({
                'id': r['id'],
                'uuid': r['uuid'] or '',
                'companyName': r['company_name'] or '',
                'industry': r['industry'] or '',
                'turnover': r['turnover'] if r['turnover'] is not None else 0,
                'fileName': r['file_name'] or '',
                'filePages': r['file_pages'],
                'confidenceScore': r['confidence_score'],
                'riskLevel': r['risk_level'] or ('pending' if st in ('pending', 'processing') else 'medium'),
                'status': st,
                'createdAt': r['created_at'].isoformat() if r['created_at'] else None,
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
        reconcile_stuck_audits_for_user(db.session, request.user['sub'])
        audit = Audit.query.filter_by(
            id=audit_id,
            user_sub=request.user['sub']
        ).first()

        if not audit:
            return jsonify({"error": "Audit not found"}), 404

        payload = audit.to_dict()
        st = audit.status or 'completed'
        if st in ('pending', 'processing'):
            payload['results'] = payload.get('results') or {}
        if st == 'failed':
            payload['error'] = audit.processing_error
        return jsonify(payload), 200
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

        if audit.artifact_path:
            apath = os.path.join(app.config['UPLOAD_FOLDER'], audit.artifact_path)
            if os.path.isfile(apath):
                try:
                    os.remove(apath)
                except OSError:
                    pass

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

        stmt_total = text("SELECT COUNT(*) FROM audits WHERE user_sub = :user_sub")
        total_all = db.session.execute(stmt_total, {"user_sub": user_sub}).scalar() or 0

        stmt_last = text("""
            SELECT created_at FROM audits WHERE user_sub = :user_sub
            ORDER BY created_at DESC LIMIT 1
        """)
        last_any = db.session.execute(stmt_last, {"user_sub": user_sub}).fetchone()
        last_audit_date = last_any[0].isoformat() if last_any and last_any[0] else None

        stmt = text("""
            SELECT confidence_score, risk_level, created_at, company_name
            FROM audits WHERE user_sub = :user_sub
              AND (status IS NULL OR status = 'completed')
            ORDER BY created_at DESC
        """)
        rows = db.session.execute(stmt, {"user_sub": user_sub}).fetchall()

        if total_all == 0:
            return jsonify({
                "totalAudits": 0,
                "averageScore": None,
                "lastAuditDate": None,
                "riskDistribution": {"low": 0, "medium": 0, "high": 0},
                "scoreTrend": [],
            }), 200

        if not rows:
            return jsonify({
                "totalAudits": total_all,
                "averageScore": None,
                "lastAuditDate": last_audit_date,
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
            "totalAudits": total_all,
            "averageScore": round((1 - avg_score) * 100) if avg_score is not None else None,
            "lastAuditDate": last_audit_date,
            "riskDistribution": risk_dist,
            "scoreTrend": score_trend,
        }), 200
    except Exception as e:
        db.session.rollback()
        logger.exception("user_stats: %s", e)
        return jsonify({"error": str(e)}), 500


# ============================================================
# DELETE ACCOUNT (server-side Cognito AdminDeleteUser — no extra OAuth scopes)
# ============================================================
@app.route('/api/account', methods=['DELETE'])
@require_auth
def delete_account():
    """Remove DB rows and PDFs, then delete the Cognito user. Requires IAM cognito-idp:AdminDeleteUser."""
    from services.cognito_admin import admin_delete_user

    data = request.get_json() or {}
    confirmation = (data.get('confirmationEmail') or '').strip().lower()
    token_email = (request.user.get('email') or '').strip().lower()
    if not token_email:
        return jsonify({"error": "Account email not available", "code": "NO_ACCOUNT_EMAIL"}), 400
    if confirmation != token_email:
        return jsonify({"error": "Email does not match", "code": "EMAIL_MISMATCH"}), 400

    user_sub = request.user.get('sub')
    pool_user = (request.user.get('cognito_username') or '').strip()
    if not user_sub:
        return jsonify({"error": "Invalid token"}), 401
    if not pool_user:
        return jsonify({"error": "Cannot resolve Cognito username", "code": "NO_COGNITO_USERNAME"}), 400

    try:
        audits = Audit.query.filter_by(user_sub=user_sub).all()
        for audit in audits:
            if audit.artifact_path:
                apath = os.path.join(app.config['UPLOAD_FOLDER'], audit.artifact_path)
                if os.path.isfile(apath):
                    try:
                        os.remove(apath)
                    except OSError:
                        pass
            db.session.delete(audit)
        db.session.execute(text("DELETE FROM upload_quota_log WHERE user_sub = :sub"), {"sub": user_sub})
        urow = db.session.get(User, user_sub)
        if urow:
            db.session.delete(urow)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        logger.exception("delete_account db: %s", e)
        return jsonify({"error": "Failed to remove account data"}), 500

    try:
        admin_delete_user(pool_user)
    except ClientError as e:
        err_code = (e.response.get('Error') or {}).get('Code', '')
        if err_code == 'UserNotFoundException':
            return jsonify({"message": "Account deleted"}), 200
        logger.exception("delete_account cognito ClientError: %s", err_code)
        if err_code == 'AccessDeniedException':
            return jsonify({
                "error": "Server missing permission to delete login (IAM: cognito-idp:AdminDeleteUser).",
                "code": "ADMIN_DELETE_DISABLED",
            }), 503
        return jsonify({"error": "Failed to remove login account", "code": "COGNITO_DELETE_FAILED"}), 502
    except NoCredentialsError:
        logger.error(
            "delete_account: no AWS credentials in process (Docker needs AWS_ACCESS_KEY_ID/SECRET "
            "or a task/instance role with cognito-idp:AdminDeleteUser)"
        )
        return jsonify({
            "error": "Server has no AWS credentials; cannot call Cognito.",
            "code": "AWS_CREDENTIALS_MISSING",
        }), 503
    except Exception as e:
        logger.exception("delete_account cognito: %s", e)
        return jsonify({"error": "Failed to remove login account", "code": "COGNITO_DELETE_FAILED"}), 502

    return jsonify({"message": "Account deleted"}), 200


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=os.getenv('FLASK_DEBUG', 'False').lower() == 'true')
