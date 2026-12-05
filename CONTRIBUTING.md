# Contributing

## Development

```sh
pnpm install
pnpm dev                          # database in ./data
pnpm check                        # types
pnpm lint                         # prettier + eslint
pnpm vitest run --project server  # unit tests
pnpm db:generate                  # after changing src/lib/server/db/schema.ts
docker build -t vibes-hamtdag .   # production image
```

Migrations in `drizzle/` are applied on start.

## Architecture

One SvelteKit (adapter-node) process:

```
address search (remote query) ──┐
/calendar/<id>.ics ─────────────┤
                                ▼
                 SQLite cache (stale-while-revalidate)
                                │ miss / stale
                                ▼
          Affärsverken API ─▶ schema.pdf ─▶ unpdf ─▶ parseSchedulePdf ─▶ buildCalendar
```

Affärsverken API (`kundapi.affarsverken.se`), the one affarsverken.se uses:

1. `POST /api/v1/open-api/login?BrandName=Affarsverken`: anonymous JWT as plain text (needs `Content-Length`)
2. `GET …/waste/buildings/search?address=…`: addresses with `buildingId` and a base64 JSON `query` key
3. `GET …/waste/buildings/<key>`: services and the PDF path. Only `BuildingId` in the key matters, so the app builds it from the id (`buildingKey`). No address in the response: it comes from search results, else from the PDF.
4. `GET …/waste/buildings/<key>/schema.pdf`: all pickups of the next ~12 months

The PDF is the source of truth; services missing from it fall back to `nextPickup` from the JSON.

## Caching

| What                          | Fresh for | Then                                          |
| ----------------------------- | --------- | --------------------------------------------- |
| Address (JSON + schedule PDF) | 6 h       | refreshed in the background, kept 30 days     |
| Search results                | 24 h      | refreshed in the background, kept 7 days      |
| Calendar feed                 | 1 h       | calendar apps are asked to refresh every 12 h |

## Code map

- [affarsverken.ts](src/lib/server/affarsverken.ts): API client
- [cache.ts](src/lib/server/cache.ts): stale-while-revalidate cache
- [schedule.ts](src/lib/schedule.ts): PDF parsing, dates, ids (pure, with spec)
- [ical.ts](src/lib/ical.ts): iCal generation (RFC 5545)
- [waste.remote.ts](src/lib/waste.remote.ts): remote functions for the page
- [calendar/[id].ics](src/routes/calendar/[id].ics/+server.ts): calendar feed (`?reminder=18`; legacy `/kalender/…` and `?paminnelse=` still work)
- [components/](src/lib/components/): search and schedule; [ui/](src/lib/components/ui/) uses tailwind-variants

## Releases

Add a changeset (`pnpm changeset`) for every user-facing change. On `main`, the [release workflow](.github/workflows/release.yml) opens a "chore: release" PR; merging it tags the version and pushes the amd64/arm64 image to `ghcr.io/bztes/vibes-hamtdag`.
