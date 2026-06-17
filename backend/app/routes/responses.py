from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from ..extensions import db
from ..models import Proposal, Response, UserTeam
from ..auth import get_current_user

bp = Blueprint("responses", __name__)


@bp.post("/<int:proposal_id>/respond")
@jwt_required()
def respond(proposal_id):
    user = get_current_user()
    proposal = Proposal.query.get_or_404(proposal_id)
    if proposal.status != "open":
        return jsonify({"error": "Proposal is closed"}), 400
    membership = UserTeam.query.filter_by(user_id=user.id, team_id=proposal.team_id).first()
    if not membership:
        return jsonify({"error": "Forbidden"}), 403

    data = request.get_json()
    if data is None or "is_attending" not in data:
        return jsonify({"error": "is_attending is required"}), 400

    existing = Response.query.filter_by(proposal_id=proposal_id, user_id=user.id).first()
    if existing:
        existing.is_attending = bool(data["is_attending"])
        from datetime import datetime
        existing.answered_at = datetime.utcnow()
        db.session.commit()
        return jsonify(existing.to_dict())

    response = Response(
        proposal_id=proposal_id,
        user_id=user.id,
        is_attending=bool(data["is_attending"]),
    )
    db.session.add(response)
    db.session.commit()
    return jsonify(response.to_dict()), 201


@bp.get("/<int:proposal_id>/responses")
@jwt_required()
def list_responses(proposal_id):
    user = get_current_user()
    proposal = Proposal.query.get_or_404(proposal_id)
    membership = UserTeam.query.filter_by(user_id=user.id, team_id=proposal.team_id).first()
    if not membership:
        return jsonify({"error": "Forbidden"}), 403
    return jsonify([r.to_dict() for r in proposal.responses])
