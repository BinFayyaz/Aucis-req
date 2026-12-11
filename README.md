# AUCIS recruitment

Live site: https://aucis-recruitment.vercel.app

Private source: https://github.com/tayyab602/aucis-recruitment

Production is connected to Vercel through the private GitHub repository. Recruitment launched 2026-09-17T03:56:49.777Z and closes 2026-09-24T03:56:49.777Z. These dates are enforced by the production environment configuration.

A light-first, responsive recruitment site for Air University Computing and Innovation Society, AU Aerospace and Aviation Campus, Kamra. Includes a Computer Science department field and CS, DS, AI, CYS, CYS Forensic, and SE program choices, dark mode, eight application choices (seven teams plus general membership), three-step applications, duplicate protection, and private PDF/XLSX exports.

## Local preview

Requires Node 22.13+ (Node 24 recommended).

    npm install
    npm run dev

Open http://127.0.0.1:5173. Local submissions are stored in `.data/aucis.sqlite`, which is excluded from Git. Local administrator credentials are generated in `.data/local-admin.json`; read this file locally to sign in. Hold the AUCIS footer text for three seconds (mouse, touch, or Enter/Space) to open the administrator dialog.

## Production on Vercel through private GitHub

1. Create a private repository named `aucis-recruitment` under `tayyab602` and push this project.
2. Import the repository into Vercel. Build command: `npm run build`; output: `dist`; Node: 24.x. The `/api` server function is included.
3. Attach a Neon Postgres database through Vercel Storage and set `DATABASE_URL` on the Vercel project. Tables are initialized by the application. Production never falls back to local storage.
4. Set `ADMIN_PASSWORD` to a strong unique password and `SESSION_SECRET` to a random value of at least 32 bytes. Neither belongs in Git or frontend variables.
5. At launch set `RECRUITMENT_OPENS_AT` to one fixed ISO timestamp, e.g. `2026-09-17T12:00:00+05:00` (replace with the actual launch time). Applications close exactly seven days later. Dates are displayed in Pakistan time and checked on the server. Redeploy after changing Vercel environment variables.
6. `VICE_PRESIDENT_NAME` is optional; defaults to Tayyab. President: Abdulrehman.

The production site shows applications as not open until its database and launch timestamp are configured. Admin downloads require a signed, HttpOnly, one-hour session cookie. Login and submission attempts are limited in the database. Registration IDs and emails must be unique. Full submissions and exports never enter the public repository.

## Updating events

Replace the events empty state in `src/main.js` with confirmed announcements, then push to GitHub for a Vercel redeploy. No events or dates have been invented.

## Checks

    npm test
    npm run build

Browser checks are in `tests/browser.spec.js` and run against the local server with `npx playwright test tests/browser.spec.js`. They use synthetic applicants; remove test applications from a development database before sharing a local dataset. Do not reuse the local preview database for live recruitment.
