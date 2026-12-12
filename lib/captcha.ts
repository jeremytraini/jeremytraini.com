/** Everything the captcha can ask, shared by the page and the API that stores the answers. */
export interface Round {
  id: "cat" | "room" | "drone" | "car";
  /** The question, split so the second half can be set larger. */
  ask: [string, string];
  /** The heading while the result plays. */
  live: [string, string];
  /** What it was for: "Thanks for training…" */
  trained: string;
  /** One choice instead of several. */
  single?: boolean;
  /** The squares in reading order, as [id, what is in it]. */
  squares: [string, string][];
}

const grid = (inside: Record<number, string>, rest: string): [string, string][] =>
  Array.from({ length: 16 }, (_, i) => [
    String(i + 1),
    `Row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}: ${inside[i + 1] ?? rest}`,
  ]);

export const rounds: Round[] = [
  {
    id: "cat",
    ask: ["Click on every square with", "the cat"],
    live: ["VAR check", "Possible cat"],
    trained: "my cat detector",
    squares: grid(
      {
        2: "the cat’s back", 3: "the cat’s face", 4: "the cat’s ear and cheek",
        5: "a back paw", 6: "the cat’s body", 7: "the cat’s body", 8: "a front paw",
        10: "the tail", 11: "the side of the tail", 13: "the sofa, and one hair",
        14: "the tip of the tail", 15: "a few hairs of the tail",
      },
      "the sofa",
    ),
  },
  {
    id: "room",
    ask: ["Click on everything", "the vacuum should avoid"],
    live: ["Ceiling camera", "Here it goes"],
    trained: "my robot vacuum",
    squares: [
      ["dock", "The robot vacuum on its charger"],
      ["paint", "An open tin of blue paint and a full paint tray"],
      ["lego", "Toy bricks all over the floor"],
      ["pad", "A game controller with a tangled cable"],
      ["plant", "A pot plant on the floor by the window"],
      ["cat", "A ginger cat stretched out on the rug"],
      ["yarn", "A ball of red wool"],
      ["mug", "A mug of coffee on the floor"],
      ["sock", "One grey sock"],
    ],
  },
  {
    id: "drone",
    ask: ["Click on where", "the drone should land"],
    live: ["Downward camera", "Landing"],
    trained: "my delivery drone",
    single: true,
    squares: grid(
      {
        1: "swimming pool", 2: "swimming pool", 4: "shed roof",
        6: "trampoline", 7: "trampoline", 8: "washing line",
        10: "trampoline", 11: "trampoline", 12: "washing line",
        13: "people having lunch", 14: "people having lunch", 15: "a dog on the lawn", 16: "a smoking barbecue",
      },
      "lawn",
    ),
  },
  {
    id: "car",
    ask: ["Click on every square with", "a traffic light"],
    live: ["Front camera", "Back on the road"],
    trained: "my self-driving car",
    squares: grid(
      {
        1: "trees", 2: "sky", 3: "sky", 4: "trees", 5: "trees", 8: "trees",
        6: "traffic lights on the back of a truck", 7: "traffic lights on the back of a truck",
        10: "traffic lights on the back of a truck", 11: "traffic lights on the back of a truck",
        9: "road", 12: "road",
      },
      "the car’s own bonnet",
    ),
  },
];

/** What one visitor picked. This is the row we would train on. */
export interface Answer {
  visit: string;
  question: string;
  picked: string[];
  ms: number;
  automated: boolean;
}

/** Accepts only answers the captcha could really have produced. */
export function parseAnswer(value: unknown): Answer | null {
  if (typeof value !== "object" || value === null) return null;
  const { visit, question, picked, ms, automated } = value as Record<string, unknown>;

  const round = rounds.find(({ id }) => id === question);
  if (!round || typeof visit !== "string" || !/^[0-9a-f-]{36}$/.test(visit)) return null;
  if (!Array.isArray(picked) || new Set(picked).size !== picked.length || !Number.isInteger(ms) || (ms as number) < 0) return null;
  if (!picked.every((item) => round.squares.some(([id]) => id === item))) return null;
  if (round.single && picked.length > 1) return null;

  return { visit, question: round.id, picked, ms: ms as number, automated: automated === true };
}
