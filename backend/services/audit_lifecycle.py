"""Helpers to recover audits left pending/processing when the worker dies or the API hangs."""
import logging
import os
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from models import Audit

logger = logging.getLogger(__name__)


def reconcile_stuck_audits_for_user(session: Session, user_sub: str) -> None:
    """Mark stale pending/processing rows as failed so the UI is not stuck forever.

    - processing: no heartbeat updates for STUCK_PROCESSING_MINUTES (default 8h).
    - pending: never picked up for STUCK_PENDING_MINUTES (default 2h) — usually missing RQ worker.
    """
    if not user_sub:
        return
    now = datetime.now(timezone.utc)
    try:
        proc_min = int(os.getenv('STUCK_PROCESSING_MINUTES', '480') or '480')
    except (TypeError, ValueError):
        proc_min = 480
    try:
        pend_min = int(os.getenv('STUCK_PENDING_MINUTES', '120') or '120')
    except (TypeError, ValueError):
        pend_min = 120

    proc_cutoff = now - timedelta(minutes=max(30, proc_min))
    pend_cutoff = now - timedelta(minutes=max(15, pend_min))

    stuck_processing = (
        session.query(Audit)
        .filter(
            Audit.user_sub == user_sub,
            Audit.status == 'processing',
            Audit.updated_at.isnot(None),
            Audit.updated_at < proc_cutoff,
        )
        .all()
    )
    stuck_pending = (
        session.query(Audit)
        .filter(
            Audit.user_sub == user_sub,
            Audit.status == 'pending',
            Audit.created_at.isnot(None),
            Audit.created_at < pend_cutoff,
        )
        .all()
    )

    if not stuck_processing and not stuck_pending:
        return

    logger.info(
        "Audit reconcile | user_sub=%s… stale_processing=%s stale_pending=%s (marking failed)",
        user_sub[:20],
        len(stuck_processing),
        len(stuck_pending),
    )

    for a in stuck_processing:
        a.status = 'failed'
        a.processing_error = (
            'Processing exceeded the maximum time or was interrupted (worker/API timeout or crash). '
            'Please upload again. If this keeps happening, confirm the RQ worker container is running '
            'and check GOOGLE_API_KEY / Gemini limits.'
        )[:2000]
        logger.warning(
            "Reconciled stuck processing audit id=%s user=%s… updated_at=%s",
            a.id,
            user_sub[:16],
            a.updated_at,
        )

    for a in stuck_pending:
        a.status = 'failed'
        a.processing_error = (
            'This upload was never picked up for processing. The background worker may be stopped '
            'or Redis unreachable. Start the worker service (e.g. docker compose up worker) and try again.'
        )[:2000]
        logger.warning(
            "Reconciled stuck pending audit id=%s user=%s… created_at=%s",
            a.id,
            user_sub[:16],
            a.created_at,
        )

    session.commit()
