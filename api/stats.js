// Numbers for the dashboard. Needs ?key= matching the DASHBOARD_KEY env var.
import { hasRedis, pipeline } from "../lib/redis.js";

const istDate = (d) => new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const key = process.env.DASHBOARD_KEY;
  if (!key) return res.status(503).json({ error: "Set DASHBOARD_KEY in Vercel first" });
  if (req.query.key !== key) return res.status(401).json({ error: "wrong key" });
  if (!hasRedis) return res.status(503).json({ error: "storage not connected yet" });

  const now = Date.now();
  const days = [...Array(30)].map((_, i) => istDate(new Date(now - i * 864e5)));
  const [sites, online, recent] = await pipeline([
    ["SMEMBERS", "sites"],
    ["ZRANGEBYSCORE", "online", now - 2 * 60 * 1000, "+inf"],
    ["LRANGE", "recent", 0, 99],
  ]);

  const cmds = [];
  for (const s of sites) for (const d of days) cmds.push(["SCARD", `u:${d}:${s}`], ["GET", `v:${d}:${s}`]);
  for (const s of sites) cmds.push(["SCARD", `ever:${s}`], ["HGETALL", `ref:${s}`], ["HGETALL", `geo:${s}`]);
  const out = cmds.length ? await pipeline(cmds) : [];

  const pairs = (arr) => {
    const o = {};
    for (let i = 0; i < (arr || []).length; i += 2) o[arr[i]] = Number(arr[i + 1]);
    return o;
  };
  let k = 0;
  const bySite = {};
  for (const s of sites) {
    bySite[s] = { daily: days.map((d) => ({ day: d, visitors: out[k++] || 0, views: Number(out[k++] || 0) })) };
  }
  for (const s of sites) {
    bySite[s].everVisitors = out[k++] || 0;
    bySite[s].referrers = pairs(out[k++]);
    bySite[s].countries = pairs(out[k++]);
  }

  res.json({
    now,
    online: online.map((x) => x.split("|")[0]),
    sites: bySite,
    recent: recent.map((x) => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean),
  });
}
