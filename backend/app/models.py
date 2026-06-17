from datetime import datetime
from .extensions import db


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    team_memberships = db.relationship("UserTeam", back_populates="user", cascade="all, delete-orphan")
    restaurants = db.relationship("Restaurant", back_populates="creator")
    proposals = db.relationship("Proposal", back_populates="initiator")
    responses = db.relationship("Response", back_populates="user", cascade="all, delete-orphan")
    notifications = db.relationship("Notification", back_populates="user", cascade="all, delete-orphan")

    def to_dict(self):
        return {"id": self.id, "email": self.email, "name": self.name, "created_at": self.created_at.isoformat()}


class Team(db.Model):
    __tablename__ = "teams"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text, default="")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    members = db.relationship("UserTeam", back_populates="team", cascade="all, delete-orphan")
    proposals = db.relationship("Proposal", back_populates="team")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "created_at": self.created_at.isoformat(),
            "member_count": len(self.members),
        }


class UserTeam(db.Model):
    __tablename__ = "user_teams"

    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), primary_key=True)
    team_id = db.Column(db.Integer, db.ForeignKey("teams.id"), primary_key=True)
    role = db.Column(db.String(20), default="member")  # admin | member
    joined_at = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship("User", back_populates="team_memberships")
    team = db.relationship("Team", back_populates="members")

    def to_dict(self):
        return {
            "user_id": self.user_id,
            "team_id": self.team_id,
            "role": self.role,
            "joined_at": self.joined_at.isoformat(),
            "user": self.user.to_dict() if self.user else None,
        }


class Restaurant(db.Model):
    __tablename__ = "restaurants"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    address = db.Column(db.String(300), default="")
    phone = db.Column(db.String(30), default="")
    reservation_link = db.Column(db.String(500), default="")
    created_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    creator = db.relationship("User", back_populates="restaurants")
    proposals = db.relationship("Proposal", back_populates="restaurant")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "address": self.address,
            "phone": self.phone,
            "reservation_link": self.reservation_link,
            "created_by": self.created_by,
            "creator_name": self.creator.name if self.creator else None,
            "created_at": self.created_at.isoformat(),
        }


class Proposal(db.Model):
    __tablename__ = "proposals"

    id = db.Column(db.Integer, primary_key=True)
    restaurant_id = db.Column(db.Integer, db.ForeignKey("restaurants.id"), nullable=False)
    team_id = db.Column(db.Integer, db.ForeignKey("teams.id"), nullable=False)
    initiator_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    lunch_time = db.Column(db.DateTime, nullable=False)
    response_deadline = db.Column(db.DateTime, nullable=False)
    status = db.Column(db.String(20), default="open")  # open | closed | cancelled
    reminder_sent = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    restaurant = db.relationship("Restaurant", back_populates="proposals")
    team = db.relationship("Team", back_populates="proposals")
    initiator = db.relationship("User", back_populates="proposals")
    responses = db.relationship("Response", back_populates="proposal", cascade="all, delete-orphan")
    notifications = db.relationship("Notification", back_populates="proposal")

    def to_dict(self):
        return {
            "id": self.id,
            "restaurant_id": self.restaurant_id,
            "restaurant": self.restaurant.to_dict() if self.restaurant else None,
            "team_id": self.team_id,
            "team": self.team.to_dict() if self.team else None,
            "initiator_id": self.initiator_id,
            "initiator": self.initiator.to_dict() if self.initiator else None,
            "lunch_time": self.lunch_time.isoformat(),
            "response_deadline": self.response_deadline.isoformat(),
            "status": self.status,
            "reminder_sent": self.reminder_sent,
            "created_at": self.created_at.isoformat(),
            "attending_count": sum(1 for r in self.responses if r.is_attending),
            "not_attending_count": sum(1 for r in self.responses if not r.is_attending),
        }


class Response(db.Model):
    __tablename__ = "responses"

    id = db.Column(db.Integer, primary_key=True)
    proposal_id = db.Column(db.Integer, db.ForeignKey("proposals.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    is_attending = db.Column(db.Boolean, nullable=False)
    answered_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (db.UniqueConstraint("proposal_id", "user_id"),)

    proposal = db.relationship("Proposal", back_populates="responses")
    user = db.relationship("User", back_populates="responses")

    def to_dict(self):
        return {
            "id": self.id,
            "proposal_id": self.proposal_id,
            "user_id": self.user_id,
            "user_name": self.user.name if self.user else None,
            "is_attending": self.is_attending,
            "answered_at": self.answered_at.isoformat(),
        }


class Notification(db.Model):
    __tablename__ = "notifications"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    type = db.Column(db.String(30), nullable=False)  # new_proposal | reminder | result | joined_team
    message = db.Column(db.Text, nullable=False)
    proposal_id = db.Column(db.Integer, db.ForeignKey("proposals.id"), nullable=True)
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship("User", back_populates="notifications")
    proposal = db.relationship("Proposal", back_populates="notifications")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "type": self.type,
            "message": self.message,
            "proposal_id": self.proposal_id,
            "is_read": self.is_read,
            "created_at": self.created_at.isoformat(),
        }
