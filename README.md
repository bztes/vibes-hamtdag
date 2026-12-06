# Hämtdag

Shows the waste pickup dates for any address in Karlskrona, based on Affärsverken's schedule.

- Search your address, as on affarsverken.se
- See all upcoming pickups per bin at a glance
- Optionally add them to your calendar, with a reminder the evening before

> [!WARNING]
> Private, vibe-coded fun project, not affiliated with Affärsverken. It uses the unofficial API behind affarsverken.se and may break anytime. Check holidays and deviations on affarsverken.se.

## Setup

```sh
mkdir -p hamtdag/data && cd hamtdag
curl -fsSLO https://raw.githubusercontent.com/bztes/vibes-hamtdag/main/compose.yaml
curl -fsSL https://raw.githubusercontent.com/bztes/vibes-hamtdag/main/.env.example -o .env
docker compose up -d
```

Open `http://<server>:3000`. Update with `docker compose pull && docker compose up -d`.

## Configuration (`.env`)

| Variable              | Default  | Description                                                                        |
| --------------------- | -------- | ---------------------------------------------------------------------------------- |
| `ORIGIN`              |          | Plain http only: the URL the app is opened with. Not needed behind an https proxy. |
| `DATA_DIR`            | `./data` | Host path of the database (`app.db`). It is only a cache and safe to delete.       |
| `PORT`                | `3000`   | Host port.                                                                         |
| `CALENDAR_CACHE_DAYS` | `7`      | How long browsers and calendar apps may cache the calendar feed, in days.          |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Disclaimer

Hämtdag is an independent private project and is not affiliated with, endorsed by or supported by Affärsverken Karlskrona AB. "Affärsverken" is their name and trademark. Pickup data comes from their public website and is provided as is, without warranty of any kind. Dates may be wrong or out of date, so always check affarsverken.se for the official schedule, holidays and deviations. Use at your own risk.

## License

[AGPL-3.0-or-later](LICENSE)
