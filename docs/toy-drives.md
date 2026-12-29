# Toy drives: events and a separate drop-off directory

The website and Around Town 1.1.0 use the [Discover switches](featured-posts.md) in `public/featured-posts.json` and verified public records in `events.json`. Reuse the existing buttons next season. Confirm a new collection and publish current records before enabling each switch. Turn them off independently when the season ends.

## Drop-off locations are not calendar events

Maintain the optional top-level `dropOffLocations` array in `public/events.json`. It is a directory, not a set of daily occurrences. Locations appear only after choosing **Toy drop-offs**. They are excluded from the ordinary event list, calendar grid, ICS subscription feed and Google event reconciliation. Do not generate daily events, all-day spans or recurrence rules for a collection box.

The 2026 collection has ended. Keep the directory empty until new, verified locations are available. The [McSwain lights page](https://community.gamechangersai.org/toydrive/) retains the separate show information through January 1, 2027.

Each directory record supports:

| Field | Contract |
| --- | --- |
| `id`, `title`, `location` | Required nonempty public strings; `id` is stable and unique within the directory. A planned site may list just the confirmed neighborhood. |
| `status` | Required: `coming-soon`, `accepting`, or `closed`. Closed locations are hidden from the active directory. `accepting` is not a claim of 24-hour access. |
| `city` | Optional community string or `null` when unconfirmed. Do not infer a city from the organization's name. |
| `description`, `timeNote` | Optional public donation rules, published collection hours or uncertainty. |
| `sourceName`, `sourceUrl` | Optional public organizer attribution and HTTPS link. No private source documents or credentials. |
| `songRequestUrl` | Supported in older holiday show catalog snapshots. New records use `sourceUrl`. |
| `startDate`, `endDate` | Optional confirmed collection-window dates, `YYYY-MM-DD`. Omit unknown dates; no `null`. If both exist, end must not precede start. An expired end date hides the location, without creating calendar entries. |

The directory uses community and search filters only. Event categories, month/day controls and the calendar grid are hidden while it is selected. The website links accepting locations to Google Maps. It also links upcoming locations when the feed includes a numbered street address. The feed remains the source for address corrections. [Open the toy drop-off directory](https://community.gamechangersai.org/?view=toy-drop-offs#events).

During the 2026 show, retain the featured post with ID `gamechangers-ai-christmas-light-show-2026` and its full URL. The song picker recovers the visitor invitation from that post if the browser drops the fragment. The website's visit link and the app's vote action each expire at midnight Pacific on January 2, 2027. Neither requires a collection location.

For reference, the 2026 Cops & Fire for Kids locations used the title prefix “Cops, Fire, and Kids” and shared the organizer's public flyer through `sourceUrl`. These locations expired after November 30. Reconfirm the organizer's list and dates before a future campaign.

## Scheduled events

Shows, toy-drive fundraisers and toy distributions stay in the normal `events` array with their actual date/time, source links and restrictions. They also appear under **Toy-drive events** when its button is available. The optional event field `toyDriveType: "event"` gives an explicit classification. Existing clear toy-drive/Toys for Tots wording works without retagging records; plain toy workshops or conventions do not match.

The legacy `toyDriveType: "drop-off"` event classification remains accepted for compatibility, but those records are hidden from ordinary website/app event views. New collection locations belong in `dropOffLocations`, not `events`. No existing live collection-site event records required migration in this change.

## Maintenance and publication

Every editor/updater must preserve `dropOffLocations` while updating `events`; never rebuild the catalog root from only `updatedAt` and `events`. Use the existing daily maintenance workflow and stable IDs. Update the catalog timestamp, validate/build, and publish the reviewed website/feed through its existing GitHub Pages process. The builder validates the directory but emits ICS only from `events`; do not send directory records to Google Calendar.

The Android/iPhone apps refresh the feed on launch, manual refresh and foreground/reconnection after five minutes. They retain a validated offline copy; the bundled snapshot is a fallback. When testing an unpublished candidate, use the local candidate feed/cache or bundled snapshot. The live feed includes only published directory entries.

Pushing this website's `main` branch triggers GitHub Pages. Verify the deployment and live settings before releasing the app feature. The mobile store release is separate. Address, hour, status and event changes use the catalog workflow. Seasonal button changes use the Discover settings workflow.

## Local validation — November 17, 2026

All 29 Node tests, 32 Python tests and the production build pass. Browser checks at 320, 720 and 1280 pixels cover both themes, directory search, the exact Coming Soon entry, absent Directions/date/category controls and exclusion from normal event/calendar views. The 250 event records are unchanged. The generated ICS changes only its catalog-level timestamps; event contents and UIDs are unchanged and the new directory never enters it.

The paired mobile feature passes 36 tests, Android/iPhone simulator builds and native emulator checks using the unpublished candidate feed. Feed updates were verified to appear after refresh without another app build. Test-only addresses and runtime mocks were not published or committed. Website publication is handled by the authorized `main` push and verified independently of these local tests. No Google Calendar write or store upload is part of this source release.

Locked website dependencies were retained. `npm ci` reports five existing high-severity advisories; dependency remediation remains a release follow-up. The paired mobile release notes record its existing advisories and native build-number/upload requirements.
