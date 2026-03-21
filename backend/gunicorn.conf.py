# Gunicorn config — fixes DB connection issues with --preload + multiple workers
# After fork, each worker must create its own DB connections (parent's are inherited but broken)

def post_fork(server, worker):
    """Dispose DB engine so worker creates fresh connections after fork."""
    from database import db
    db.engine.dispose()
