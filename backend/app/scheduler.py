from datetime import datetime
from .extensions import db, scheduler
from .models import Proposal, UserTeam, Notification


def auto_close_proposals(app):
    with app.app_context():
        now = datetime.utcnow()
        open_proposals = Proposal.query.filter(
            Proposal.status == "open",
            Proposal.response_deadline < now,
        ).all()
        for proposal in open_proposals:
            _close_and_notify(proposal)
        if open_proposals:
            db.session.commit()


def send_reminders(app):
    from datetime import timedelta
    with app.app_context():
        now = datetime.utcnow()
        deadline_threshold = now + timedelta(minutes=30)
        proposals = Proposal.query.filter(
            Proposal.status == "open",
            Proposal.reminder_sent == False,
            Proposal.response_deadline <= deadline_threshold,
            Proposal.response_deadline > now,
        ).all()
        for proposal in proposals:
            from .models import Response
            responded_ids = {r.user_id for r in proposal.responses}
            team_members = UserTeam.query.filter_by(team_id=proposal.team_id).all()
            for m in team_members:
                if m.user_id in responded_ids:
                    continue
                notif = Notification(
                    user_id=m.user_id,
                    type="reminder",
                    message=(
                        f"Rappel : la proposition pour « {proposal.restaurant.name} » "
                        f"ferme dans moins de 30 min ! Tu y vas ?"
                    ),
                    proposal_id=proposal.id,
                )
                db.session.add(notif)
            proposal.reminder_sent = True
        if proposals:
            db.session.commit()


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


def init_scheduler(app):
    scheduler.add_job(
        func=auto_close_proposals,
        args=[app],
        trigger="interval",
        minutes=1,
        id="auto_close",
        replace_existing=True,
    )
    scheduler.add_job(
        func=send_reminders,
        args=[app],
        trigger="interval",
        minutes=5,
        id="send_reminders",
        replace_existing=True,
    )
    scheduler.start()
