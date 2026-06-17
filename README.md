# 🍽 Partant pour un restau ce midi ?

Application web collaborative pour organiser les sorties déjeuner en équipe.

## Stack technique

| Couche | Technologies |
|---|---|
| Backend | Flask 3, SQLite, Flask-SQLAlchemy, Flask-JWT-Extended, APScheduler, Flask-CORS |
| Frontend | React 18, Vite 7, Tailwind CSS 4, React Router v6, Axios |
| Auth | JWT (Bearer token) |
| Notifications | In-app polling (30s) |

---

## Lancement rapide

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Si erreurs SSL (réseau d'entreprise) :
pip install --trusted-host pypi.org --trusted-host pypi.python.org \
            --trusted-host files.pythonhosted.org -r requirements.txt

# Sinon :
pip install -r requirements.txt

python run.py   # → http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
npm run dev     # → http://localhost:5173
```

---

## Structure du projet

```
partant_resto3/
├── backend/
│   ├── app/
│   │   ├── __init__.py          # create_app() factory
│   │   ├── extensions.py        # db, jwt, scheduler instances
│   │   ├── models.py            # tous les modèles SQLAlchemy
│   │   ├── auth.py              # get_current_user() helper
│   │   ├── scheduler.py         # APScheduler jobs (auto-close + reminders)
│   │   └── routes/
│   │       ├── auth.py          # register, login, me
│   │       ├── teams.py         # CRUD + join/leave/kick
│   │       ├── restaurants.py   # CRUD
│   │       ├── proposals.py     # CRUD + close + notifs
│   │       ├── responses.py     # upsert réponse
│   │       └── notifications.py # list + mark-read
│   ├── run.py
│   └── requirements.txt
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js           # proxy /api → localhost:5000
    └── src/
        ├── api/client.js        # axios + intercepteurs JWT
        ├── contexts/
        │   ├── AuthContext.jsx  # login/register/logout
        │   └── ToastContext.jsx # toasts globaux
        ├── hooks/
        │   └── useNotifications.js  # polling 30s
        ├── components/
        │   ├── Navbar.jsx
        │   ├── NotificationBell.jsx
        │   ├── ProposalCard.jsx  # card avec countdown live
        │   └── Modal.jsx
        └── pages/
            ├── Login.jsx / Register.jsx
            ├── Dashboard.jsx    # propositions actives
            ├── Teams.jsx        # list/create/join/leave/membres/kick
            ├── Restaurants.jsx  # grille + "Proposer pour midi"
            ├── ProposalDetail.jsx
            └── Notifications.jsx
```

---

## API (résumé)

| Méthode | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Inscription |
| POST | /api/auth/login | Connexion → JWT |
| GET | /api/auth/me | Utilisateur courant |
| GET | /api/teams | Mes équipes |
| POST | /api/teams | Créer une équipe |
| POST | /api/teams/:id/join | Rejoindre par ID |
| POST | /api/teams/:id/leave | Quitter |
| GET | /api/restaurants | Tous les restaurants |
| POST | /api/restaurants | Ajouter |
| GET | /api/proposals | Propositions de mes équipes |
| POST | /api/proposals | Créer une proposition |
| GET | /api/proposals/:id | Détails + réponses + sans-réponse |
| POST | /api/proposals/:id/respond | Répondre (upsert) |
| POST | /api/proposals/:id/close | Fermer manuellement |
| GET | /api/notifications | Toutes les notifs |
| PUT | /api/notifications/:id/read | Marquer lue |
| PUT | /api/notifications/read-all | Tout marquer lu |

---

## Jobs schedulés

| Job | Fréquence | Action |
|---|---|---|
| `auto_close_proposals` | Toutes les minutes | Ferme les proposals expirées + notif `result` |
| `send_reminders` | Toutes les 5 minutes | Notif `reminder` si deadline dans ≤ 30 min |

---

## Vérification fonctionnelle (scénario de test)

1. Créer 2 comptes via `/register`
2. User 1 crée une équipe → note l'ID affiché
3. User 2 rejoint l'équipe avec cet ID
4. User 1 ajoute un restaurant et crée une proposition avec deadline dans 2 min
5. User 2 reçoit une notification `new_proposal` → répond "partant"
6. Attendre 2 min → les 2 users reçoivent une notif `result`
7. Tester la clôture manuelle depuis ProposalDetail

---

## Notes de sécurité

- Le `JWT_SECRET_KEY` doit être changé avant tout déploiement (variable d'env `JWT_SECRET_KEY`)
- En production : activer `JWT_ACCESS_TOKEN_EXPIRES` et configurer HTTPS
- La base SQLite `resto.db` est créée automatiquement au premier lancement

---

## Licence

Distribué sous licence [MIT](LICENSE).
