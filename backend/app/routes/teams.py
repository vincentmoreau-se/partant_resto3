from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from ..extensions import db
from ..models import Team, UserTeam, Notification
from ..auth import get_current_user

bp = Blueprint("teams", __name__)


@bp.get("")
@jwt_required()
def list_teams():
    user = get_current_user()
    memberships = UserTeam.query.filter_by(user_id=user.id).all()
    teams = []
    for m in memberships:
        d = m.team.to_dict()
        d["role"] = m.role
        teams.append(d)
    return jsonify(teams)


@bp.post("")
@jwt_required()
def create_team():
    user = get_current_user()
    data = request.get_json()
    if not data or not data.get("name"):
        return jsonify({"error": "name is required"}), 400

    team = Team(name=data["name"].strip(), description=data.get("description", ""))
    db.session.add(team)
    db.session.flush()
    membership = UserTeam(user_id=user.id, team_id=team.id, role="admin")
    db.session.add(membership)
    db.session.commit()
    d = team.to_dict()
    d["role"] = "admin"
    return jsonify(d), 201


@bp.get("/<int:team_id>")
@jwt_required()
def get_team(team_id):
    user = get_current_user()
    team = Team.query.get_or_404(team_id)
    _require_membership(user.id, team_id)
    d = team.to_dict()
    d["members"] = [m.to_dict() for m in team.members]
    return jsonify(d)


@bp.put("/<int:team_id>")
@jwt_required()
def update_team(team_id):
    user = get_current_user()
    team = Team.query.get_or_404(team_id)
    _require_role(user.id, team_id, "admin")
    data = request.get_json()
    if data.get("name"):
        team.name = data["name"].strip()
    if "description" in data:
        team.description = data["description"]
    db.session.commit()
    return jsonify(team.to_dict())


@bp.delete("/<int:team_id>")
@jwt_required()
def delete_team(team_id):
    user = get_current_user()
    team = Team.query.get_or_404(team_id)
    _require_role(user.id, team_id, "admin")
    db.session.delete(team)
    db.session.commit()
    return jsonify({"message": "Team deleted"})


@bp.post("/<int:team_id>/join")
@jwt_required()
def join_team(team_id):
    user = get_current_user()
    team = Team.query.get_or_404(team_id)
    existing = UserTeam.query.filter_by(user_id=user.id, team_id=team_id).first()
    if existing:
        return jsonify({"error": "Already a member"}), 409
    membership = UserTeam(user_id=user.id, team_id=team_id, role="member")
    db.session.add(membership)
    # notify all admins
    admins = UserTeam.query.filter_by(team_id=team_id, role="admin").all()
    for admin_m in admins:
        notif = Notification(
            user_id=admin_m.user_id,
            type="joined_team",
            message=f"{user.name} a rejoint l'équipe « {team.name} »",
        )
        db.session.add(notif)
    db.session.commit()
    d = team.to_dict()
    d["role"] = "member"
    return jsonify(d), 201


@bp.post("/<int:team_id>/leave")
@jwt_required()
def leave_team(team_id):
    user = get_current_user()
    membership = UserTeam.query.filter_by(user_id=user.id, team_id=team_id).first()
    if not membership:
        return jsonify({"error": "Not a member"}), 404
    db.session.delete(membership)
    db.session.commit()
    return jsonify({"message": "Left team"})


@bp.get("/<int:team_id>/members")
@jwt_required()
def list_members(team_id):
    user = get_current_user()
    Team.query.get_or_404(team_id)
    _require_membership(user.id, team_id)
    members = UserTeam.query.filter_by(team_id=team_id).all()
    return jsonify([m.to_dict() for m in members])


@bp.delete("/<int:team_id>/members/<int:member_id>")
@jwt_required()
def kick_member(team_id, member_id):
    user = get_current_user()
    _require_role(user.id, team_id, "admin")
    if user.id == member_id:
        return jsonify({"error": "Cannot kick yourself"}), 400
    membership = UserTeam.query.filter_by(user_id=member_id, team_id=team_id).first()
    if not membership:
        return jsonify({"error": "Member not found"}), 404
    db.session.delete(membership)
    db.session.commit()
    return jsonify({"message": "Member removed"})


def _require_membership(user_id, team_id):
    m = UserTeam.query.filter_by(user_id=user_id, team_id=team_id).first()
    if not m:
        from flask import abort
        abort(403)
    return m


def _require_role(user_id, team_id, role):
    m = _require_membership(user_id, team_id)
    if m.role != role:
        from flask import abort
        abort(403)
    return m
