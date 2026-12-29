# Records Page (`web/records.mjs`)

## Shelves and Catalog (10 items)

| Shelf | Count | Entries |
|---|---:|---|
| Delivery Styles (`deliveries`) | 4 | First Delivery, Steady Hands (safe routes only), Shortcut Runner (short-route delivery), Zero Losses (win with 0 lost) |
| Speed and Timing (`speed`) | 3 | Right on Time (win by tick 6), Express Relay (win by tick 5), Bridge Survivor (win after losing >= 1 parcel) |
| Dispatch Mastery (`mastery`) | 3 | Bridge Closed (lose parcel on short route), Changing Bridges (win on 3 distinct seeds), Two-Track Dispatch (win with both safe & short) |

## Storage and Completion Rules

- Storage key: `localStorage['parcel-relay.collection.v1']` (independent from `parcel-relay-lang`).
- Percentage: `0%` when empty, `100%` when all 10 items are unlocked, and `Math.min(99, Math.floor(got * 100 / total))` while any item remains locked.
- Resilience: Unknown IDs and distinct won seeds are preserved across saves; malformed JSON falls back cleanly to an empty record.

## Locked Redaction and Rendering

- `buildRecordsView` places only `"???"` and a non-spoiler hint on locked cards; real titles and descriptions are omitted from locked view models.
- All icons and lock symbols are drawn with geometric inline SVG (no emoji).
- The overlay opens from the header Records button and closes with the Close button or `Escape`.

## Verification

```bash
make web
node --test web/rules.test.mjs web/i18n.test.mjs web/records.test.mjs
```
