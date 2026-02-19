# Jambi Learning Platform (JLP)

Mobile-first, offline-first PWA e-learning platform for South Sudan.

## Tech Stack

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Backend**: NestJS + Prisma ORM + PostgreSQL
- **Media Processing**: FFmpeg for video transcoding + audio extraction
- **PWA**: Service Worker + IndexedDB for offline support
- **Monorepo**: pnpm workspaces

## Features

- **Authentication**: JWT-based auth with role-based access (student, teacher, super_admin)
- **Courses & Lessons**: Create, manage, and browse educational content
- **Media Support**: Video (360p transcoding), audio extraction, PDF uploads
- **Offline Mode**: Download lessons for offline viewing via IndexedDB
- **Progress Tracking**: Track lesson completion and course progress
- **Quizzes**: Create and take quizzes with auto-grading
- **Certificates**: Auto-generated certificates on course completion
- **Discussion**: Comment threads on each lesson
- **User Profiles**: Customizable profiles with avatar and bio
- **Analytics**: Teacher dashboard with course performance metrics
- **Admin Panel**: User management and platform statistics
- **Search**: Full-text search with category filtering

## Prerequisites

- [Node.js](https://nodejs.org/) >= 18
- [pnpm](https://pnpm.io/) >= 8 (`npm install -g pnpm`)
- [PostgreSQL](https://www.postgresql.org/) 16+ (native or Docker)
- [FFmpeg](https://ffmpeg.org/) (for media processing)

## Quick Start

### 1. Clone & Install

```bash
cd "Jambi Learning Platform"
pnpm install
```

### 2. Environment Variables

Copy the example env files:

```bash
copy apps\api\.env.example apps\api\.env
copy apps\web\.env.example apps\web\.env.local
```

Edit `apps/api/.env` if you need to change database credentials.

### 3. Start PostgreSQL

```bash
docker compose up -d
```

### 4. Setup Database

```bash
pnpm db:push
```

This pushes the Prisma schema to the database (creates tables).

### 5. Run Development Servers

```bash
# Run both web + api in parallel:
pnpm dev

# Or run individually:
pnpm dev:api   # NestJS on http://localhost:4000
pnpm dev:web   # Next.js on http://localhost:3000
```

### 6. Verify

- **Web**: http://localhost:3000
- **API Health**: http://localhost:4000/api/health

## Project Structure

```
jambi-learning-platform/
├── apps/
│   ├── api/          # NestJS backend
│   │   ├── prisma/   # Prisma schema & migrations
│   │   └── src/      # NestJS source
│   └── web/          # Next.js frontend (PWA)
│       ├── public/   # Static assets + manifest
│       └── src/      # App Router pages & components
├── packages/
│   └── shared/       # Shared TypeScript types
├── docker-compose.yml
├── pnpm-workspace.yaml
└── README.md
```

## Phases

- [x] **Phase 0** — Repo + Dev Environment
- [x] **Phase 1** — Auth + Roles (JWT, argon2, guards)
- [x] **Phase 2** — Courses & Lessons (CRUD, metadata)
- [x] **Phase 3** — Media Upload + Processing (FFmpeg 360p)
- [x] **Phase 4** — Download Manager + Offline Playback (IndexedDB, Service Worker)
- [x] **Phase 5** — Progress Tracking + Polish
- [x] **Phase 6** — Admin Panel, Quizzes, Announcements, Search
- [x] **Phase 7** — Certificates, Comments, Profiles, Analytics

## Default Admin Account

- **Email**: `admin@jlp.org`
- **Password**: `admin123`

## API Endpoints

### Auth
- `POST /api/auth/register` — Register new user
- `POST /api/auth/login` — Login
- `POST /api/auth/refresh` — Refresh token
- `GET /api/auth/me` — Current user

### Courses
- `GET /api/courses` — List published courses
- `GET /api/courses/search?q=&category=` — Search courses
- `GET /api/courses/categories` — List categories
- `POST /api/courses` — Create course (teacher)
- `GET /api/courses/:id` — Get course details

### Lessons
- `GET /api/lessons/:id/media?type=` — Stream media
- `GET /api/lessons/:id/download?type=` — Download media

### Progress
- `POST /api/progress/complete` — Mark lesson complete
- `GET /api/progress/course/:id` — Get course progress
- `GET /api/progress/stats` — Get user stats

### Quizzes
- `POST /api/quizzes` — Create quiz
- `GET /api/quizzes/lesson/:id` — List quizzes
- `POST /api/quizzes/submit` — Submit quiz

### Certificates
- `POST /api/certificates` — Issue certificate
- `GET /api/certificates` — List my certificates
- `GET /api/certificates/:id/html` — View certificate

### Profiles
- `GET /api/profiles/me` — My profile
- `PATCH /api/profiles/me` — Update profile

### Analytics
- `GET /api/analytics/teacher` — Teacher analytics
- `GET /api/analytics/platform` — Platform stats (admin)

### Admin
- `GET /api/admin/users` — List users
- `PATCH /api/admin/users/:id` — Update user
- `DELETE /api/admin/users/:id` — Delete user

## License

MIT
