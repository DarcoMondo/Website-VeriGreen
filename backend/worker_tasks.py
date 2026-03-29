import logging
import os

from flask import current_app

from database import db
from models import Audit
from services.auditor_service import AuditorService
from services.pdf_extractor import PDFExtractor

logger = logging.getLogger(__name__)


def _remove_artifact_file(audit: Audit, *, audit_id: int | None = None) -> None:
    if not audit or not audit.artifact_path:
        return
    folder = current_app.config['UPLOAD_FOLDER']
    path = os.path.join(folder, audit.artifact_path)
    aid = audit_id if audit_id is not None else getattr(audit, 'id', None)
    prefix = f"audit_id={aid} " if aid is not None else ""
    if os.path.isfile(path):
        try:
            os.remove(path)
            logger.debug("%sPDF pipeline | artifact file removed path=%s", prefix, path)
        except OSError as oe:
            logger.warning("%sPDF pipeline | could not remove artifact %s: %s", prefix, path, oe)
    audit.artifact_path = None


def run_audit_pipeline(audit_id: int) -> None:
    """Extract PDF, run AI audit, persist results. Expects Flask app context."""
    audit = db.session.get(Audit, audit_id)
    if not audit:
        logger.warning("PDF pipeline | audit_id=%s phase=load state=missing_audit", audit_id)
        return
    cur = audit.status or 'unknown'
    logger.info(
        "PDF pipeline | audit_id=%s phase=load state=%s uuid=%s artifact=%s",
        audit_id,
        cur,
        audit.uuid,
        bool(audit.artifact_path),
    )
    if audit.status == 'completed':
        logger.info("PDF pipeline | audit_id=%s phase=skip state=already_completed", audit_id)
        return

    if not audit.artifact_path:
        audit.status = 'failed'
        audit.processing_error = 'Missing uploaded file'
        db.session.commit()
        logger.error(
            "PDF pipeline | audit_id=%s phase=validate state=failed err=missing_artifact committed=1",
            audit_id,
        )
        return

    filepath = os.path.join(current_app.config['UPLOAD_FOLDER'], audit.artifact_path)

    try:
        logger.info(
            "PDF pipeline | audit_id=%s phase=start uuid=%s company=%r industry=%r file=%r",
            audit_id,
            audit.uuid,
            audit.company_name,
            audit.industry,
            audit.file_name,
        )
        audit.status = 'processing'
        audit.processing_error = None
        db.session.commit()
        logger.info(
            "PDF pipeline | audit_id=%s phase=db state=processing committed=1",
            audit_id,
        )

        if not os.path.isfile(filepath):
            raise FileNotFoundError('Uploaded file not found on server')

        try:
            fsize = os.path.getsize(filepath)
        except OSError:
            fsize = -1
        logger.info(
            "PDF pipeline | audit_id=%s phase=extract path=%s size_bytes=%s",
            audit_id,
            os.path.basename(filepath),
            fsize,
        )

        pdf_extractor = PDFExtractor()
        extracted_text, page_count = pdf_extractor.extract_text(filepath, audit_id=audit_id)

        if not extracted_text:
            raise ValueError('Could not extract text from PDF')

        logger.info(
            "PDF pipeline | audit_id=%s phase=extract_done pages=%s chars=%s",
            audit_id,
            page_count,
            len(extracted_text),
        )

        lang = (audit.analysis_language or 'en').strip().lower()
        if lang not in ('en', 'it'):
            lang = 'en'

        logger.info(
            "PDF pipeline | audit_id=%s phase=auditor_init language=%s",
            audit_id,
            lang,
        )
        auditor = AuditorService()
        if not auditor._genai_client:
            logger.error(
                "PDF pipeline | audit_id=%s phase=auditor_init err=no_gemini_client "
                "(check GOOGLE_API_KEY on worker)",
                audit_id,
            )
        audit_result = auditor.run_audit(
            company_name=audit.company_name,
            industry=audit.industry,
            turnover=float(audit.turnover) if audit.turnover is not None else 0,
            pdf_text=extracted_text,
            language=lang,
            audit_id=audit_id,
        )

        confidence_score = audit_result.get('regulatoryExposureIndicator', {}).get('confidenceIndicator', 0.5)
        risk_level = audit_result.get('regulatoryExposureIndicator', {}).get('level', 'medium')

        audit.results = audit_result
        audit.file_pages = page_count
        audit.confidence_score = confidence_score
        audit.risk_level = risk_level
        audit.status = 'completed'
        audit.processing_error = None
        _remove_artifact_file(audit, audit_id=audit_id)
        db.session.commit()
        logger.info(
            "PDF pipeline | audit_id=%s phase=db state=completed committed=1 risk=%s confidence=%s",
            audit_id,
            risk_level,
            confidence_score,
        )
    except Exception as e:
        err_type = type(e).__name__
        err_msg = (str(e) or 'Unknown error')[:500]
        logger.exception(
            "PDF pipeline | audit_id=%s phase=error type=%s msg=%s (traceback below)",
            audit_id,
            err_type,
            err_msg,
        )
        db.session.rollback()
        audit = db.session.get(Audit, audit_id)
        if audit:
            audit.status = 'failed'
            audit.processing_error = (str(e) or 'Unknown error')[:2000]
            _remove_artifact_file(audit, audit_id=audit_id)
            db.session.commit()
            logger.error(
                "PDF pipeline | audit_id=%s phase=db state=failed committed=1 processing_error_stored=1",
                audit_id,
            )
        else:
            logger.error(
                "PDF pipeline | audit_id=%s phase=db state=failed err=could_not_reload_audit_after_rollback",
                audit_id,
            )


def process_audit_job(audit_id: int) -> None:
    """RQ worker entrypoint."""
    from app import app

    logger.info("Worker RQ | audit_id=%s phase=job_entry (entering app context)", audit_id)
    with app.app_context():
        run_audit_pipeline(audit_id)
    logger.info("Worker RQ | audit_id=%s phase=job_exit (finished run_audit_pipeline)", audit_id)
