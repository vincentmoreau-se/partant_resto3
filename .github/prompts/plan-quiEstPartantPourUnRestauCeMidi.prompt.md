# Plan : "Qui est partant pour un restau ce midi ?"

## Décisions techniques

- Backend: Flask + SQLite + Flask-SQLAlchemy + Flask-JWT-Extended + APScheduler + Flask-CORS
- Frontend: React + Vite + Tailwind CSS + React Router v6 + Axios
- Auth: JWT tokens
- Notifications: in-app uniquement (table SQLite + polling frontend)
- Restaurants: accessibles à tous les utilisateurs authentifiés (CRUD)

utilise context7 pour générer les modèles de données, les endpoints Flask et la structure du projet, puis implémente les fonctionnalités étape par étape en suivant les phases d'implémentation définies ci-dessous.

---

## Structure du projet

```
partant_resto3/
├── backend/
│   ├── app/
│   │   ├── __init__.py          # create_app() factory
│   │   ├── extensions.py        # db, jwt, scheduler instances
│   │   ├── models.py            # tous les modèles SQLAlchemy
│   │   ├── auth.py              # helpers JWT (get_current_user)
│   │   ├── scheduler.py         # APScheduler jobs
│   │   └── routes/
│   │       ├── __init__.py
│   │       ├── auth.py          # register, login, me
│   │       ├── teams.py
│   │       ├── restaurants.py
│   │       ├── proposals.py
│   │       ├── responses.py
│   │       └── notifications.py
│   ├── run.py
│   └── requirements.txt
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js           # proxy /api → localhost:5000
    ├── tailwind.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx              # Routes + AuthProvider wrapper
        ├── api/
        │   └── client.js        # axios instance + intercepteurs JWT
        ├── contexts/
        │   └── AuthContext.jsx
        ├── hooks/
        │   └── useNotifications.js  # polling toutes les 30s
        ├── components/
        │   ├── Navbar.jsx
        │   ├── NotificationBell.jsx
        │   ├── ProposalCard.jsx
        │   └── Modal.jsx
        └── pages/
            ├── Login.jsx
            ├── Register.jsx
            ├── Dashboard.jsx    # propositions actives + réponse rapide
            ├── Teams.jsx        # list/create/join/leave/membres
            ├── Restaurants.jsx
            ├── ProposalDetail.jsx
            └── Notifications.jsx
```

---

## Modèles de données (SQLAlchemy)

| Modèle | Champs clés |
|---|---|
| **User** | id, email (unique), password_hash, name, created_at |
| **Team** | id, name, description, created_at |
| **UserTeam** | user_id, team_id, role (`admin`\|`member`), joined_at |
| **Restaurant** | id, name, address, phone, reservation_link, created_by (fk User), created_at |
| **Proposal** | id, restaurant_id, team_id, initiator_id, lunch_time (datetime), response_deadline (datetime), status (`open`\|`closed`\|`cancelled`), created_at |
| **Response** | id, proposal_id, user_id, is_attending (bool), answered_at |
| **Notification** | id, user_id, type (`new_proposal`\|`reminder`\|`result`\|`joined_team`), message, proposal_id (nullable), is_read (bool), created_at |

---

## API Endpoints Flask

### Auth
- `POST /api/auth/register` → {name, email, password}
- `POST /api/auth/login` → {email, password} → {access_token, user}
- `GET /api/auth/me` → user courant

### Teams
- `GET /api/teams` → équipes de l'utilisateur courant
- `POST /api/teams` → créer une équipe (devient admin)
- `GET /api/teams/:id` → détails + membres
- `PUT /api/teams/:id` → modifier (admin seulement)
- `DELETE /api/teams/:id` → supprimer (admin seulement)
- `POST /api/teams/:id/join` → rejoindre par ID
- `POST /api/teams/:id/leave` → quitter
- `GET /api/teams/:id/members` → liste des membres

### Restaurants
- `GET /api/restaurants` → tous les restaurants
- `POST /api/restaurants` → créer (tous les users authentifiés)
- `PUT /api/restaurants/:id` → modifier (créateur seulement)
- `DELETE /api/restaurants/:id` → supprimer (créateur seulement)

### Proposals
- `GET /api/proposals` → propositions des équipes de l'user (filtre: status, team_id)
- `POST /api/proposals` → créer une proposition (doit être dans l'équipe)
- `GET /api/proposals/:id` → détails + réponses
- `PUT /api/proposals/:id` → modifier avant deadline (initiateur seulement)
- `DELETE /api/proposals/:id` → annuler (initiateur ou admin équipe)
- `POST /api/proposals/:id/close` → clôturer manuellement

### Responses
- `POST /api/proposals/:id/respond` → {is_attending: bool} (upsert)
- `GET /api/proposals/:id/responses` → liste des réponses

### Notifications
- `GET /api/notifications` → non-lues d'abord
- `PUT /api/notifications/:id/read`
- `PUT /api/notifications/read-all`

---

## Scheduler APScheduler (2 jobs)

1. **auto_close_proposals** — toutes les minutes : ferme les proposals dont `response_deadline < now()` et `status = 'open'`, génère une notif `result` pour chaque membre de l'équipe avec le récapitulatif (nb partants)
2. **send_reminders** — toutes les 5 min : cherche les proposals `open` dont la deadline est dans ≤ 30 min, génère une notif `reminder` pour les membres sans réponse (envoyé une seule fois, tracé via champ `reminder_sent` sur Proposal)

---

## Frontend — Pages & composants clés

### Dashboard
- Propositions actives triées par deadline (plus urgent en premier)
- Countdown live jusqu'à la deadline sur chaque card
- Boutons "🙋 Je suis partant !" / "❌ Pas dispo" directement sur la ProposalCard
- Badge nombre de participants confirmés
- Lien vers ProposalDetail pour voir la liste complète

### Teams
- Grid des équipes de l'user avec nom + description + nb membres
- Formulaire "Créer une équipe"
- Dialog "Rejoindre par ID d'équipe"
- Dans la vue équipe : liste membres avec rôle, bouton Leave, boutons admin (rename, delete, kick)

### Restaurants
- Grille de cards avec nom, adresse, téléphone
- Bouton "Proposer pour midi" → ouvre Modal de création de Proposal pré-rempli avec ce restaurant
- Formulaire d'ajout de restaurant inline ou en modal

### ProposalDetail
- Statut (open/closed/cancelled) + restaurant + équipe + initiateur
- Countdown si open
- Section "Partants (N)" / "Pas dispos (N)" / "Sans réponse (N)"
- Bouton Close si initiateur et status open
- Bouton Répondre/Modifier ma réponse

### NotificationBell
- Polling toutes les 30s sur `GET /api/notifications`
- Badge rouge avec compteur des non-lues
- Dropdown avec les 5 dernières notifs + lien "Voir tout"
- Clic sur une notif → mark as read + navigate vers la proposal si applicable

---

## Phases d'implémentation

### Phase 1 — Backend fondations
1. Créer `backend/requirements.txt`
2. `app/__init__.py` avec create_app factory, config SQLite
3. `extensions.py` (db, jwt, scheduler)
4. `models.py` (tous les modèles)
5. `routes/auth.py` (register + login + me)
6. `run.py`

### Phase 2 — Backend routes métier
7. `routes/teams.py` (CRUD + join/leave/members)
8. `routes/restaurants.py` (CRUD)
9. `routes/proposals.py` (CRUD + close + création de notifs `new_proposal`)
10. `routes/responses.py`
11. `routes/notifications.py`
12. `scheduler.py` (auto-close + reminders)

### Phase 3 — Frontend fondations
13. Init Vite + React + Tailwind
14. `vite.config.js` avec proxy `/api → localhost:5000`
15. `AuthContext.jsx` + `api/client.js` (intercepteur JWT, refresh token)
16. `App.jsx` avec routes protégées (`PrivateRoute`)
17. `Navbar.jsx` + `NotificationBell.jsx` + `Modal.jsx`

### Phase 4 — Frontend pages
18. `Login.jsx` + `Register.jsx`
19. `Dashboard.jsx` — ProposalCards + réponse rapide
20. `Teams.jsx` — list/create/join/leave/membres
21. `Restaurants.jsx` — grille + bouton "Proposer pour midi"
22. `ProposalDetail.jsx` — listes partants/pas dispos/sans réponse + close manuel
23. `Notifications.jsx` — liste complète avec mark-all-read

### Phase 5 — Finitions
24. Styles Tailwind cohérents (palette orange/amber pour food, dark mode optionnel)
25. Gestion d'erreurs globale (toast léger)
26. `README.md` avec instructions de lancement (`pip install`, `npm install`, commandes dev)

---

## Commandes de lancement

```bash
# Backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python run.py   # → http://localhost:5000

# Frontend
cd frontend
npm install
npm run dev     # → http://localhost:5173
```

---

## Vérification fonctionnelle avec Playwright

1. Créer 2 users via `/api/auth/register`
2. Créer une équipe, faire rejoindre le 2e user
3. Créer un restaurant, créer une proposition avec deadline dans 2 min
4. User 2 reçoit notif `new_proposal` → répond "partant"
5. Attendre la deadline → vérifier auto-close + notif `result` pour les 2 users
6. Tester la clôture manuelle (bouton Close dans ProposalDetail)

Tout bug identifié doit être corrigé avant de passer à la phase suivante.

---

## Hors scope (v1)

- Notifications email (SMTP)
- Upload de photos de restaurant
- Historique paginé des propositions passées
- Application mobile
- Confirmation d'email à l'inscription
- Invitation par lien (partage d'URL)
