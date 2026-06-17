from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from ..extensions import db
from ..models import Proposal, UserTeam, Notification, Response
from ..auth import get_current_user

bp = Blueprint("proposals", __name__)


@bp.get("")
@jwt_required()
def list_proposals():
    user = get_current_user()
    team_ids = [m.team_id for m in UserTeam.query.filter_by(user_id=user.id).all()]
    q = Proposal.query.filter(Proposal.team_id.in_(team_ids))
    status = request.args.get("status")
    if status:
        q = q.filter_by(status=status)
    team_id = request.args.get("team_id", type=int)
    if team_id:
        q = q.filter_by(team_id=team_id)
    proposals = q.order_by(Proposal.response_deadline.asc()).all()
    return jsonify([p.to_dict() for p in proposals])


@bp.post("")
@jwt_required()
def create_proposal():
    user = get_current_user()
    data = request.get_json()
    required = ("restaurant_id", "team_id", "lunch_time", "response_deadline")
    if not data or not all(k in data for k in required):
        return jsonify({"error": f"Fields required: {', '.join(required)}"}), 400

    membership = UserTeam.query.filter_by(user_id=user.id, team_id=data["team_id"]).first()
    if not membership:
        return jsonify({"error": "You must be a member of this team"}), 403

    try:
        lunch_time = datetime.fromisoformat(data["lunch_time"])
        response_deadline = datetime.fromisoformat(data["response_deadline"])
    except ValueError:
        return jsonify({"error": "Invalid datetime format (use ISO 8601)"}), 400

    proposal = Proposal(
        restaurant_id=data["restaurant_id"],
        team_id=data["team_id"],
        initiator_id=user.id,
        lunch_time=lunch_time,
        response_deadline=response_deadline,
    )
    db.session.add(proposal)
    db.session.flush()

    # notify all team members
    team_members = UserTeam.query.filter_by(team_id=data["team_id"]).all()
    for m in team_members:
        if m.user_id == user.id:
            continue
        notif = Notification(
            user_id=m.user_id,
            type="new_proposal",
            message=f"{user.name} propose un resto pour midi — réponds avant {response_deadline.strftime('%H:%M')} !",
            proposal_id=proposal.id,
        )
        db.session.add(notif)

    db.session.commit()
    return jsonify(proposal.to_dict()), 201


@bp.get("/<int:proposal_id>")
@jwt_required()
def get_proposal(proposal_id):
    user = get_current_user()
    proposal = Proposal.query.get_or_404(proposal_id)
    _require_team_membership(user.id, proposal.team_id)
    d = proposal.to_dict()
    d["responses"] = [r.to_dict() for r in proposal.responses]
    # members without response
    all_member_ids = {m.user_id for m in UserTeam.query.filter_by(team_id=proposal.team_id).all()}
    responded_ids = {r.user_id for r in proposal.responses}
    from ..models import User
    no_response_ids = all_member_ids - responded_ids
    no_response_users = User.query.filter(User.id.in_(no_response_ids)).all()
    d["no_response"] = [u.to_dict() for u in no_response_users]
    return jsonify(d)


@bp.put("/<int:proposal_id>")
@jwt_required()
def update_proposal(proposal_id):
    user = get_current_user()
    proposal = Proposal.query.get_or_404(proposal_id)
    if proposal.initiator_id != user.id:
        return jsonify({"error": "Forbidden"}), 403
    if proposal.status != "open":
        return jsonify({"error": "Cannot edit a closed or cancelled proposal"}), 400
    data = request.get_json()
    if "lunch_time" in data:
        proposal.lunch_time = datetime.fromisoformat(data["lunch_time"])
    if "response_deadline" in data:
        proposal.response_deadline = datetime.fromisoformat(data["response_deadline"])
    if "restaurant_id" in data:
        proposal.restaurant_id = data["restaurant_id"]
    db.session.commit()
    return jsonify(proposal.to_dict())


@bp.delete("/<int:proposal_id>")
@jwt_required()
def delete_proposal(proposal_id):
    user = get_current_user()
    proposal = Proposal.query.get_or_404(proposal_id)
    membership = UserTeam.query.filter_by(user_id=user.id, team_id=proposal.team_id).first()
    if not membership:
        return jsonify({"error": "Forbidden"}), 403
    is_initiator = proposal.initiator_id == user.id
    is_admin = membership.role == "admin"
    if not is_initiator and not is_admin:
        return jsonify({"error": "Forbidden"}), 403
    proposal.status = "cancelled"
    db.session.commit()
    return jsonify({"message": "Proposal cancelled"})


@bp.post("/<int:proposal_id>/close")
@jwt_required()
def close_proposal(proposal_id):
    user = get_current_user()
    proposal = Proposal.query.get_or_404(proposal_id)
    if proposal.initiator_id != user.id:
        return jsonify({"error": "Forbidden"}), 403
    if proposal.status != "open":
        return jsonify({"error": "Proposal is not open"}), 400
    _close_and_notify(proposal)
    db.session.commit()
    return jsonify(proposal.to_dict())


def _close_and_notify(proposal):
    proposal.status = "closed"
    attending = [r for r in proposal.responses if r.is_attending]
    count = len(attending)
    msg = (
        f"Résultat pour « {proposal.restaurant.name} » : "
        f"{count} partant{'s' if count > 1 else ''} !"
        if count else
        f"Résultat pour « {proposal.restaurant.name} » : personne ne sera là 😢"
    )
    team_members = UserTeam.query.filter_by(team_id=proposal.team_id).all()
    for m in team_members:
        notif = Notification(
            user_id=m.user_id,
            type="result",
            message=msg,
            proposal_id=proposal.id,
        )
        db.session.add(notif)


def _require_team_membership(user_id, team_id):
    m = UserTeam.query.filter_by(user_id=user_id, team_id=team_id).first()
    if not m:
        from flask import abort
        abort(403)
