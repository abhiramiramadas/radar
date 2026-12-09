// Public visitor badge for a README, via shields.io's endpoint format:
//   https://img.shields.io/endpoint?url=https://abhi-radar.vercel.app/api/badge?site=upstream
// Shows distinct visitors to one site over the last 7 or 30 days (IST days). Counts only.
import { hasRedis, pipeline } from "../lib/redis.js";

const istDate = (d) => new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600");
  const site = String(req.query.site || "").toLowerCase().replace(/[^\w.-]/g, "").slice(0, 40);
  const days = Number(req.query.days) === 30 ? 30 : 7;
  const badge = (message, color = "a78bfa") =>
    res.status(200).json({ schemaVersion: 1, label: `visitors · ${days}d`, message, color });

  if (!hasRedis || !site) return badge("n/a", "lightgrey");
  try {
    const [known] = await pipeline([["SISMEMBER", "sites", site]]);
    if (!known) return badge("n/a", "lightgrey");
    const now = new Date();
    const keys = Array.from({ length: days }, (_, i) => `u:${istDate(new Date(now - i * 864e5))}:${site}`);
    const [members] = await pipeline([["SUNION", ...keys]]);
    return badge(String((members || []).length));
  } catch {
    return badge("n/a", "lightgrey");
  }
}
