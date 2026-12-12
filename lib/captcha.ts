import data from "@/data/captcha.json";

/** One photo cut into sixteen squares, and the ones with the cat in them. */
export interface Scene {
  id: string;
  alt: string;
  squares: number[];
}

/** The pictures for each question, as [picture id, alt text]. */
export const pictures = data.pictures as unknown as Record<string, [string, string][]>;
export const scenes = data.scenes as Scene[];
export const SCENE_SQUARES = 16;

/** What one visitor picked. This is the row we would train on. */
export interface Answer {
  visit: string;
  question: string;
  /** Picture ids, or the one scene. */
  shown: string[];
  /** Picture ids, or square numbers from 1 to 16 for a scene. */
  picked: string[];
  ms: number;
  automated: boolean;
}

const ids = new Map([
  ...Object.entries(pictures).map(([question, list]) => [question, new Set(list.map(([id]) => id))] as const),
  ["cat", new Set(scenes.map(({ id }) => id))] as const,
]);

/** Accepts only answers the captcha could really have produced. */
export function parseAnswer(value: unknown): Answer | null {
  if (typeof value !== "object" || value === null) return null;
  const { visit, question, shown, picked, ms, automated } = value as Record<string, unknown>;

  const isList = (list: unknown): list is string[] =>
    Array.isArray(list) && list.length <= SCENE_SQUARES && list.every((item) => typeof item === "string");

  if (typeof visit !== "string" || !/^[0-9a-f-]{36}$/.test(visit)) return null;
  if (typeof question !== "string" || !isList(shown) || !isList(picked) || !Number.isInteger(ms)) return null;

  const known = ids.get(question);
  if (!known || shown.length === 0 || !shown.every((id) => known.has(id))) return null;
  const isShown = (item: string) => (question === "cat" ? /^([1-9]|1[0-6])$/.test(item) : shown.includes(item));
  if (!picked.every(isShown)) return null;

  return { visit, question, shown, picked, ms: ms as number, automated: automated === true };
}
