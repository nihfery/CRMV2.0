# Communication and planning

The six views below share the contacts, deals, tasks, messages and activity history used throughout Clivo. The starting fixture places the workspace at 10:20 on Thursday, December 3, 2026. The demo simulates email, calls and campaign delivery in the browser. Reloading the local app preserves changes made in that browser.

| Route under `/clivo/` | URL state | Interactions |
| --- | --- | --- |
| `inbox` | `folder`, `label`, `q`, `t` | Search, read a thread, star, archive, restore, compose and reply. The phone layout opens one conversation at a time. |
| `calendar` and `calendar/week` | `w`, `d` | Move through weeks, return to today, select a day on a phone, book an hour or open a scheduled item. |
| `calendar/agenda` | `past`, `kind` | Filter the agenda, display past items, mark items done, edit a booking, delete it and undo deletion. |
| `calls` | `dir`, `outcome`, `q` | Select a contact, start and end a call, use mute or hold, record notes and outcome, log a past call and filter the history. |
| `campaigns` | `status` | Open campaign results and audience details, schedule a campaign, send immediately, follow delivery progress, delete a draft and undo. |
| `activity` | `who`, `kind`, `q` | Filter and search the feed, follow linked people and deals, add a contact note and load earlier items. |

## Browser checks

The galleries show all six local views with the initial workspace data. Chrome captured each view after its fonts and images loaded. [Desktop gallery at 1440 × 960](screenshots/work-desktop-comparison.webp) · [Phone gallery at 390 × 844](screenshots/work-mobile-comparison.webp)

- Opened all six views in Chrome at 390 × 844, 768 × 1024, 1024 × 768 and 1920 × 1080. All 24 views fit their content region. Loaded images had valid dimensions and the browser reported no uncaught page errors.
- Selected a message, sent a reply and reloaded the thread. Starred the message, composed another email, found it in Sent and moved it to Archive.
- Compared the default inbox selection directly against the public demo on desktop and phone. Desktop previews Valeria and keeps all three unread indicators. Phone opens the list. Selecting Daniel changes the unread count to two on both. His profile link opens in the current tab or a new tab.
- Scheduled a booking, opened it through the agenda and confirmed its completion state after a reload. On a phone, booked a specific time slot, switched booking type with the keyboard and restored a deleted item with Undo.
- Placed a simulated call, toggled mute and hold, ended the call, saved a note and found it in the history. Logged a separate past voicemail and found it by its note.
- Scheduled a new campaign, sent it immediately, followed it into the Sent filter and reopened the page after delivery.
- Added a note for a contact, filtered by note type, searched its text and verified the same result after reloading.

| Measured transition | Public demo | Local Full motion | Local Calm motion |
| --- | ---: | ---: | ---: |
| Start call to connected | 1,600 ms | 1,607 ms | 212 ms |
| Start campaign delivery to sent | 3,991 ms | 4,042 ms | 26 ms |

The timings are individual Chrome measurements from the initiating click to the visible status update. Calm motion and the system reduced-motion preference also suppress count-ups and entry animations. The call duration continues to track elapsed time.
