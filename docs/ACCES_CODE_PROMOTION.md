# Système d'accès par code de promotion — SchedConnect

## 1. Architecture

- **Backend central** (`edt_api`, ASP.NET Core 8) : source de vérité. Gère les codes d'accès (hashés), l'admin CRUD, la validation et l'émission/révocation de sessions JWT.
- **Portail public** (`schedconnect-portal`, React + Vite + Express) : interface publique pour les étudiants. Valide le code via le backend central, stocke le JWT dans un cookie `HttpOnly`, sert l'EDT et les annonces filtrés par mention/niveau.
- **Frontend principal** (`frontend`, CRA) : app admin/enseignants (inchangé).

## 2. Modèle de données — `CodesAccesEtudiants`

| Colonne | Type | Description |
|---------|------|-------------|
| `id` | varchar(36) | PK |
| `codeHash` | varchar(255) | Hash scrypt du code (jamais en clair stocké) |
| `codeSalt` | varchar(64) | Salt du hash |
| `mentionId` | int | FK Mention |
| `niveauId` | int | FK Niveau |
| `estActive` | bool | Code activé/désactivé |
| `dateExpiration` | datetime(6) | Expiration optionnelle |
| `dateCreation` | datetime(6) | Création |
| `dateDesactivation` | datetime(6) | Désactivation |
| `dateRenouvellement` | datetime(6) | Dernier renouvellement |
| `codePrecedentHash` | varchar(255) | Hash du code précédent (audit) |
| `tentativesEchec` | int | Compteur force brute |
| `dateBlocage` | datetime(6) | Blocage temporaire (15 min après 5 échecs) |

Contrainte métier : un seul code actif par `(mentionId, niveauId)`.

Format du code : `IFT-XXXX-YYYY` (8 caractères alphanumériques majuscules, sans ambiguïtés `0/O/1/I`).

## 3. API Backend Central

### Admin (nécessite `AdminOnly`, JWT cookie `jwt`)

| Méthode | Route | Description |
|---------|-------|-------------|
| `POST` | `/api/admin/access-codes` | Créer un code (retourne le code en clair **une seule fois**) |
| `GET` | `/api/admin/access-codes` | Lister tous les codes (sans le code en clair) |
| `GET` | `/api/admin/access-codes/{id}` | Détail d'un code |
| `DELETE` | `/api/admin/access-codes/{id}` | Désactiver un code |
| `POST` | `/api/admin/access-codes/{id}/reactiver` | Réactiver un code |
| `POST` | `/api/admin/access-codes/{id}/renouveler` | Renouveler (nouveau code + nouveau hash) |

### Public (sans auth)

| Méthode | Route | Description |
|---------|-------|-------------|
| `GET` | `/api/public-access/references` | Liste mentions et niveaux (IDs backend) |
| `POST` | `/api/public-access/validate` | Valider `mentionId`, `niveauId`, `accessCode` → renvoie JWT |
| `GET` | `/api/public-access/session/verify` | Vérifier le cookie `access_session` |
| `POST` | `/api/public-access/session/revoke` | Révoquer la session (supprime le cookie) |

## 4. Sécurité

- **Hachage** : scrypt (Rfc2898DeriveBytes, 100 000 itérations, SHA-256, salt 16 octets). Jamais de code en clair en base.
- **Force brute** : blocage de 15 min après 5 échecs consécutifs par code. Messages d'erreur génériques.
- **Session JWT** : cookie `access_session`, `HttpOnly`, `Secure`, `SameSite=Lax`. TTL 480 min (configurable).
- **Révocation** : désactivation du code associé → toutes les sessions de cette promotion deviennent invalides (vérifié à chaque `verify`).
- **CORS** : politique `AllowFrontend` avec credentials.

## 5. Variables d'environnement

### Backend central (`appsettings.json` ou variables d'environnement)

| Variable | Description | Exemple |
|----------|-------------|---------|
| `AccessCode__Session__Secret` | Clé de signature JWT (min 32 chars) | `change-me-min-32-chars` |
| `AccessCode__Session__Issuer` | Émetteur du JWT | `SCHEDCONNECT_ACCESS` |
| `AccessCode__Session__Audience` | Audience du JWT | `SCHEDCONNECT_ACCESS` |
| `AccessCode__Session__TtlMinutes` | Durée de vie de la session (min) | `480` |
| `ConnectionStrings__DefaultConnection` | Chaîne de connexion MySQL | `Server=...` |
| `Jwt__Key` | Clé JWT admin (existante) | `...` |
| `Cors__Origins` | Origines autorisées (CORS) | `http://localhost:3001,...` |

### Portail public (`schedconnect-portal/.env`)

| Variable | Description | Exemple |
|----------|-------------|---------|
| `CENTRAL_API_URL` | URL du backend central | `http://localhost:8000` ou `http://backend:8000` |
| `PORT` | Port d'écoute du portail | `3000` |
| `NODE_ENV` | `development` ou `production` | `production` |

## 6. Déploiement

### 6.1 Docker Compose Production

Le fichier `docker-compose.prod.yaml` contient les services :

- `backend` : port 8000
- `frontend` : port 3000
- `portal` : port 3001 (dépend de `backend`)
- `mysql` : port 3306

Variables requises pour le portail (via `.env` ou environnement) :

```
PORTAL_SESSION_SECRET=<min 32 chars>
```

Commande de démarrage :

```bash
docker compose -f docker-compose.prod.yaml up -d
```

### 6.2 Build local du portail (Node.js)

Le portail nécessite Node.js (v18+). Dans l'environnement actuel, Node est disponible via :

```bash
export PATH="$HOME/bin:$PATH"
cd schedconnect-portal
npm run lint      # tsc --noEmit
npm run build     # vite build (dist/)
npm start         # node server.ts (prod)
```

### 6.3 Premier code d'accès (admin)

1. Se connecter au backend en tant qu'admin (JWT `jwt` cookie).
2. Appeler `POST /api/admin/access-codes` avec `{ mentionId, niveauId, dateExpiration? }`.
3. La réponse contient `codeAffichage` (code en clair, affiché **une seule fois**).
4. Communiquer ce code à l'étudiant de la promotion correspondante.

### 6.4 Flux étudiant

1. L'étudiant accède au portail (port 3001).
2. Il sélectionne sa mention et son niveau dans l'écran d'accès.
3. Il saisit le code `IFT-XXXX-YYYY` communiqué.
4. Le portail appelle `POST /api/auth/verify` → délégation au backend `/api/public-access/validate`.
5. En cas de succès, le backend renvoie un JWT stocké en mémoire (React) et le portail stocke le cookie `access_session` via son propre serveur Express.
6. L'étudiant accède à son emploi du temps et ses annonces filtrés par mention/niveau.
7. Si le code est désactivé par l'admin, toutes les sessions de la promotion sont révoquées.

## 7. Tests

### Backend (xUnit)

```bash
cd backend
dotnet test edt_api.Tests/edt_api.Tests.csproj
```

11 tests couvrant : génération de code `IFT-XXXX-YYYY`, hash/verify scrypt, salting unique, génération et validation JWT, résistance à l'altération de token, isolation des secrets.

### Portail

```bash
cd schedconnect-portal
npm run lint   # TypeScript type-check
npm run build  # Vite production build
```

## 8. Limitations connues

- Aucun test automatisé n'est encore configuré pour le frontend React du portail (pas de framework de test installé).
- Le Dockerfile du portail est une base ; il peut nécessiter des ajustements selon la configuration exacte de compilation TypeScript du serveur.
