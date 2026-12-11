# radar.

A tiny, free visit counter for all my sites. It pings my phone whenever a real person (not me) visits and shows who's online right now.

**Dashboard:** [abhi-radar.vercel.app](https://abhi-radar.vercel.app) (password protected)

## How it works

- Every site loads `r.js` with one line:
  ```html
  <script defer src="https://abhi-radar.vercel.app/r.js" data-site="koiportfolio"></script>
  ```
- `r.js` gives each browser a random ID (no cookies, no IP stored). It sends one hit per page view, plus a heartbeat every minute while the tab is open, which powers "online now". A visit only counts once the person moves the mouse, scrolls, taps or types, so uptime checkers and link-preview bots (which load the page and leave) aren't counted. Known bot user agents, headless browsers and localhost are skipped too.
- `api/hit.js` stores the counts in Upstash Redis and sends a ping the first time each person visits a site that day. Every ping says whether it's a new visitor or someone coming back, plus the city, device, referrer, page and the number of people today. There's a cap of 200 pings a day.
- `api/stats.js` and `public/index.html` make up the private dashboard: online now, today / 7 / 30 day counts, a sparkline per site, top referrers and countries, and the latest visits.

## Public visitor badge

`api/badge.js` serves a [shields.io endpoint](https://shields.io/badges/endpoint-badge) with the number of distinct visitors to one site in the last 7 (or 30, with `&days=30`) days. Nothing else is exposed.

```md
![visitors](https://img.shields.io/endpoint?url=https%3A%2F%2Fabhi-radar.vercel.app%2Fapi%2Fbadge%3Fsite%3Dupstream)
```

## Not counting myself

Open any site once with `?me` at the end of the address, for example `https://koiportfolio.vercel.app/?me`. That browser is then ignored on that site. Do it on both laptop and phone. All GitHub Pages sites share one address (`abhiramiramadas.github.io`), so one `?me` there covers all of them. `?notme` undoes it.

## Phone notifications

Pings go to [ntfy](https://ntfy.sh), which is free and needs no account. Install the ntfy app, subscribe to your topic and set `NTFY_TOPIC`. Treat the topic name like a password.

## Settings (Vercel → abhi-radar → Settings → Environment Variables)

| Name | What |
|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Added automatically when Upstash for Redis is connected (Storage tab) |
| `DASHBOARD_KEY` | Password for the dashboard |
| `NTFY_TOPIC` | ntfy topic name |

Changing a setting needs a redeploy to take effect.

## Stack

Vercel serverless functions (Node, ES modules) and Upstash Redis over REST. No dependencies, no framework and no build step.
