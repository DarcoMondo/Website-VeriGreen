import logging
import os

from flask import current_app

from database import db
from models import Audit
from services.auditor_service import AuditorService
from services.pdf_extractor import PDFExtractor

logger = logging.getLogger(__name__)


def _remove_artifact_file(audit: Audit) -> None:
    if not audit or not audit.artifact_path:
        return
    folder = current_app.config['UPLOAD_FOLDER']
    path = os.path.join(folder, audit.artifact_path)
    if os.path.isfile(path):
        try:
            os.remove(path)
        except OSError:
            pass
    audit.artifact_path = None


def run_audit_pipeline(audit_id: int) -> None:
    """Extract PDF, run AI audit, persist results. Expects Flask app context."""
    audit = db.session.get(Audit, audit_id)
    if not audit:
        return
    if audit.status == 'completed':
        return

    if not audit.artifact_path:
        audit.status = 'failed'
        audit.processing_error = 'Missing uploaded file'
        db.session.commit()
        return

    filepath = os.path.join(current_app.config['UPLOAD_FOLDER'], audit.artifact_path)

    try:
        audit.status = 'processing'
        audit.processing_error = None
        db.session.commit()

        if not os.path.isfile(filepath):
            raise FileNotFoundError('Uploaded file not found on server')

        pdf_extractor = PDFExtractor()
        extracted_text, page_count = pdf_extractor.extract_text(filepath)

        if not extracted_text:
            raise ValueError('Could not extract text from PDF')

        lang = (audit.analysis_language or 'en').strip().lower()
        if lang not in ('en', 'it'):
            lang = 'en'

        auditor = AuditorService()
        audit_result = auditor.run_audit(
            company_name=audit.company_name,
            industry=audit.industry,
            turnover=float(audit.turnover) if audit.turnover is not None else 0,
            pdf_text=extracted_text,
            language=lang,
        )

        confidence_score = audit_result.get('regulatoryExposureIndicator', {}).get('confidenceIndicator', 0.5)
        risk_level = audit_result.get('regulatoryExposureIndicator', {}).get('level', 'medium')

        audit.results = audit_result
        audit.file_pages = page_count
        audit.confidence_score = confidence_score
        audit.risk_level = risk_level
        audit.status = 'completed'
        audit.processing_error = None
        _remove_artifact_file(audit)
        db.session.commit()
    except Exception as e:
        logger.exception("run_audit_pipeline failed audit_id=%s", audit_id)
        db.session.rollback()
        audit = db.session.get(Audit, audit_id)
        if audit:
            audit.status = 'failed'
            audit.processing_error = (str(e) or 'Unknown error')[:2000]
            _remove_artifact_file(audit)
            db.session.commit()


def process_audit_job(audit_id: int) -> None:
    """RQ worker entrypoint."""
    from app import app

    with app.app_context():
        run_audit_pipeline(audit_id)
