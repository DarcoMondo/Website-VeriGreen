import logging
import os

logger = logging.getLogger(__name__)

QUEUE_NAME = 'verigreen_audits'


def enqueue_audit_job(audit_id: int) -> bool:
    """Push audit processing to RQ. Returns False if Redis is unavailable (caller may run sync)."""
    url = (os.getenv('REDIS_URL') or '').strip()
    if not url:
        return False
    try:
        from redis import Redis
        from rq import Queue

        from worker_tasks import process_audit_job

        conn = Redis.from_url(url, socket_connect_timeout=3)
        q = Queue(QUEUE_NAME, connection=conn)
        try:
            job_timeout = int(os.getenv('AUDIT_JOB_TIMEOUT', '14400') or '14400')
        except (TypeError, ValueError):
            job_timeout = 14400
        job_timeout = max(600, job_timeout)
        job = q.enqueue(process_audit_job, audit_id, job_timeout=job_timeout)
        try:
            job_id = job.id
        except Exception:
            job_id = None
        logger.info(
            "RQ queue | audit_id=%s enqueued queue=%s job_id=%s job_timeout_s=%s",
            audit_id,
            QUEUE_NAME,
            job_id,
            job_timeout,
        )
        return True
    except Exception as e:
        logger.warning(
            "RQ queue | audit_id=%s enqueue_failed type=%s err=%s (caller may use background thread)",
            audit_id,
            type(e).__name__,
            e,
        )
        return False
