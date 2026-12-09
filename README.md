# radar.

A tiny, free visit counter for all my sites. It pings my phone whenever a real person (not me) visits and shows who's online right now.

**Dashboard:** [abhi-radar.vercel.app](https://abhi-radar.vercel.app) (password protected)

## How it works

- Every site loads `r.js` with one line:
  ```html
  <script defer src="https://abhi-radar.vercel.app/r.js" data-site="koiportfolio"></script>
  ```
- `r.js` gives each browser a random ID (no cookies, no IP stored). It sends one hit per page view, plus a heartbeat every minute while the tab is open, which powers "online now". Bots, headless browsers and localhost are skipped.
- `api/hit.js` stores the counts in Upstash Redis and sends a ping the first time each person visits a site that day. Every ping says whether it's a new visitor or someone coming back, plus the city, device, referrer, page and the number of people today. There's a cap of 200 pings a day.
- `api/stats.js` and `public/index.html` make up the private dashboard: online now, today / 7 / 30 day counts, a sparkline per site, top referrers and countries, and the latest visits.

## Not counting myself

Open any site once with `?me` at the end of the address, for example `https://koiportfolio.vercel.app/?me`. That browser is then ignored on that site. Do it on both laptop and phone. All GitHub Pages sites share one address (`abhiramiramadas.github.io`), so one `?me` there covers all of them. `?notme` undoes it.

## Phone notifications

Pings can go to any of these. Set up whichever ones you want; the rest are skipped.

- **ntfy** (recommended, free, no account): install the ntfy app, subscribe to your topic, and set `NTFY_TOPIC`. Treat the topic name like a password.
- **Gmail**: turn on 2-Step Verification, make an App Password at myaccount.google.com/apppasswords, and set `GMAIL_USER` and `GMAIL_APP_PASSWORD`.
- **Telegram**: set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`.
- **WhatsApp** via CallMeBot (free, personal use, often full): set `WHATSAPP_PHONE` and `WHATSAPP_APIKEY`.

## Settings (Vercel → abhi-radar → Settings → Environment Variables)

| Name | What |
|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Added automatically when Upstash for Redis is connected (Storage tab) |
| `DASHBOARD_KEY` | Password for the dashboard |
| `NTFY_TOPIC` | ntfy topic name |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `NOTIFY_EMAIL` | Gmail pings. `NOTIFY_EMAIL` is optional and defaults to `GMAIL_USER` |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Telegram pings |
| `WHATSAPP_PHONE`, `WHATSAPP_APIKEY` | WhatsApp pings via CallMeBot |

Changing a setting needs a redeploy to take effect.

## Stack

Vercel serverless functions (Node, ES modules), Upstash Redis over REST, and nodemailer for Gmail. No framework and no build step.
