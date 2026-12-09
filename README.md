# radar.

A tiny visit counter for all my sites. It tells me when a real person (not me) visits, pings me on Telegram, and shows who's online right now.

## How it works

- Every site loads `r.js` with one line:
  ```html
  <script defer src="https://abhi-radar.vercel.app/r.js" data-site="koiportfolio"></script>
  ```
- `r.js` gives each browser a random ID (no cookies, no IP stored) and sends one hit per page view, plus a heartbeat every minute while the tab is open, which powers "online now".
- `api/hit.js` counts unique visitors per site per day in Upstash Redis and sends a Telegram message the first time someone visits a site that day.
- `index.html` is a private dashboard (needs the dashboard key).

## Not counting myself

Open any site once with `?me` at the end of the address, for example `https://koiportfolio.vercel.app/?me`. That browser is ignored on that site from then on. Do it on your laptop and phone. All GitHub Pages sites share one address (`abhiramiramadas.github.io`), so one `?me` there covers all of them. `?notme` undoes it.

## Settings (Vercel → radar → Settings → Environment Variables)

| Name | What |
|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Added automatically when you connect Upstash for Redis (Storage tab) |
| `TELEGRAM_BOT_TOKEN` | Your Telegram bot token |
| `TELEGRAM_CHAT_ID` | Your chat ID |
| `DASHBOARD_KEY` | Any password you choose for the dashboard |
