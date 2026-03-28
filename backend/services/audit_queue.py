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
        q.enqueue(process_audit_job, audit_id, job_timeout=7200)
        logger.info(
            "RQ queue | PDF audit job enqueued audit_id=%s queue=%s",
            audit_id,
            QUEUE_NAME,
        )
        return True
    except Exception as e:
        logger.warning("RQ enqueue failed; falling back to synchronous processing: %s", e)
        return False
