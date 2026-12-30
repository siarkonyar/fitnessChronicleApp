# Use orange glass for the Calendar and Profile headers

- Date: 2026-12-30
- Status: Superseded by 2026-12-30-orange-titles-on-all-tab-headers.md
- Related: 2026-12-30-clearer-glass-headers.md, 2026-12-30-implement-confirmed-designs.md

## Context

All four tab headers had an orange title on glass in the page colour. The user asked for the reverse on Calendar and Profile: black text on glass in the highlight colour, with the same blur and transparency.

## Decision

Both tabs use `tone="highlight"`. The title takes the theme's `text` colour, so it is near-black in light mode and near-white in dark mode, where black would be unreadable on such clear glass over a dark page.

During the first load the glass keeps the page colour, because skeletons show no accent colour.

## Alternatives considered

- Black text in dark mode too: rejected because of its contrast.

## Changes

- `GlassPage` and `GlassHeader` take a `tone`, which `GlassTitle` follows.

## Consequences

- The orange was too pale at the shared 20% (light) and 22% (dark), so the user had it raised to 35% and 37%. These two headers are therefore a little less transparent; the blur is the same.
- Home and Coach keep the orange title. Not checked on a device.
