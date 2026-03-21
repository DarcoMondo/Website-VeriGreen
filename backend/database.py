import logging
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
        from models import Audit, User  # noqa: F401
        try:
            db.create_all()
            logger.info("Database tables created/verified successfully")
        except Exception as e:
            # Multiple gunicorn workers may race to create tables simultaneously.
            # If the table already exists, this is safe to ignore.
            logger.warning(f"db.create_all() warning (safe to ignore if tables exist): {e}")
            db.session.rollback()
