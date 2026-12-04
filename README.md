# Student Guide Desk

An installable, login-free student academic Progressive Web App (PWA) built for Netlify. Students get instant access to course past questions (quizzes, tests, exams), course materials (handouts, PPT slides, project presentations), a guided study timetable, evidence-based learning tools, and phone push study reminders—with configurable political-leader initiative branding.

## Core Capabilities

- **Zero Student Login**: Personal courses, study timetable, exam countdowns, review queue, streaks, and offline pins live locally in the student's browser with 1-tap JSON backup/restore.
- **Course Library & Past-Paper Practice**: Segmented tabs for Past Questions (`Quizzes`, `Tests`, `Exams`) and Course Materials (`Handouts`, `PPTs`, `Projects`), with an in-app document viewer, practice exam timer, and offline pinning.
- **Google Drive + Direct Admin Uploads (`/admin`)**:
  - Upload scripts, PDFs, slides, and handouts (`<= 5 MB`) directly into Netlify Blobs.
  - Attach public Google Drive folders (with optional 1-click file indexing via `GOOGLE_DRIVE_API_KEY`) or bulk-paste Google Drive file/Slides/Docs links.
- **Study Habits & Timetable Engine**:
  - Guided 60-second timetable builder aligned to 15-minute reminder slots and prioritized by exam dates.
  - No-guilt missed-session recovery, 5-minute anti-procrastination warmup timer, Focus Studio (Pomodoro / Deep Study), Spaced Repetition Review Queue, and How-to-Learn Playbook.
- **Phone Push Reminders**: Web Push API + Netlify Scheduled Function (`*/15 * * * *`), plus clear 2-step iOS Home Screen install onboarding.
- **Political Leader Initiative Branding**: Configurable portrait photo, personal emblem/logo (distinct from the app logo), attribution label, role, and accent color managed in `/admin`.

## Local Development

```bash
npm install
npm run generate:icons
npm run dev
```

`@netlify/vite-plugin` runs Netlify Functions and local Blob storage automatically inside `npm run dev`.

Default local `/admin` passkey (when `ADMIN_PASSKEY` is not set): `student-desk-admin`

## Environment Variables on Netlify

Set these under **Site Configuration → Environment Variables** (scope: Functions & Builds as needed):

| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `ADMIN_PASSKEY` | Recommended | Protects `/admin` uploads, Google Drive imports, and leader branding updates. |
| `VAPID_PUBLIC_KEY` | For background phone push | Generate with `npx web-push generate-vapid-keys`. |
| `VAPID_PRIVATE_KEY` | For background phone push | Private VAPID key kept server-side only. |
| `VAPID_SUBJECT` | For background phone push | Contact URI, e.g. `mailto:admin@yourdomain.com`. |
| `GOOGLE_DRIVE_API_KEY` | Optional | Enables 1-click listing of all files inside a public Google Drive folder. |

## Deploy Flow (GitHub First → Netlify)

1. Push this repository to GitHub (`main` branch).
2. Connect the GitHub repo in Netlify Continuous Deployment (`npm run build`, publish `dist`).
3. Add the environment variables above and trigger a production deploy so scheduled push reminders (`*/15 * * * *`) activate.
