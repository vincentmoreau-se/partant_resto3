from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from ..extensions import db
from ..models import Notification
from ..auth import get_current_user

bp = Blueprint("notifications", __name__)


@bp.get("")
@jwt_required()
def list_notifications():
    user = get_current_user()
    notifs = (
        Notification.query
        .filter_by(user_id=user.id)
        .order_by(Notification.is_read.asc(), Notification.created_at.desc())
        .all()
    )
    return jsonify([n.to_dict() for n in notifs])


@bp.put("/<int:notif_id>/read")
@jwt_required()
def mark_read(notif_id):
    user = get_current_user()
    notif = Notification.query.get_or_404(notif_id)
    if notif.user_id != user.id:
        return jsonify({"error": "Forbidden"}), 403
    notif.is_read = True
    db.session.commit()
    return jsonify(notif.to_dict())


@bp.put("/read-all")
@jwt_required()
def mark_all_read():
    user = get_current_user()
    Notification.query.filter_by(user_id=user.id, is_read=False).update({"is_read": True})
    db.session.commit()
    return jsonify({"message": "All notifications marked as read"})
