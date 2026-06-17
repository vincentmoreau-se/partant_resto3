from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from ..extensions import db
from ..models import Restaurant
from ..auth import get_current_user

bp = Blueprint("restaurants", __name__)


@bp.get("")
@jwt_required()
def list_restaurants():
    restaurants = Restaurant.query.order_by(Restaurant.name).all()
    return jsonify([r.to_dict() for r in restaurants])


@bp.post("")
@jwt_required()
def create_restaurant():
    user = get_current_user()
    data = request.get_json()
    if not data or not data.get("name"):
        return jsonify({"error": "name is required"}), 400
    resto = Restaurant(
        name=data["name"].strip(),
        address=data.get("address", ""),
        phone=data.get("phone", ""),
        reservation_link=data.get("reservation_link", ""),
        created_by=user.id,
    )
    db.session.add(resto)
    db.session.commit()
    return jsonify(resto.to_dict()), 201


@bp.put("/<int:resto_id>")
@jwt_required()
def update_restaurant(resto_id):
    user = get_current_user()
    resto = Restaurant.query.get_or_404(resto_id)
    if resto.created_by != user.id:
        return jsonify({"error": "Forbidden"}), 403
    data = request.get_json()
    for field in ("name", "address", "phone", "reservation_link"):
        if field in data:
            setattr(resto, field, data[field])
    db.session.commit()
    return jsonify(resto.to_dict())


@bp.delete("/<int:resto_id>")
@jwt_required()
def delete_restaurant(resto_id):
    user = get_current_user()
    resto = Restaurant.query.get_or_404(resto_id)
    if resto.created_by != user.id:
        return jsonify({"error": "Forbidden"}), 403
    db.session.delete(resto)
    db.session.commit()
    return jsonify({"message": "Restaurant deleted"})
