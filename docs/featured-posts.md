# Discover buttons and featured posts in Around Town

The public [settings file](../public/featured-posts.json) controls the website and Around Town 1.1.0 or later. Earlier installations keep the behavior shipped with their version. Version 1.0.2 can read scheduled posts but has hardcoded toy buttons. Updating a setting requires one website publication. New native capabilities or a new action type still require app development.

## Change a season

1. Keep the existing `posts` and `discover.shortcuts` arrays. Use the local Discover editor or edit the JSON directly. Preserve any unrelated scheduled content, stable IDs and active visitor links.
2. Set a button's `enabled` to `false` to retire it. For a new season, verify the listings and destination, update any start and end timestamps, then set `enabled` to `true`. Each collection directory, toy event list, light show list and October candy list has its own switch. Verified events remain in the general calendar.
3. Preview a date inside and outside the window. Run `npm test` and `npm run build`. The validation test rejects malformed settings. Inspect the diff and publish the reviewed settings through the existing Pages workflow. Check the [live JSON](https://community.gamechangersai.org/featured-posts.json) and refresh Discover.
4. Check that the new selection opens correctly and that the previous button disappears without an empty filtered list. No calendar import or Google event edit is needed.

## Home controls

`discover.version` is `1`. The optional `subtitle` changes the short community line under the app name, up to 64 characters. `featuredEnabled` controls the featured slot and `halloweenThemeEnabled` opts into the app's October colors. An empty `shortcuts` array explicitly hides all seasonal buttons. Omitting the entire `discover` object selects legacy availability rules. The app always keeps basic search, dates and free admission filters.

Buttons appear in array order. Set a stable lowercase `id` using letters, numbers and hyphens, a `label` up to 32 characters, `enabled`, an `icon` and a `target`. Supported icons are `calendar`, `gift`, `ghost`, `heart`, `map`, `sparkles`, `star`, `store` and `external`. Optional `surface` values are `app`, `web` and `both` (default). The site groups URL links above the search fields. Prefer a short row of useful buttons. Schedules can use the same timestamps as featured posts.

| Button action | Target |
| --- | --- |
| Seasonal list | `{"type":"section","id":"light-shows"}` or `toy-drop-offs`, `toy-drive-events`, `halloween-events` |
| All matching categories | `{"type":"collection","categories":["Markets","Markets & fairs"]}` |
| Handpicked events | `{"type":"collection","eventIds":["first-id","second-id"]}` |
| Event or collection site | `{"type":"event","id":"actual-event-id"}` or `{"type":"drop-off","id":"actual-location-id"}` |
| Public page | `{"type":"url","href":"/app-support.html"}` or a full HTTPS link without credentials |

Only eligible records count. Lists with zero current matches and buttons pointing to unavailable records disappear automatically. The Halloween filter applies only to matching events during the current Pacific October. Light shows require the explicit `lightShow` flag. The app checks at launch, on manual refresh, on reconnect and about every five minutes while visible. A last good settings copy is available for up to 24 hours offline. Time windows still apply offline. An older copy cannot learn about a manual change until the device reconnects. Use an exclusive end time on seasonal links.

## Featured posts

Always edit the repository copy of `public/featured-posts.json`. The production build omits disabled cards from `dist/featured-posts.json` so earlier apps that ignore switches cannot show them. A disabled 2026 song vote keeps only the ID and destination with no placements for the visitor link recovery. Source settings stay intact for reuse. Treat all source content as public, including disabled entries.

Edit [public/featured-posts.json](../public/featured-posts.json) and publish it through the existing website workflow. Apps with featured-post support check this file when they refresh. An empty `posts` array keeps every slot empty. The first active, valid post in each placement gets the slot.

The website shows the first active event-target post above the calendar filters for the selected upcoming events view. The featured event must match the current filters and still be available in the catalog. The card opens the existing event details.

Use one title, one short sentence and one action. The app formats the card with a choice of three accents and optional artwork. Supply a landscape photo or illustration with a centered subject and descriptive alt text. A roughly 12:5 crop works across phone sizes.

| Field | Value |
| --- | --- |
| `id` | Stable, unique ID for the post |
| `title` | Headline, up to 96 characters |
| `enabled`, `eyebrow` | Optional per-post switch, default true, and small app heading up to 28 characters |
| `placements` | One or more of `events`, `toy-drop-offs`, `toy-drive-events`, `halloween-events` and `light-shows` |
| `target` | See the action types below |
| `summary`, `actionLabel` | Optional description up to 200 characters and button label up to 35 characters |
| `startsAt`, `endsAt` | Optional ISO timestamps with a UTC offset. The start is inclusive and the end is exclusive. Use the Pacific offset for that date. |
| `theme` | Optional `default`, `halloween`, or `toy-drive` |
| `image` | Optional object with `url` and `alt`. Host artwork on the community website. |

| Action | Example |
| --- | --- |
| Open any current event | `{"type":"event","id":"event-id-from-events-json"}` |
| Open a collection site | `{"type":"drop-off","id":"location-id-from-dropOffLocations"}` |
| Open a list in the app | `{"type":"section","id":"toy-drive-events"}`. Use a placement name as the ID. The `halloween-events` list is available during Pacific October when the app has eligible trick-or-treat or trunk-or-treat listings. |
| Open a current list button in the app | `{"type":"shortcut","id":"markets"}` |
| Open a public information page | `{"type":"url","href":"/toydrive/"}` or a full HTTPS URL |

For a toy drive with a public information page, a post can appear directly above both the general event list and the drop-off directory:

```json
{
  "posts": [
    {
      "id": "sample-toy-drive",
      "title": "Community toy drive",
      "summary": "Find out what to bring and where to drop it off.",
      "actionLabel": "See toy drive details",
      "placements": ["events", "toy-drop-offs"],
      "target": { "type": "url", "href": "/toydrive/" },
      "theme": "toy-drive",
      "startsAt": "2026-11-28T08:00:00-08:00",
      "endsAt": "2026-12-13T00:00:00-08:00"
    }
  ]
}
```

Use verified public dates and details in live posts. Verify the destination and image over HTTPS, and check the card in the app before announcing it. For an in-app action, use the actual catalog ID. The app skips expired, closed, missing, or invalid targets. Set an end for time-sensitive content so it expires on devices that still have the previous response in memory. A successful refresh with an empty list clears the slots. The settings file is separate from calendar entries and drop-off locations. On the app, narrowing the search or choosing a date makes room for results. The website features event targets and offers separate public links. Preserve previously published URLs that are used by active campaigns.
