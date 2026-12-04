# Kaay Stage

Plateforme de stages qui connecte les étudiants et les entreprises au Sénégal, en Côte d'Ivoire, en France et au Maroc. Kaay Stage couvre le parcours complet : création de profil, publication et recherche d'offres, candidature avec CV PDF, suivi des candidatures, notifications et modération administrative.

## Fonctionnalités

- **Étudiants** : inscription, profil, CV et lettre de motivation PDF, recherche filtrée, favoris, candidatures, suivi des statuts, notifications, signalement d'offres, export et suppression des données.
- **Entreprises** : inscription, profil entreprise, vérification par l'administration, création et gestion d'offres, consultation des candidats, changement de statut, contact par e-mail.
- **Administrateurs** : validation des entreprises, modération des offres, gestion des signalements, suspension/réactivation des comptes, statistiques.
- **International** : pays, villes, devises, fuseaux horaires et offres localisées. Interface **FR/EN** uniquement (locales `fr`, `en`).
- **SEO** : metadata localisées, alternates `hreflang`, JSON-LD `JobPosting` sur les offres.
- **Sécurité** : mots de passe bcrypt, session JWT HTTP-only, RBAC serveur, vérification e-mail, reset de mot de passe, limitation de tentatives, validation PDF, téléchargement protégé.
- **Stockage** : fichiers locaux en développement, stockage S3-compatible en production. Les PDF ne sont jamais servis publiquement.

## Stack

| Couche | Technologie |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack) |
| UI | React 19, TypeScript, Tailwind CSS 4 |
| Base de données | PostgreSQL 17, Prisma 7 (`prisma-client` + `@prisma/adapter-pg`) |
| Authentification | bcryptjs, jose (JWT), cookies HTTP-only |
| Validation | Zod 4, React Hook Form |
| E-mails | Resend (ou logs en développement) |
| Fichiers | Système local ou S3-compatible |
| Tests | Vitest, Playwright |

## Démarrage

### Prérequis

- Node.js 20.9 ou plus récent (testé avec Node 24)
- npm 10 ou plus récent
- Une instance PostgreSQL 17 accessible (locale ou managée)

### 1. Installer les dépendances

```bash
npm install
```

### 2. Base de données PostgreSQL

Créez une base PostgreSQL et adaptez `DATABASE_URL` dans `.env` (voir `.env.example`).

### 3. Configurer l'environnement

```bash
cp .env.example .env
```

Variables importantes :

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | Connexion PostgreSQL utilisée par Prisma et l'application |
| `SESSION_SECRET` | Signature des JWT de session (32 caractères minimum) |
| `EMAIL_VERIFICATION_SECRET` | Signature des liens de vérification e-mail |
| `PASSWORD_RESET_SECRET` | Signature des liens de réinitialisation |
| `NEXT_PUBLIC_APP_URL` | URL publique de l'application |
| `RESEND_API_KEY` | Envoi réel des e-mails ; sans clé, les e-mails sont loggés |
| `STORAGE_PROVIDER` | `local` ou `s3` |
| `S3_*` | Configuration du stockage S3-compatible |

Générer des secrets :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Initialiser la base

```bash
npm run db:push
npm run db:seed
```

`db:push` synchronise le schéma Prisma. Pour un historique de migrations en production, utilisez plutôt :

```bash
npm run db:migrate
```

Le seed réinitialise les données de démonstration. Ne l'exécutez pas sur une base de production.

### 5. Lancer l'application

```bash
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000). L'application redirige vers `/fr`.

## Comptes de démonstration

| Rôle | E-mail | Mot de passe |
| --- | --- | --- |
| Admin | `admin@kaaystage.test` | `Admin123!` |
| Étudiante | `fatou@example.com` | `Student123!` |
| Entreprise vérifiée | `contact@dakartech.example` | `Company123!` |

Les autres comptes du seed utilisent `Student123!` ou `Company123!`.

## Scripts

| Commande | Description |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run start` | Serveur de production |
| `npm run lint` | ESLint |
| `npm run typecheck` | Vérification TypeScript |
| `npm run db:generate` | Génération du client Prisma |
| `npm run db:push` | Synchronisation du schéma sans migration |
| `npm run db:migrate` | Migration Prisma en développement |
| `npm run db:seed` | Données de démonstration |
| `npm run db:studio` | Interface Prisma Studio |
| `npm test` | Tests unitaires Vitest |
| `npm run test:e2e` | Tests Playwright (Chrome installé requis) |

## Architecture

```text
src/
  app/
    [locale]/              Pages publiques, étudiant, entreprise, admin
    api/documents/[id]/    Téléchargement protégé des PDF
    api/me/export/         Export JSON des données personnelles
  components/              UI et formulaires client
  generated/prisma/        Client Prisma généré (ignoré par Git)
  i18n/                    Routage, navigation et chargement des messages
  lib/                     DB, env, slug, utils
  messages/                Traductions
  server/
    auth/                  Session, JWT, hash, tokens, rate limit, actions
    applications/          Candidatures
    company/               Offres, statuts candidats, profil entreprise
    student/               Profil étudiant et suppression du compte
    admin/                 Modération
    offers/                Requêtes publiques et statistiques
    storage/               Stockage local/S3 et validation PDF
    email/                 Resend et templates
    notifications/         Notifications in-app
  proxy.ts                 Middleware next-intl (Next.js 16)
prisma/
  schema.prisma            Modèle de données
  seed.ts                  Données de démonstration
```

## Modèle de données

- `Country`, `City` : référentiel géographique, devise et fuseau horaire.
- `User` : compte, rôle, statut, locale, consentement, `sessionVersion`.
- `Student`, `Company` : profils liés à un utilisateur.
- `Offer` : offre de stage, statut, localisation, rémunération, dates.
- `Application` : candidature, statut, CV et lettre.
- `Document` : métadonnées et clé de stockage d'un PDF.
- `Favorite`, `Notification`, `Report`.
- `EmailVerificationToken`, `PasswordResetToken` : tokens hashés en SHA-256.

## Choix techniques

### Authentification maison plutôt qu'Auth.js

Le cahier des charges demandait un contrôle fin des rôles, de la vérification e-mail, de la suspension et de l'invalidation de session. Une authentification dédiée avec bcryptjs et jose évite une dépendance d'abstraction supplémentaire, reste compatible avec Prisma/PostgreSQL et permet de vérifier `sessionVersion` à chaque requête. Les sessions sont signées, stockées dans un cookie `HttpOnly`, `SameSite=Lax`, `Secure` en production. Les tokens de vérification et de reset sont aléatoires, hashés en base et à usage unique.

### UI custom plutôt que shadcn/ui

Les composants Tailwind sont volontairement minimaux et locaux (`Button`, `Input`, `Select`, `Card`, `Badge`, `Alert`). Cela réduit les dépendances, garde le design cohérent et facilite l'adaptation RTL. Le projet peut migrer vers shadcn/ui sans changer le modèle de données.

### Prisma 7

Prisma 7 utilise le generator `prisma-client` et un adapter PostgreSQL (`@prisma/adapter-pg`). Le client est généré dans `src/generated/prisma` et n'est pas versionné. Exécutez `npm run db:generate` après un changement de schéma.

### Stockage des fichiers

Les PDF sont validés côté serveur (extension, MIME, signature `%PDF`, taille maximale de 5 Mo par fichier). En local, ils sont écrits dans `.storage`, ignoré par Git. En production, configurez `STORAGE_PROVIDER=s3` et les variables S3. Le téléchargement passe par `/api/documents/[id]`, qui vérifie que l'utilisateur est propriétaire, entreprise destinataire ou admin.

## Sécurité et RGPD

- Mots de passe hashés avec bcrypt (12 rounds) et jamais renvoyés au client.
- Contrôle d'accès côté serveur dans chaque action et chaque page protégée.
- Actions serveur Next.js protégées par la vérification d'origine intégrée.
- Rate limiting sur les actions d'authentification. En production multi-instances, remplacer le stockage mémoire par Redis ou PostgreSQL.
- Vérification e-mail obligatoire avant connexion.
- Invalidation des sessions via `sessionVersion` après reset ou suspension.
- Export des données personnelles en JSON via `/api/me/export`.
- Suppression du compte étudiant avec cascade des données liées.
- Pages confidentialité et conditions.
- Journalisation des e-mails en développement sans fuite de secrets.

## Tests

```bash
npm test
npm run test:e2e
```

Les tests unitaires couvrent les slugs, les schémas Zod, les tokens et le rate limiting. Les tests E2E couvrent les pages publiques, la redirection des routes protégées et la connexion des trois rôles.

Les tests E2E utilisent Google Chrome installé sur la machine (`channel: "chrome"`). Pour utiliser Chromium Playwright :

```bash
npx playwright install chromium
```

puis remplacez `channel: "chrome"` par `channel: undefined` dans `playwright.config.ts`.

## Déploiement

1. Provisionner PostgreSQL managé et mettre à jour `DATABASE_URL`.
2. Configurer les secrets (`SESSION_SECRET`, secrets e-mail, `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`).
3. Configurer Resend et un bucket S3-compatible.
4. Exécuter `npm run db:migrate` en pré-déploiement.
5. Construire avec `npm run build` et démarrer avec `npm run start`.
6. Ajouter un stockage partagé pour le rate limiting et surveiller les erreurs.

Recommandations avant production : CSP stricte, rotation des secrets, sauvegardes PostgreSQL, alerting, limite de taille des uploads au niveau du proxy, et tests de charge sur la recherche d'offres.

## Agrégation des annonces externes

Kaay Stage peut agréger des annonces à jour depuis des plateformes externes, en plus des offres publiées par les entreprises. Architecture extensible :

- `src/server/aggregation/` : type `JobSource`, connecteurs, normalisation, `syncAllSources()`.
- Connecteurs inclus (APIs publiques sans clé) : **Remotive**, **Arbeitnow**. Ajouter un connecteur = implémenter `JobSource` et l'enregistrer dans `src/server/aggregation/sources/index.ts`.
- Synchronisation : `npm run sync:offers`, ou route `GET /api/cron/sync-offers` protégée par `Authorization: Bearer $CRON_SECRET`. Un cron Vercel horaire est configuré dans `vercel.json`. Renseigner `CRON_SECRET` côté Vercel.
- Les annonces externes sont marquées (`sourcePlatform`, `sourceUrl`, `sourceExternalId`, `syncedAt`), liées à une entreprise agrégée, **rendent vers la plateforme source** (pas de candidature interne), et sont clôturées quand elles disparaissent de la source.
- `AGGREGATION_INTERNSHIPS_ONLY=true` ne retient que les annonces qui ressemblent à des stages ; par défaut on ingère stages **et** emplois (tag `kind`). `AGGREGATION_REMOTIVE_ENABLED` / `AGGREGATION_ARBEITNOW_ENABLED=false` pour désactiver un connecteur.

**Réalité des sources** : aucune API publique sans clé ne garantit *toutes* les annonces de stages *de toutes* les plateformes *dans tous les domaines*. Les connecteurs intégrés couvrent les sources sans clé disponibles ; les autres plateformes (Adzuna, JSearch/RapidAPI, France Travail, LinkedIn, Indeed, Internshala…) nécessitent des clés API/partenariats et peuvent être ajoutées comme connecteurs.

## Thème et langues

- Bouton **Couleurs** : mode **clair / sombre / système** + **couleur d'accent** (vert, bleu, violet, rose, ambre), persisté localement (`localStorage`).
- Langues : **français + anglais** uniquement.

## Comptes de démarrage

`npm run seed:accounts` (idempotent, sans effacement) crée :

| Rôle | E-mail | Mot de passe |
| --- | --- | --- |
| Admin | `admin@kaaystage.test` | `Admin123!` |
| Étudiante | `fatou@example.com` | `Student123!` |
| Entreprise vérifiée | `contact@dakartech.example` | `Company123!` |

Le seed complet `npm run db:seed` réinitialise la base ; ne pas l'exécuter en production.

## Limites du MVP

- Seule l'interface FR/EN est disponible (locales `fr`, `en`).
- Le rate limiting est en mémoire.
- Les notifications ne sont pas temps réel.
- Le contact entreprise/candidat se fait par `mailto`.
- Pas encore de tableau de bord analytique avancé ni d'export CSV.
- Les signalements d'offres sont disponibles pour les utilisateurs connectés et traités par l'administration.
