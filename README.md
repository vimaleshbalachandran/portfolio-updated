# Vimalesh Balachandran — Portfolio

Full-stack developer portfolio with a React + Vite frontend and a zero-framework Node.js API (`server/index.js`) backed by SQLite (via `node:sqlite`) or PostgreSQL (`DATABASE_URL`), Server-Sent Events (SSE) for live updates, and an integrated Admin Studio with Email OTP password management.

## Stack

- **Frontend:** React 19, Vite, custom CSS (`src/styles/portfolio.css`)
- **Backend:** Node.js `http` server (`>=22.13.0`), SQLite (`node:sqlite`) or PostgreSQL (`pg`)
- **Features:** Recruiter / Client audience toggle, searchable project archive with case-study & architecture drawer, chronological milestones, inquiry form, and Admin Studio (5-click the profile photo to open).

## Development

```bash
npm install
npm run dev:full
```

- `npm run dev` — Vite dev server only (uses local browser fallback store when API is offline)
- `npm run dev:full` — Runs both the Node API server and Vite dev server
- `npm run build` — Builds production assets to `dist/`
- `npm start` — Serves the API and built `dist/` bundle
- `npm run lint` — Runs ESLint

## Environment Variables

See `.env.example` for optional configuration (`PORT`, `DATABASE_URL`, `ADMIN_PASSWORD`, `TOKEN_SECRET`, `RESEND_API_KEY`, `BREVO_API_KEY`, `OTP_FROM_EMAIL`).
