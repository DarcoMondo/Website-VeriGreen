#!/usr/bin/env python3
"""RQ worker process (separate from Gunicorn — required for reliable Gemini SDK usage)."""
import os

from redis import Redis
from rq import Queue, Worker

from services.audit_queue import QUEUE_NAME

if __name__ == '__main__':
    redis_url = os.getenv('REDIS_URL', 'redis://127.0.0.1:6379/0')
    conn = Redis.from_url(redis_url)
    queue = Queue(QUEUE_NAME, connection=conn)
    worker = Worker([queue], connection=conn)
    worker.work()
