import data from "@/data/captcha.json";

/** [picture id, alt text, right answer]. The answer is null where it is a matter of opinion. */
type Picture = [string, string, boolean | null];

/** One photo cut into sixteen squares. `edge` squares are accepted either way. */
export interface Scene {
  id: string;
  alt: string;
  squares: number[];
  edge: number[];
}

export const pictures = data.pictures as unknown as Record<string, Picture[]>;
export const scenes = data.scenes as Scene[];
export const SCENE_SQUARES = 16;

/** What one visitor picked in one round. This is the row we would train on. */
export interface Answer {
  visit: string;
  round: string;
  shown: string[];
  picked: string[];
  attempt: number;
  ms: number;
  automated: boolean;
}

const ids = new Map(Object.entries(pictures).map(([round, list]) => [round, new Set(list.map(([id]) => id))]));
const sceneIds = new Set(scenes.map(({ id }) => id));

/** Accepts only answers the captcha could really have produced. */
export function parseAnswer(value: unknown): Answer | null {
  if (typeof value !== "object" || value === null) return null;
  const { visit, round, shown, picked, attempt, ms, automated } = value as Record<string, unknown>;

  const isList = (list: unknown): list is string[] =>
    Array.isArray(list) && list.length <= SCENE_SQUARES && list.every((item) => typeof item === "string");

  if (typeof visit !== "string" || !/^[0-9a-f-]{36}$/.test(visit)) return null;
  if (typeof round !== "string" || !isList(shown) || !isList(picked)) return null;
  if (new Set(picked).size !== picked.length) return null;
  if (!Number.isInteger(attempt) || !Number.isInteger(ms)) return null;

  const known = ids.get(round);
  const valid =
    round === "cat"
      ? shown.length === 1 &&
        sceneIds.has(shown[0]) &&
        picked.every((square) => /^([1-9]|1[0-6])$/.test(square))
      : known !== undefined &&
        shown.every((id) => known.has(id)) &&
        picked.every((id) => shown.includes(id));

  if (!valid) return null;

  return {
    visit,
    round,
    shown,
    picked,
    attempt: attempt as number,
    ms: ms as number,
    automated: automated === true,
  };
}
