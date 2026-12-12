/** Everything the captcha can ask, shared by the page and the API that stores the answers. */

export interface Round {
  id: "hair" | "paint" | "parcel";
  /** The question, split so the second half can be set larger. */
  ask: [string, string];
  /** What the answer will do. */
  why: string;
  /** The heading while the result plays. */
  live: [string, string];
  /** The agent being trained. */
  agent: string;
  /** One choice instead of several. */
  single?: boolean;
  /** The photo behind the grid, and a clip of the same thing if it moves. */
  picture: string;
  video?: string;
  /** Sixteen squares over one photo, as [id, what is in it]. */
  squares: [string, string][];
}

/** Sixteen squares, described by what is in each one. */
const grid = (contents: string[]): Round["squares"] =>
  contents.map((content, i) => [String(i + 1), `Row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}: ${content}`]);

export const rounds: Round[] = [
  {
    id: "hair",
    ask: ["Select every square with", "the cat"],
    why: "VAR will check any close calls.",
    live: ["VAR check", "Possible cat"],
    agent: "Cat detector",
    picture: "hair/cat.webp",
    video: "hair/cat.mp4",
    squares: grid([
      "the sofa", "the cat’s back", "the cat’s face", "the cat’s ear and cheek",
      "a back paw", "the cat’s body", "the cat’s body", "a front paw",
      "the sofa", "the tail", "the side of the tail", "the sofa",
      "the sofa, and one hair", "the tip of the tail", "a few hairs of the tail", "the sofa",
    ]),
  },
  {
    id: "paint",
    ask: ["Select every square", "the vacuum should avoid"],
    why: "It will clean everything else.",
    live: ["Cleaning now", "Ceiling camera"],
    agent: "Robot vacuum",
    picture: "room/question.webp",
    squares: grid([
      "a pot plant", "toy bricks", "bare floor", "the legs of a ladder",
      "bare floor", "a mug of coffee on the rug", "the rug", "the cat, next to an open pot of blue paint",
      "a sock", "the rug", "the rug", "the vacuum on its charger",
      "an armchair", "the sofa", "the sofa", "the end of the sofa",
    ]),
  },
  {
    id: "parcel",
    ask: ["Select a safe place", "to leave the parcel"],
    why: "The drone will check it on the way down.",
    live: ["Delivering now", "Drone camera"],
    agent: "Delivery drone",
    single: true,
    picture: "drone/question.webp",
    squares: grid([
      "a swimming pool", "a swimming pool", "the lawn", "a tin roof",
      "the lawn", "a trampoline", "a trampoline", "a washing line",
      "the lawn", "a trampoline", "a trampoline", "a washing line",
      "people having lunch", "people having lunch", "a dog", "a barbecue with sausages on it",
    ]),
  },
];

/** What one visitor picked. This is the row we would train on. */
export interface Answer {
  visit: string;
  question: string;
  /** The squares they could choose from. */
  shown: string[];
  picked: string[];
  ms: number;
  automated: boolean;
}

const isList = (value: unknown): value is string[] => Array.isArray(value) && new Set(value).size === value.length;

/** Accepts only answers the captcha could really have produced. */
export function parseAnswer(value: unknown): Answer | null {
  if (typeof value !== "object" || value === null) return null;
  const { visit, question, shown, picked, ms, automated } = value as Record<string, unknown>;

  const round = rounds.find(({ id }) => id === question);
  if (!round || typeof visit !== "string" || !/^[0-9a-f-]{36}$/.test(visit)) return null;
  if (!isList(shown) || !isList(picked) || !Number.isInteger(ms) || (ms as number) < 0) return null;
  if (shown.length !== 16 || !shown.every((item) => round.squares.some(([id]) => id === item))) return null;
  if (!picked.every((item) => shown.includes(item))) return null;
  if (round.single && picked.length > 1) return null;

  return { visit, question: round.id, shown, picked, ms: ms as number, automated: automated === true };
}
