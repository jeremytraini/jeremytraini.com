import data from "@/data/captcha.json";
import replyData from "@/data/replies.json";

/** [picture id, alt text, right answer]. The answer is null where it is a matter of opinion. */
export type Picture = [string, string, boolean | null];

/** One photo cut into sixteen squares. `edge` squares are accepted either way. */
export interface Scene {
  id: string;
  alt: string;
  squares: number[];
  edge: number[];
}

/** A photo from above, cut into 25 squares. `avoid` says what is in the squares a drone can't land on or cross. */
export interface Airspace {
  id: string;
  alt: string;
  start: number;
  goal: number;
  avoid: Record<string, string>;
}

/** A message and two ways to answer it. */
export interface Message {
  id: string;
  from: string;
  when: string;
  text: string;
  replies: string[];
}

export const pictures = data.pictures as unknown as Record<string, Picture[]>;
export const scenes = data.scenes as Scene[];
export const airspaces = data.airspaces as unknown as Airspace[];
export const messages = replyData as Message[];
export const screenIds = [
  "till", "boarding", "cancel", "calendar", "forecast", "player",
  "signup", "push", "poll", "storage", "cookies", "parcel",
] as const;
export type ScreenId = (typeof screenIds)[number];

export const SCENE_SQUARES = 16;
export const AIRSPACE_SIDE = 5;

/** What one visitor did in one question. This is the row we would train on. */
export interface Answer {
  visit: string;
  round: string;
  /** Ids of the pictures, scene, screen or message shown. */
  shown: string[];
  /** Picture ids, square numbers, screen parts or reply numbers, in the order they were picked. */
  picked: string[];
  attempt: number;
  ms: number;
  automated: boolean;
}

const MAX_PICKED = 80;

const ids = new Map<string, Set<string>>([
  ...Object.entries(pictures).map(([round, list]) => [round, new Set(list.map(([id]) => id))] as const),
  ["cat", new Set(scenes.map(({ id }) => id))],
  ["drone", new Set(airspaces.map(({ id }) => id))],
  ["reply", new Set(messages.map(({ id }) => id))],
  ["screen", new Set<string>(screenIds)],
]);

const numberUpTo = (max: number) => (item: string) => /^[1-9]\d?$/.test(item) && Number(item) <= max;

const pickable: Record<string, (item: string) => boolean> = {
  cat: numberUpTo(SCENE_SQUARES),
  drone: numberUpTo(AIRSPACE_SIDE ** 2),
  reply: numberUpTo(2),
  screen: (item) => /^[a-z]{1,12}$/.test(item),
};

/** Accepts only answers the captcha could really have produced. */
export function parseAnswer(value: unknown): Answer | null {
  if (typeof value !== "object" || value === null) return null;
  const { visit, round, shown, picked, attempt, ms, automated } = value as Record<string, unknown>;

  const isList = (list: unknown, max: number): list is string[] =>
    Array.isArray(list) && list.length <= max && list.every((item) => typeof item === "string");

  if (typeof visit !== "string" || !/^[0-9a-f-]{36}$/.test(visit)) return null;
  if (typeof round !== "string" || !isList(shown, 9) || !isList(picked, MAX_PICKED)) return null;
  if (!Number.isInteger(attempt) || !Number.isInteger(ms)) return null;

  const known = ids.get(round);
  if (!known || shown.length === 0 || !shown.every((id) => known.has(id))) return null;
  if (!picked.every((item) => (pickable[round] ? pickable[round](item) : shown.includes(item)))) return null;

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
