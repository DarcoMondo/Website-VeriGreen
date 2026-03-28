import logging
from datetime import datetime, timezone

from flask_sqlalchemy import SQLAlchemy

logger = logging.getLogger(__name__)

db = SQLAlchemy()


def init_db(app):
    """Initialize the database with the Flask app."""
    import os
    database_url = app.config.get('SQLALCHEMY_DATABASE_URI')
    if not database_url:
        database_url = os.getenv('DATABASE_URL', 'sqlite:///verigreen.db')
    # SQLAlchemy 1.4+ requires postgresql:// (not postgres://)
    if database_url and database_url.startswith('postgres://'):
        database_url = 'postgresql://' + database_url[9:]
    app.config['SQLALCHEMY_DATABASE_URI'] = database_url

    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
        'pool_pre_ping': True,
        'pool_recycle': 300,
    }

    db.init_app(app)

    with app.app_context():
        from models import Audit, User, UploadQuotaLog  # noqa: F401
        try:
            db.create_all()
            logger.info("Database tables created/verified successfully")
        except Exception as e:
            # Multiple gunicorn workers may race to create tables simultaneously.
            # If the table already exists, this is safe to ignore.
            logger.warning(f"db.create_all() warning (safe to ignore if tables exist): {e}")
            db.session.rollback()
        _migrate_audits_columns(app)
        _migrate_upload_quota_log_backfill(app)


def _migrate_audits_columns(app):
    """Add columns introduced after first deploy (SQLite + PostgreSQL)."""
    from sqlalchemy import inspect, text

    try:
        inspector = inspect(db.engine)
        if not inspector.has_table('audits'):
            return
        cols = {c['name'] for c in inspector.get_columns('audits')}
        alters = []
        if 'status' not in cols:
            alters.append(
                "ALTER TABLE audits ADD COLUMN status VARCHAR(32) NOT NULL DEFAULT 'completed'"
            )
        if 'processing_error' not in cols:
            alters.append("ALTER TABLE audits ADD COLUMN processing_error TEXT")
        if 'artifact_path' not in cols:
            alters.append("ALTER TABLE audits ADD COLUMN artifact_path VARCHAR(512)")
        if 'analysis_language' not in cols:
            alters.append(
                "ALTER TABLE audits ADD COLUMN analysis_language VARCHAR(10) NOT NULL DEFAULT 'en'"
            )
        for sql in alters:
            try:
                db.session.execute(text(sql))
                db.session.commit()
            except Exception as ex:
                db.session.rollback()
                logger.debug("audits migration stmt skipped (often duplicate column): %s — %s", sql[:48], ex)
        if alters:
            logger.info("Applied audits schema migrations (attempted %s statements)", len(alters))
    except Exception as e:
        db.session.rollback()
        logger.warning("audits schema migration (safe to ignore if columns exist): %s", e)


def _migrate_upload_quota_log_backfill(app):
    """If upload_quota_log is empty, seed today's uploads from audits (one-time after deploy)."""
    from sqlalchemy import inspect, text

    try:
        inspector = inspect(db.engine)
        if not inspector.has_table('upload_quota_log'):
            return
        n = db.session.execute(text('SELECT COUNT(*) FROM upload_quota_log')).scalar() or 0
        if n > 0:
            return
        start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
        db.session.execute(
            text(
                """
                INSERT INTO upload_quota_log (user_sub, created_at)
                SELECT user_sub, created_at FROM audits WHERE created_at >= :start
                """
            ),
            {'start': start},
        )
        db.session.commit()
        logger.info('Backfilled upload_quota_log from audits created today (UTC)')
    except Exception as e:
        db.session.rollback()
        logger.warning('upload_quota_log backfill (safe to ignore if already populated): %s', e)
