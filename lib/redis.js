// Tiny Upstash Redis REST client (works with the Vercel Marketplace "Upstash for Redis"
// integration, which sets KV_REST_API_URL / KV_REST_API_TOKEN, or plain Upstash env names).
const URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export const hasRedis = Boolean(URL && TOKEN);

// Runs several commands in one request. Each command is an array, e.g. ["INCR", "k"].
export async function pipeline(cmds) {
  if (!hasRedis) throw new Error("storage not connected");
  const r = await fetch(`${URL}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  const out = await r.json();
  return out.map((x) => x.result);
}
