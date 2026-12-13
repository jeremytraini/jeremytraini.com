/** Everything the captcha can ask, shared by the page and the API that stores the answers. */

export interface Round {
  id: "hair" | "intruder" | "shark" | "egg";
  /** The question, split so the second half can be set larger. */
  ask: [string, string];
  /** What the answer will do. */
  why: string;
  /** The heading while the result plays. */
  live: [string, string];
  /** The agent being trained. */
  agent: string;
  /** The photo behind the grid, and a clip of the same thing if it moves. */
  picture: string;
  video?: string;
  /** Sixteen squares over one photo, as [id, what is in it]. For the egg, the ways it can end up. */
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
    id: "intruder",
    ask: ["Select every square with", "the intruder"],
    why: "The police will take it from there.",
    live: ["Calling the police", "Home camera"],
    agent: "Home security",
    picture: "home/question.webp",
    video: "home/question.mp4",
    squares: grid([
      "the top of a pot plant", "a bare wall", "a figure in a hat and a long coat", "closed curtains",
      "a tall pot plant", "a television", "the figure’s long coat", "closed curtains",
      "a mug on a coffee table", "a robot vacuum", "the carpet, and the cat’s ears when it turns around", "a pair of shoes under the curtains",
      "a mug on a coffee table", "the arm of the sofa", "a cat with glowing eyes", "the cat’s back",
    ]),
  },
  {
    id: "shark",
    ask: ["Select every square with", "a shark"],
    why: "Lifeguards will move it 1\u00a0km out to sea.",
    live: ["Moving it now", "Beach drone"],
    agent: "Shark patrol",
    picture: "beach/question.webp",
    video: "beach/question.mp4",
    squares: grid([
      "someone sunbathing, and the top of an umbrella", "the edge of a wave", "shallow water", "open water",
      "two beach umbrellas", "someone reading on an inflatable flamingo", "a surfer, the flamingo’s head and a long dark shape under the water", "the back half of the dark shape",
      "seaweed on the sand", "white water", "a dog swimming, and someone floating on their back", "the swimmer’s feet",
      "seaweed on the sand", "white water", "open water", "open water",
    ]),
  },
  {
    id: "egg",
    ask: ["Show the robot how to", "put an egg in the cup"],
    why: "Drag the egg. It will copy what you do.",
    live: ["Lesson saved", "Updating the others"],
    agent: "Egg robot",
    picture: "robot/question.webp",
    squares: [["cup", "in the cup"], ["broken", "broken"], ["beside", "next to the cup"]],
  },
];

/** Where the egg can end up. */
export type Outcome = "cup" | "broken" | "beside";

/** What one visitor picked. This is the row we would train on. */
export interface Answer {
  visit: string;
  question: string;
  /** The squares they could choose from. */
  shown: string[];
  picked: string[];
  ms: number;
  automated: boolean;
  /** How they moved the egg: milliseconds, millimetres across and millimetres up, over and over. */
  path?: number[];
}

const isList = (value: unknown): value is string[] => Array.isArray(value) && new Set(value).size === value.length;

const MOST_STEPS = 180;
const isPath = (value: unknown): value is number[] =>
  Array.isArray(value) && value.length <= MOST_STEPS && value.length % 3 === 0 && value.every((n) => Number.isInteger(n) && Math.abs(n) < 100_000);

/** Accepts only answers the captcha could really have produced. */
export function parseAnswer(value: unknown): Answer | null {
  if (typeof value !== "object" || value === null) return null;
  const { visit, question, shown, picked, ms, automated, path } = value as Record<string, unknown>;

  const round = rounds.find(({ id }) => id === question);
  if (!round || typeof visit !== "string" || !/^[0-9a-f-]{36}$/.test(visit)) return null;
  if (!isList(shown) || !isList(picked) || !Number.isInteger(ms) || (ms as number) < 0) return null;
  if (shown.length !== round.squares.length || !shown.every((item) => round.squares.some(([id]) => id === item))) return null;
  if (!picked.every((item) => shown.includes(item))) return null;

  if (path !== undefined && (round.id !== "egg" || !isPath(path))) return null;

  return { visit, question: round.id, shown, picked, ms: ms as number, automated: automated === true, ...(path && { path }) };
}
