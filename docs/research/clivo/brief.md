# Clivo public demo

The local app serves the same `/clivo/` addresses and query parameters as the public CRM. Opening the project homepage redirects to the overview. [Local overview](http://127.0.0.1:3000/clivo/)

## Page ownership

| Area | Routes under /clivo | Local components |
| --- | --- | --- |
| Workspace | shared shell, data, settings, help, demo session | `src/components/sites/clivo/` |
| Sales records | accounts, contacts, pipeline, starred, record details and forms | `sales/` |
| Reporting and delivery | overview, revenue, projects and their details | `insights/` |
| Communication and planning | inbox, calendar, calls, campaigns and activity | `work/` |

## Visual and interaction references

The demo renders Urbanist at weights 400–700. At 1440 × 960 the top navigation occupies 78 px, the tool rail begins 16 px from the left, and the main content is an independently scrolling region. The dark rail expands and collapses. At phone widths the top bar and bottom navigation replace the rail. The appearance panel controls the theme, accent colors, type scale, spacing, radius and motion. Route headings reveal character by character. Charts animate on entry. Navigation pills follow the active section.

Desktop and mobile overview references are in `screenshots/`. The shared fixture in `src/components/sites/clivo/data/seed.json` was exported from a fresh public demo session. It contains the example company, contacts, deals, schedule, conversations and settings. Local changes belong to the current browser. Source inspection material is kept outside the shipped app.

The account menu includes demo sign-in, password recovery and session controls. Support tickets, send, dial, sync, import and invoice payment reproduce the demo’s browser-side operations. CSV exports, invoice receipts and the JSON backup are downloadable local files. Fonts, avatars and icons are bundled with the app. [Asset inventory](assets.json)

## Verification

- Direct URLs, company and contact profiles, conversation links and filter bookmarks. [Local route index](routes.md)
- Account and person creation, deal editing, keyboard and touchscreen pipeline moves, deletion and Undo. [Sales records](sales.md)
- Forecasts, invoices, exports, install projects, schedules and dashboard motion. [Overview, revenue and projects](insights.md)
- Inbox, call simulations, calendar bookings, campaign delivery and the activity feed. [Communication and planning](work.md)
- Shared navigation, theme persistence, help search and support tickets. [Desktop settings in light and dark themes](screenshots/settings-desktop-comparison.webp) · [Phone settings in light and dark themes](screenshots/settings-mobile-comparison.webp)

Run `npm run check` for lint, TypeScript and the production build. With the app listening locally, run `npm run check:clivo` for the Chrome browser checks. `CLIVO_BASE_URL` selects another running origin and `CLIVO_CHROME_PATH` selects a Chrome executable. The browser checks use temporary profiles and leave the user's workspace data intact.

## Measured differences

At 1440 × 960 the Overview chart and Today panel matched the source bounds, as did the Profile settings card. The Appearance settings form measured 1,189 px high locally and 1,178 px in the source. At 390 × 844 the compact Appearance preview matched the source at 362 × 64 px. In the same phone viewport the Profile settings card measured 596 px high locally and 598 px in the source. Animation timings measured in Chrome are recorded with the communication checks. [Timing measurements](work.md)
