# Beacon of Hope — Studio dashboard

The raw source of the Studio content dashboard: a single-file admin UI
(`admin.html`) that the Beacon of Hope team uses to run the ministry app —
devotionals, inspirations, giving, member accounts, WhatsApp broadcasting,
and the aggregate mood/journey insights.

## How it is served

This file is deployed as `public/admin.html` inside the
[beacon_of_hope](https://github.com/AmungaLucas/beacon_of_hope) backend and is
served by the same Express server at `/admin.html` on
https://beacon.jobready.co.ke. There is no separate build step — the file is
the entire dashboard (HTML, CSS and JS in one place). The API layer it talks
to lives in the backend repo (`src/studio.js`); this repository exists so the
dashboard's raw source can be reviewed on its own.

## Sign in

The dashboard uses the same email and password as the Beacon of Hope app.
Only **editor** and **administrator** accounts can open it. The session token
is kept in the browser (`localStorage`) and sent as a bearer token.

## What it reads and writes

- **Overview** — `GET /admin/overview` (totals + giving summary)
- **Devotions** — `GET/POST/PUT/DELETE /studio/devotionals`, AI draft
  generation and autofill (`/studio/devotionals/generate`, `/autofill`)
- **Inspirations** — `GET/POST/PUT/DELETE /studio/inspirations`
- **Giving** — donation report (`GET /admin/overview` sections)
- **Accounts** — `GET /studio/accounts`, role changes and AI entitlements,
  `GET /studio/audit` (audit trail)
- **WhatsApp** — groups, sync, queue flush, QR and reset
  (`/studio/whatsapp*`)
- **Mood & journey insights** — `GET /studio/mood/summary` and
  `GET /studio/journey/summary`

## Privacy stance

The mood and journey panels show **aggregates only** — counts, days and live
streaks. No user identities, no check-in notes and no journal text ever reach
the dashboard: the studio sees the shape of the congregation, not confessions.
