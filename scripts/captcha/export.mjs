// Writes every saved captcha answer to stdout as JSON Lines, with a description next to each id.
// Usage: node --env-file=.env scripts/captcha/export.mjs > answers.jsonl
import { rounds } from "../../lib/captcha.ts";

const { KV_REST_API_URL: url, KV_REST_API_TOKEN: token } = process.env;
if (!url || !token) {
  console.error("Set KV_REST_API_URL and KV_REST_API_TOKEN first (Vercel > Storage > your Redis store).");
  process.exit(1);
}

const labels = new Map(rounds.map(({ id, squares }) => [id, new Map(squares)]));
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
    const describe = (ids) => ids?.map((id) => ({ id, label: labels.get(answer.question)?.get(id) }));
    console.log(JSON.stringify({ ...answer, shown: describe(answer.shown), picked: describe(answer.picked) }));
  }
  if (result.length < PAGE) break;
}
