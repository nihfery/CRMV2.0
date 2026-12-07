# Sales records

The public demo and the local app use the same paths under `/clivo/`. The initial workspace contains 16 companies, 18 people and 35 open deals. Account, person and deal records share IDs with the calendar, activity feed, inbox, projects and invoices. [Local route index](routes.md)

| Route under `/clivo/` | URL state | Record views and actions |
| --- | --- | --- |
| `accounts` | `q`, `industry`, `sort` | Search, industry filters, sortable company totals, stars, CSV export and company creation |
| `accounts/:accountId` | Record ID | Company metrics, deal history, people, invoices, recent activity and prefilled creation forms |
| `contacts`, `contacts/profile`, `contacts/profile/:contactId` | Focused record, `funnel` | Profile, editable contact details, contact actions, deal carousel, task schedule and weighted or total stage funnel |
| `contacts/directory` | `q`, `status`, `sort` | Search by person or company, filter by status, sort, export or add a contact |
| `pipeline`, `pipeline/board` | `q`, `owner`, `account` | Five stage columns, pointer and keyboard moves, touch long press, won/lost drop targets and new deals |
| `pipeline/list` | `q`, `owner`, `account`, `stage`, `sort` | Filtered deal list, sortable columns, CSV export and deal detail drawers |
| `starred`, `starred/contacts`, `starred/deals`, `starred/accounts` | Selected tab | Starred people, deals and companies, links to records, removal and Undo |

The React components and scoped styles live in `src/components/sites/clivo/sales/`. The record data, local persistence, navigation, profile images, icons and dialogs are shared with the rest of Clivo.

## Browser verification

The previews show the local workspace in light and dark themes with the same initial records, viewport and scroll position. [Desktop contact profile at 1440 × 960](screenshots/sales-desktop-comparison.webp) · [Phone pipeline at 390 × 844](screenshots/sales-mobile-comparison.webp)

- Opened 50 direct URLs spanning all 16 company profiles, all 18 contact profiles, the directory, the pipeline board and list, five stage filters and all Starred tabs. Each URL returned HTTP 200 and displayed the expected heading. The browser found no failed record images or uncaught page errors.
- Opened all 35 initial deal cards through the pipeline board and checked their names and currency values in their drawers.
- Exported filtered records, validated a blank company form, added a company and a person, then created a linked deal. Edited contact details, added a note to Activity, advanced and closed the deal, reopened it, starred it and reopened it from Starred. Deleted and restored the deal with Undo.
- Moved a pipeline card with the keyboard and with a mouse drag, then reloaded the page to verify its stage. Changed the contact funnel to total value, followed a stage into the filtered deal list, navigated the contact calendar and opened a booked day.
- Used Chrome touch events at 390 × 844 to long-press the Staff car park canopy deal and drag it onto Won. The board removed the card. A touchscreen tap at the center of the visible Undo button restored the original stage in the board and in browser storage. [Phone capture after the drop](screenshots/sales-mobile-undo.webp)
- Compared the directory, contact profile, pipeline and starred layouts at 390, 1440 and 1920 pixels wide. Each stayed within the viewport. The board and deal carousel scroll horizontally inside their own regions.
