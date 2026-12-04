# Beacon of Hope Studio

The ministry dashboard, redesigned using the supplied Amunga design system.
Inter and JetBrains Mono fonts, all five palettes in light and dark modes,
accessible controls and keyboard interactions are bundled into the page.

## Deploy

The generated **admin.html** is the complete deployment file. Copy it to
**public/admin.html** in the AmungaLucas/beacon_of_hope backend, keeping its
existing configuration and database. No hosting npm install is needed for this
UI update. The matching backend update also serves /admin.html alongside
/admin and /admin/.

The dashboard uses same-origin /api/v1 requests and the existing staff bearer
session. It preserves the boh-studio-token and boh-studio-me storage keys.
Editors create drafts and submit them for review; administrators manage
publication, people, giving, AI access, WhatsApp and audit records.

## Raw source

- src/admin.template.html: application shell and all screen/form markup.
- src/foundation.css: supplied component contract and licensed bundled fonts.
- src/workspace.css: Beacon layout, responsive rules and screen styling.
- src/ui.js: supplied keyboard, dropdown, dialog and notification behavior.
- src/studio.js: retained application workflow adapters.
- src/workspace.js: dashboard views, state, confirmations and workflow updates.
- src/domain.mjs: date, money, URL and export helpers shared with tests.

Build and verify on Node 24 or later. No dependencies need installing:

    npm run build
    npm run check

To update the backend working copy from this repository:

    npm run sync:backend -- ../beacon_of_hope

Commit the source and generated admin.html in this repo, and the matching
public/admin.html in the backend repo. The sync script validates the backend
package name before copying.

## Design preview

    npm run dev

Open http://localhost:3000. The preview server uses fictional in-memory data.
It never connects to your live database, payment providers or WhatsApp bot.
The preview page supplies public test sign-in actions. Its banner and sample
accounts are added only by preview/server.mjs, never by the deployed page.
/mobile is a 390px-wide iframe for responsive review.

## Workflows

The overview uses real aggregates and recent content, with a publishing desk,
upcoming reading, anonymous mood distribution and seven-day journey chart.
The library supports title/status filtering and API pagination. The writing
room prioritizes the English reflection, with scripture and publication
settings alongside it. Existing automatic Kiswahili generation is preserved.

Appearance preferences are local to the browser. Scheduling and AI access
dates explicitly use Africa/Nairobi. Giving reports convert overview cents to
shillings; CSV exports contain the loaded records and escape spreadsheet
formulas. Publication, destructive actions and WhatsApp sends use explicit
confirmation dialogs. Drafts warn before discarding unsaved changes.

AI access can be granted to any account in the existing accounts endpoint,
including a member without an entitlement record. No charge is created by an
access adjustment. Private notes, journal text and individual mood check-ins
are never included in the dashboard's anonymous insights.

This UI update does not migrate the database or change the mobile app.
