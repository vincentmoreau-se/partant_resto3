import os
from flask import Flask, jsonify
from flask_cors import CORS
from .extensions import db, jwt, scheduler as apscheduler
from .routes import auth as auth_bp
from .routes import teams as teams_bp
from .routes import restaurants as restaurants_bp
from .routes import proposals as proposals_bp
from .routes import responses as responses_bp
from .routes import notifications as notifications_bp


def create_app():
    app = Flask(__name__)

    # Config
    basedir = os.path.abspath(os.path.dirname(__file__))
    app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{os.path.join(basedir, '..', 'resto.db')}"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JWT_SECRET_KEY"] = os.environ.get("JWT_SECRET_KEY", "change-me-in-production-please")
    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = False  # tokens don't expire for dev convenience

    # Extensions
    db.init_app(app)
    jwt.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Blueprints
    app.register_blueprint(auth_bp.bp, url_prefix="/api/auth")
    app.register_blueprint(teams_bp.bp, url_prefix="/api/teams")
    app.register_blueprint(restaurants_bp.bp, url_prefix="/api/restaurants")
    app.register_blueprint(proposals_bp.bp, url_prefix="/api/proposals")
    app.register_blueprint(responses_bp.bp, url_prefix="/api/proposals")
    app.register_blueprint(notifications_bp.bp, url_prefix="/api/notifications")

    # Error handlers
    @app.errorhandler(403)
    def forbidden(e):
        return jsonify({"error": "Forbidden"}), 403

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Not found"}), 404

    # DB init
    with app.app_context():
        db.create_all()

    # Scheduler
    from .scheduler import init_scheduler
    if not apscheduler.running:
        init_scheduler(app)

    return app
