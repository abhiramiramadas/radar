// Receives one page view from r.js, counts it, and pings Telegram for a new visitor.
import { hasRedis, pipeline } from "../lib/redis.js";
import nodemailer from "nodemailer";

const DAY_TTL = 60 * 60 * 24 * 400; // keep daily counters ~13 months
// Ping at 1, 5, 10, 25, 50, 100, then every 100 people per day.
const isMilestone = (n) => [1, 5, 10, 25, 50].includes(n) || (n >= 100 && n % 100 === 0);
const ONLINE_MS = 2 * 60 * 1000;

const istDate = (d = new Date()) =>
  new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

const clean = (s, n = 80) => String(s || "").replace(/[^\w .:/@#?=&%+-]/g, "").slice(0, n);

function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try { return JSON.parse(req.body || "{}"); } catch { return {}; }
}

async function telegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
  }).catch(() => {});
}

// WhatsApp via CallMeBot (free, personal use): https://www.callmebot.com/blog/free-api-whatsapp-messages/
async function whatsapp(text) {
  const phone = process.env.WHATSAPP_PHONE;
  const key = process.env.WHATSAPP_APIKEY;
  if (!phone || !key) return;
  const u = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(key)}`;
  await fetch(u).catch(() => {});
}

// ntfy (free push to phone app, no account): https://ntfy.sh
async function ntfy(text) {
  const topic = process.env.NTFY_TOPIC;
  if (!topic) return;
  await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
    method: "POST",
    headers: { Title: "Someone's on your site", Tags: "eyes" },
    body: text,
  }).catch(() => {});
}
// Gmail (free): needs a Google App Password, not your normal password.
async function gmail(text) {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return;
  const t = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  await t.sendMail({
    from: `Radar <${user}>`,
    to: process.env.NOTIFY_EMAIL || user,
    subject: text.split("\n")[0],
    text,
  }).catch(() => {});
}
const notify = (text) => Promise.all([telegram(text), whatsapp(text), ntfy(text), gmail(text)]);

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).end();
  if (!hasRedis) return res.status(503).json({ error: "storage not connected yet" });

  const b = readBody(req);
  const site = clean(b.site, 40).toLowerCase();
  const vid = clean(b.vid, 40);
  if (!site || !vid) return res.status(400).end();

  const ua = String(req.headers["user-agent"] || "");
  if (/bot|crawl|spider|preview|headless|lighthouse|slurp|facebookexternalhit/i.test(ua)) {
    return res.status(204).end();
  }

  const now = Date.now();
  const day = istDate();
  const country = clean(decodeURIComponent(req.headers["x-vercel-ip-country"] || ""), 4);
  const city = clean(decodeURIComponent(req.headers["x-vercel-ip-city"] || ""), 40);
  const path = clean(b.path, 80) || "/";
  let ref = "";
  try { ref = b.ref ? new URL(b.ref).hostname.replace(/^www\./, "") : ""; } catch {}
  const device = /Mobi|Android|iPhone/i.test(ua) ? "mobile" : "desktop";
  const beat = b.type === "beat";

  const cmds = [
    ["ZADD", "online", now, `${site}|${vid}`],
    ["ZREMRANGEBYSCORE", "online", 0, now - ONLINE_MS],
  ];
  if (!beat) {
    cmds.push(
      ["SADD", `u:${day}:${site}`, vid],          // [2] 1 = first visit today on this site
      ["EXPIRE", `u:${day}:${site}`, DAY_TTL],
      ["INCR", `v:${day}:${site}`],
      ["EXPIRE", `v:${day}:${site}`, DAY_TTL],
      ["SADD", "sites", site],
      ["SADD", `ever:${site}`, vid],              // [7] 1 = first visit ever on this site
      ["LPUSH", "recent", JSON.stringify({ t: now, site, path, country, city, ref, device })],
      ["LTRIM", "recent", 0, 299],
    );
    if (ref) cmds.push(["HINCRBY", `ref:${site}`, ref, 1]);
    if (country) cmds.push(["HINCRBY", `geo:${site}`, country, 1]);
  }

  let out;
  try { out = await pipeline(cmds); } catch (e) { return res.status(500).json({ error: e.message }); }

  if (!beat && out[2] === 1) {
    // Count distinct people today across all sites; ping only at milestones.
    const r = await pipeline([
      ["SADD", `all:${day}`, vid],
      ["EXPIRE", `all:${day}`, DAY_TTL],
      ["SCARD", `all:${day}`],
    ]).catch(() => null);
    const n = r ? r[2] : 0;
    if (r && r[0] === 1 && isMilestone(n)) {
      const first = await pipeline([["SET", `ms:${day}:${n}`, 1, "NX", "EX", 172800]]).catch(() => [null]);
      if (first[0] === "OK") {
        const where = [city, country].filter(Boolean).join(", ") || "somewhere";
        const via = ref ? ` · via ${ref}` : "";
        const head = n === 1 ? "👀 First visitor today" : `🎉 ${n} visitors today`;
        await notify(`${head}\nlatest: ${site} · ${where} · ${device}${via}\nhttps://abhi-radar.vercel.app`);
      }
    }
  }
  return res.status(204).end();
}
