# Overview, revenue and projects

The fixtures use the demo clock of Thursday, December 3, 2026. Dashboard totals, monthly charts, quotas, installment stages and invoice balances are calculated from the current browser workspace.

| Local and source path | States and actions |
| --- | --- |
| `/clivo/`, `/clivo/overview` | Four signals, 6M and 12M chart, keyboard and pointer inspection, today/tomorrow task completion, upcoming deals, weighted stages, quota race, activity and inbox links. The six-month selection uses `?range=6`. |
| `/clivo/revenue`, `/clivo/revenue/forecast` | Actual and target lines, monthly values, product shares on hover or focus, six forecast buckets. |
| `/clivo/revenue/invoices` | Open, overdue and paid filters, text search, status and search deep links, filtered CSV downloads, invoice drawer, local reminder, mark paid, undo and downloadable paid receipt. |
| `/clivo/revenue/quotas` | Ranked team members, quarterly goal, attainment, gaps and weighted open pipeline. |
| `/clivo/projects`, `/clivo/projects/active` | Stage filters via `?step=0` through `?step=4`, project drawer, individual checks, stage advancement, originating deal and company links. |
| `/clivo/projects/timeline` | Four-week navigation increments via `?w=`, fourteen visible weeks, initial horizontal position near today, clickable install bars and an empty-state route back to today. |

## Browser checks

All six distinct page layouts were compared between the public demo and local Chrome at 1440 × 960 and 390 × 844. The overview and install grid were also checked at 1920 × 1080. The local routes passed the horizontal overflow check at each sampled viewport. Forecast card and text colors matched the reference when switched to dark mode.

The interaction checks covered keyboard chart navigation, task completion after reload, opening a closing deal, invoice queries, filtered CSV contents, payment, undo, TXT receipt contents and restored balances. Project checks covered filters, checklist progress, stage advancement, timeline week navigation and empty-state recovery. The same touch actions were exercised on the mobile demo and clone for a live install and overdue invoice.

Counters animate when visible. Signal cards rise into place, meter fills expand, chart lines draw on entry, and pointer or keyboard input moves the chart cursor. Reduced-motion preferences suppress entry animation. The comparisons document settled positions and sampled transitions. Exact frame timing can vary between the source animation engine and the local CSS and Web Animations implementation.

The local Overview previews show the light and dark themes at the same viewport size. [Desktop at 1440 × 960](screenshots/comparison-overview-desktop.webp) · [Phone at 390 × 844](screenshots/comparison-overview-mobile.webp)
