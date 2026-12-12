import { parseAnswer } from "@/lib/captcha";

/*
 * Keeps what people pick in the captcha, as one JSON row per answer in a Redis list.
 * No IP address, user agent or cookie is stored. `scripts/captcha/export.mjs` reads it back.
 */

const MAX_BODY = 2_000;
const MAX_ROWS = 200_000;

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return new Response(null, { status: 403 });

  const body = await request.text();
  if (body.length > MAX_BODY) return new Response(null, { status: 413 });

  let answer;
  try {
    answer = parseAnswer(JSON.parse(body));
  } catch {
    answer = null;
  }
  if (!answer) return new Response(null, { status: 400 });

  const { KV_REST_API_URL: url, KV_REST_API_TOKEN: token } = process.env;
  // Without a store, answers still reach Google Analytics from the browser.
  if (!url || !token) return new Response(null, { status: 204 });

  const row = JSON.stringify({ at: new Date().toISOString(), ...answer });
  const saved = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify([
      ["RPUSH", "captcha:answers", row],
      ["LTRIM", "captcha:answers", -MAX_ROWS, -1],
    ]),
  }).catch(() => null);

  if (!saved?.ok) {
    console.error("Could not save captcha answer", saved?.status);
    return new Response(null, { status: 502 });
  }
  return new Response(null, { status: 204 });
}
