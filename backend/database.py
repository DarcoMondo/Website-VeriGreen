from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate

db = SQLAlchemy()
migrate = Migrate()

def init_db(app):
    """Initialize the database with the Flask app."""
    database_url = app.config.get('SQLALCHEMY_DATABASE_URI')
    if not database_url:
        import os
        database_url = os.getenv('DATABASE_URL', 'sqlite:///verigreen.db')
        app.config['SQLALCHEMY_DATABASE_URI'] = database_url

    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
        'pool_pre_ping': True,
        'pool_recycle': 300,
    }

    db.init_app(app)
    migrate.init_app(app, db)

    with app.app_context():
        from models import Audit  # noqa: F401
        db.create_all()
