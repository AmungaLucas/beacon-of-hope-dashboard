# Studio v2 review

Based on the dashboard at d8e3a98 and backend at 3815bcf.

The supplied Amunga design system now provides the fonts, complete semantic
palettes, keyboard controls, dialogs, notifications and visual states.
Beacon-specific layout and navigation sit on that shared foundation.

Changes cover the sign-in page, responsive shell/drawer, overview publishing
desk, upcoming devotional, anonymous mood/journey charts, devotional library
and writing room, inspirations, people/roles, giving, AI access and audit.
The WhatsApp connection, groups, scheduling, queue and tests remain connected
to the existing endpoints.

Correctness improvements include explicit Nairobi scheduling, cents-to-
shillings conversion in the overview, protected CSV cells, reusable access
adjustments for members without a previous record, draft discard protection,
and confirmation before publication, deletion, role changes and broadcast
operations.

Validation completed:

- Eight dashboard tests: standalone script parsing, DOM binding IDs, bundled
  fonts and palettes, scheduling across timezones, invalid dates, CSV values,
  TikTok URLs and giving conversion.
- The local backend Studio page test: all three entry paths return the
  standalone page with no-cache headers; unknown source paths return JSON 404.
- Browser review: staff sign-in, all existing modules, access adjustment for
  a member without a prior entitlement, editor-only navigation and draft save.
- A 390px iframe review: drawer behavior, keyboard focus after navigation,
  and no document-wide horizontal overflow. Tables retain their own scrolling.
- Earlier browser review of light/dark palette switching and unsaved-draft
  confirmation was retained in the restored source.

The preview uses fictional in-memory records and cannot contact live payment
providers or WhatsApp services. The deployed admin.html excludes the preview
banner and fixture accounts. No production deployment or real-data change
was performed.
