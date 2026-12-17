# Voice of Our Children

A safe, welcoming web platform where children and young people can talk to a support team — anonymously or from their own account — and where the organisation can manage conversations, stories, announcements and enquiries from a secure admin dashboard.

## Features

**Public website**
- Home, About, Wall of Stories, Contact, Privacy and Terms pages driven by editable organisation content
- Anonymous "Talk to us" conversations with a private access code (no account needed)
- Registered messaging with voice notes, image and document attachments
- Wall of Stories CMS output with categories, search, featured stories and sanitised article content
- Contact form with honeypot + timing spam protection and email notifications
- Quick Exit button in the header that leaves immediately to a neutral page
- Responsive, accessible design with purple/cream/gold brand tokens

**Accounts**
- Register, sign in, forgot/reset password, profile update and change password
- Suspended/deleted account handling with session invalidation (`sessionVersion`)

**Admin dashboard** (`/admin`)
- Overview with unread conversations, new enquiries, recent activity and audit trail
- Conversations inbox with status, safeguarding flag/notes, real-time updates and replies
- Wall of Stories manager: TipTap rich-text editor, image uploads, cover + gallery, categories, draft/publish/archive/feature, preview
- Announcements manager with draft/publish/archive and pinning
- Registered users: search/filter, detail view, suspend/reactivate/delete (with `DELETE` confirmation)
- Contact enquiries: filter by status, mark read/unread/archived, reply by email
- Settings: contact details, organisation content (home/about copy, objectives, services, safeguarding procedure), administrator accounts
- Audit logs

## Tech stack

- **Framework:** Next.js 16.5 (App Router, Server Actions, Turbopack) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 with OKLCH/hex semantic tokens, custom `prose-content` and `tiptap` styles
- **Database:** PostgreSQL + Prisma 7 (`@prisma/adapter-pg`, generated client in `lib/generated/prisma`)
- **Auth:** Custom JWT sessions (`jose` HS256, httpOnly cookie `voc_session`), `bcryptjs` hashing, SHA-256 reset tokens
- **Validation:** Zod v4 + React Hook Form (`@hookform/resolvers`)
- **Editor:** TipTap 3 (`@tiptap/react`, StarterKit, Image, Placeholder)
- **Email:** Resend REST API (falls back to `storage/outbox` JSON files when no API key is configured)
- **Files:** Cloudinary storage (private authenticated delivery for message attachments, public uploads for story media; falls back to `./storage` locally when Cloudinary is unset), HMAC-signed attachment URLs, public images served via `/api/media/[id]`
- **Real-time:** Server-Sent Events (`/api/messaging/stream`) with polling fallback
- **Icons:** lucide-react

## Getting started

### 1. Prerequisites
- Node.js 20+
- PostgreSQL 16 (a Docker container is convenient)

### 2. Start PostgreSQL

```bash
docker run -d --name voice-postgres \
  -e POSTGRES_USER=voice \
  -e POSTGRES_PASSWORD=voice_dev_password \
  -e POSTGRES_DB=voice_of_our_children \
  -p 5435:5432 postgres:16-alpine
```

### 3. Configure environment

Copy `.env.example` to `.env` and fill in at least `DATABASE_URL`, `AUTH_SECRET` (`openssl rand -base64 48`), and `ADMIN_EMAIL` / `ADMIN_PASSWORD` for the seeded administrator.

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `AUTH_SECRET` | yes | Session signing / attachment URL / IP hash secret (32+ chars) |
| `APP_URL` | yes | Public site URL (used in links, password reset emails, origin checks) |
| `RESEND_API_KEY` | no | Resend API key. Empty → outgoing mail is written to `storage/outbox` |
| `RESEND_API_URL` | no | Resend base URL (default `https://api.resend.com`) |
| `CONTACT_EMAIL` | no | Fallback recipient for contact form notifications |
| `EMAIL_FROM` | no | Sender address for outgoing email |
| `ADMIN_EMAIL` | seed | Initial super administrator email |
| `ADMIN_PASSWORD` | seed | Initial super administrator password (min 12 chars) |
| `ADMIN_NAME` | no | Initial administrator display name |
| `STORAGE_DIR` | no | Local upload/outbox directory used when Cloudinary is unset (default `./storage`) |
| `CLOUDINARY_CLOUD_NAME` | prod | Cloud name from the Cloudinary dashboard |
| `CLOUDINARY_API_KEY` | prod | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | prod | Cloudinary API secret |
| `CLOUDINARY_FOLDER` | no | Folder for uploaded assets (default `voice-of-our-children`) |

### 4. Set up the database

```bash
npm install
npx prisma generate
npm run db:migrate
npm run db:seed
```

The seed creates the super administrator, default story categories, organisation profile and contact settings.

### 5. Run

```bash
npm run dev
```

Open http://localhost:3000. Sign in as the seeded administrator at `/login` to reach `/admin`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Start the production server |
| `npm run lint` | ESLint (Next.js config + React Compiler rules) |
| `npm run typecheck` | TypeScript (`tsc --noEmit`) |
| `npm run smoke` | End-to-end smoke checks against a running server (`SMOKE_BASE_URL`, default `http://localhost:3000`) |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:migrate` | Run development migrations |
| `npm run db:deploy` | Apply migrations in production |
| `npm run db:seed` | Seed admin, categories and settings |
| `npm run db:studio` | Open Prisma Studio |

The smoke suite exercises public pages, auth guards, anonymous access-code conversations, resume flow, registered messaging, admin pages, story sanitisation, announcements, enquiries and cross-origin protection. It creates temporary fixtures and cleans them up. Run it against a built server (`npm run build && npm start`) in another terminal:

```bash
npm run smoke
```

## Project structure

```
app/
  (public)/                 Home, about, stories, contact, privacy, terms, anonymous talk
  (auth)/                   Login, register, forgot/reset password
  (account)/                Signed-in account page
  (app)/                    Registered messaging (/messages, /messages/[id])
  admin/                    Dashboard: overview, conversations, stories, announcements,
                            users, enquiries, settings, audit-logs
  api/
    conversations/          Create conversation, list/send messages, read receipts
    anonymous/resume/       Resume anonymous conversation by access code
    attachments/[id]/       Signed private attachments
    media/[id]/             Public story/editor images
    admin/media/            Admin image upload
    messaging/stream/       SSE stream
actions/                    Server Actions (auth, contact, admin/*)
components/
  ui/                       Button, Badge, Card, form fields, feedback primitives
  layout/ brand/ home/ stories/ contact/ auth/ account/ messaging/ admin/
lib/
  auth/                     Session JWT, password hashing, anonymous access codes
  messaging/                Conversation access checks + serialisation
  validation/               Zod schemas (auth, admin, contact, messaging, stories)
  db.ts env.ts settings.ts storage.ts html.ts email.ts realtime.ts ...
prisma/
  schema.prisma             Data model
  migrations/               SQL migrations
  seed.ts                   Seed data
scripts/smoke.ts            End-to-end smoke checks
storage/                    Private uploads + local email outbox (gitignored)
```

## Design tokens

Defined in `app/globals.css` as Tailwind v4 theme tokens:

| Token | Value | Use |
| --- | --- | --- |
| `--color-primary` | `#5D288A` | Brand purple |
| `--color-primary-deep` | `#3D1A5E` | Headings, dark surfaces |
| `--color-primary-soft` | `#F0E8F7` | Soft purple backgrounds |
| `--color-danger` | `#C22636` | Errors, destructive actions |
| `--color-gold` | `#D4A137` | Accents, featured badges |
| `--color-cream` | `#F5F2E9` | Page background |
| `--color-ink` | `#29242E` | Body text |
| `--color-muted` | `#77717E` | Secondary text |
| `--color-line` | `#E8E3DC` | Borders |

Typography: **Fraunces** (display) and **Manrope** (body). Utilities: `.container-page`, `.prose-content`, `.tiptap`.

## Security notes

- Sessions are httpOnly, `sameSite=lax`, `secure` in production; signed JWTs are rejected when `sessionVersion` changes (password change, suspension, deletion).
- Anonymous access uses a 43-character random token stored as a SHA-256 hash; the browser keeps up to five tokens in an httpOnly cookie. Access codes can be used to resume on another device.
- State-changing API routes validate the `Origin` header against the request host / `APP_URL`.
- Admin routes call `requireAdmin()`; non-admin users receive a 404.
- Story HTML is sanitised on save, in preview and when rendered publicly. Public media URLs are restricted to `/api/media/<id>`.
- Contact enquiries and messages have in-memory rate limits and IP hashes for abuse tracking.
- Delete actions on users, stories, announcements and categories require typing `DELETE` in the UI and are re-validated server-side.
- Quick Exit is available in the public header, mobile menu and admin shell and replaces the current location with a neutral page (it does not clear browser history).

## Notes

- Uploaded files are stored in Cloudinary when `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` are set (required on serverless hosts). Without Cloudinary they fall back to `storage/` (or `STORAGE_DIR`); back that folder up together with the database if used.
- Without `RESEND_API_KEY`, emails (password resets, contact notifications) are written to `storage/outbox/*.json` for local inspection.
- Cloudinary free accounts block delivery of PDF and ZIP files by default. If message attachments need PDFs, enable **Allow delivery of PDF and ZIP files** in the Cloudinary Console under Settings → Security.
- Production deployment: set all environment variables, run `npm run db:deploy`, build with `npm run build`, and start with `npm start`.
# voice-of-our-children-
