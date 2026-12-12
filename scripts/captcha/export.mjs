// Writes every saved captcha answer to stdout as JSON Lines, with alt text in place of picture ids.
// Usage: node --env-file=.env scripts/captcha/export.mjs > answers.jsonl
import { readFileSync } from "node:fs";

const { KV_REST_API_URL: url, KV_REST_API_TOKEN: token } = process.env;
if (!url || !token) {
  console.error("Set KV_REST_API_URL and KV_REST_API_TOKEN first (Vercel > Storage > your Redis store).");
  process.exit(1);
}

const { pictures, scenes } = JSON.parse(readFileSync(new URL("../../data/captcha.json", import.meta.url)));
const alt = new Map([...Object.values(pictures).flat().map(([id, text]) => [id, text]), ...scenes.map((s) => [s.id, s.alt])]);
const PAGE = 1000;

for (let start = 0; ; start += PAGE) {
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(["LRANGE", "captcha:answers", start, start + PAGE - 1]),
  });
  const { result, error } = await response.json();
  if (error) throw new Error(error);
  for (const row of result) {
    const answer = JSON.parse(row);
    const describe = (id) => ({ id, ...(alt.has(id) && { alt: alt.get(id) }) });
    console.log(JSON.stringify({ ...answer, shown: answer.shown.map(describe), picked: answer.picked.map(describe) }));
  }
  if (result.length < PAGE) break;
}
