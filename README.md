# radar.

A tiny visit counter for all my sites. It tells me when a real person (not me) visits, pings me on WhatsApp, and shows who's online right now.

## How it works

- Every site loads `r.js` with one line:
  ```html
  <script defer src="https://abhi-radar.vercel.app/r.js" data-site="koiportfolio"></script>
  ```
- `r.js` gives each browser a random ID (no cookies, no IP stored) and sends one hit per page view, plus a heartbeat every minute while the tab is open, which powers "online now".
- `api/hit.js` counts unique visitors per site per day in Upstash Redis and sends a WhatsApp (or Telegram) message the first time someone visits a site that day.
- `index.html` is a private dashboard (needs the dashboard key).

## Not counting myself

Open any site once with `?me` at the end of the address, for example `https://koiportfolio.vercel.app/?me`. That browser is ignored on that site from then on. Do it on your laptop and phone. All GitHub Pages sites share one address (`abhiramiramadas.github.io`), so one `?me` there covers all of them. `?notme` undoes it.

## WhatsApp pings

Save **+34 610 39 84 97** as a contact, send it "I allow callmebot to send me messages" on WhatsApp, and it replies with your API key. Free, personal use only.

## Settings (Vercel → radar → Settings → Environment Variables)

| Name | What |
|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Added automatically when you connect Upstash for Redis (Storage tab) |
| `WHATSAPP_PHONE` | Your WhatsApp number with country code, e.g. `+919876543210` |
| `WHATSAPP_APIKEY` | The key CallMeBot sends you on WhatsApp (see below) |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Optional: Telegram pings instead of, or as well as, WhatsApp |
| `DASHBOARD_KEY` | Any password you choose for the dashboard |
