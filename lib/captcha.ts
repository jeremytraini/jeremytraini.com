/** Everything the captcha can ask, shared by the page and the API that stores the answers. */

export type Situation = "cat" | "vacuum" | "car";

export interface Round {
  id: string;
  situation: Situation;
  /** The question, split so the second half can be set larger. */
  ask: [string, string];
  /** What the answer will do. */
  why: string;
  /** The heading while the result plays. */
  live: [string, string];
  /** What it was for: "Thanks for training…" */
  trained: string;
  /** One choice instead of several. */
  single?: boolean;
  /**
   * Every picture it can show, as [id, what is in it]. They all have to come from one device: either
   * its cameras at one moment, or one camera over time, listed in the order of the clocks on them.
   */
  squares: [string, string][];
  /** Pictures that are always in the nine. The rest are drawn at random. */
  always?: string[];
  /** Shows all of them, because each one's position means something. */
  fixed?: boolean;
}

const cell = (i: number) => `Row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}`;
const inside: Record<number, string> = {
  2: "the cat’s back", 3: "the cat’s face", 4: "the cat’s ear and cheek",
  5: "a back paw", 6: "the cat’s body", 7: "the cat’s body", 8: "a front paw",
  10: "the tail", 11: "the side of the tail", 13: "the sofa, and one hair",
  14: "the tip of the tail", 15: "a few hairs of the tail",
};

export const rounds: Round[] = [
  {
    id: "who",
    situation: "cat",
    ask: ["Select every photo of", "my cat"],
    why: "The cat flap lets in whoever you pick.",
    live: ["The cat flap is open", "Kitchen camera"],
    trained: "my cat flap",
    always: ["cat_sit", "cat_tail", "cat_face", "man"],
    squares: [
      ["possum", "A possum standing on its hind legs"],
      ["cat_tail", "The back end of a ginger cat leaving the picture"],
      ["chook", "A brown hen"],
      ["dog", "A brown dog"],
      ["ibis", "An ibis looking at the cat flap"],
      ["cat_sit", "A fluffy ginger cat sitting on the doormat"],
      ["ducks", "A duck and five ducklings"],
      ["lizard", "A big goanna"],
      ["cat_face", "A ginger cat’s face, very close to the camera"],
      ["grey", "Somebody else’s grey cat"],
      ["man", "A man in pyjamas lying on the doormat with his arm through the cat flap"],
      ["fox", "A fox, sitting like a cat"],
    ],
  },
  {
    id: "carry",
    situation: "cat",
    ask: ["Select everything", "the cat can’t bring inside"],
    why: "The cat flap stays shut for whatever you pick.",
    live: ["Everything else got in", "Kitchen camera"],
    trained: "my cat flap",
    always: ["chicken", "bread", "gnome"],
    squares: [
      ["mouse", "The cat carrying a toy mouse"],
      ["snags", "The cat dragging a string of sausages"],
      ["thong", "The cat carrying one thong, the footwear"],
      ["bread", "The cat carrying a baguette sideways"],
      ["remote", "The cat carrying a TV remote"],
      ["glove", "The cat carrying a gardening glove"],
      ["chicken", "The cat carrying a whole roast chicken"],
      ["note", "The cat carrying a fifty dollar note"],
      ["sock", "The cat carrying a striped sock"],
      ["gnome", "The cat carrying a garden gnome"],
      ["fish", "The cat carrying a whole fish"],
      ["phone", "The cat carrying a calculator"],
    ],
  },
  {
    id: "fed",
    situation: "cat",
    ask: ["Select every time", "the cat looks hungry"],
    why: "The cat feeder serves a meal for each one.",
    live: ["Dinner is served", "Cat feeder camera"],
    trained: "my cat feeder",
    squares: [
      ["yawn", "The cat yawning, or screaming"],
      ["far", "The cat sprinting towards the bowl"],
      ["paw", "The cat with one paw in the empty bowl"],
      ["side", "The cat looking disappointed"],
      ["stare", "The cat staring into the camera"],
      ["belly", "The cat on its back next to the bowl"],
      ["legs", "The cat standing up against the camera"],
      ["ears", "Two ears and two eyes behind the bowl"],
      ["head", "The cat with its whole head in the bowl"],
      ["lick", "The cat licking its nose"],
      ["flop", "The cat collapsed next to the bowl"],
      ["sleep", "The cat asleep in the bowl"],
    ],
  },
  {
    id: "hair",
    situation: "cat",
    ask: ["Select every square with", "the cat"],
    why: "VAR will check any close calls.",
    live: ["VAR check", "Possible cat"],
    trained: "my cat detector",
    fixed: true,
    squares: Array.from({ length: 16 }, (_, i) => [String(i + 1), `${cell(i)}: ${inside[i + 1] ?? "the sofa"}`]),
  },
  {
    id: "avoid",
    situation: "vacuum",
    ask: ["Select everything", "the vacuum should avoid"],
    why: "Its nine cameras can see all this. It runs over the rest.",
    live: ["Cleaning now", "The vacuum’s view"],
    trained: "my robot vacuum",
    fixed: true,
    squares: [
      ["frontleft", "Front left camera: a mug of coffee on the floor"],
      ["front", "Front camera: toy bricks all over the floor"],
      ["frontright", "Front right camera: a pot plant"],
      ["left", "Left camera: one striped sock"],
      ["top", "Top camera: the cat, looking down at it"],
      ["right", "Right camera: a tangled cable that leads to the TV"],
      ["rearleft", "Rear left camera: a ball of red wool"],
      ["rear", "Rear camera: its own charger"],
      ["rearright", "Rear right camera: an open tin of blue paint and a full paint tray"],
    ],
  },
  {
    id: "next",
    situation: "vacuum",
    ask: ["Where should the vacuum", "clean next?"],
    why: "These are its nine cameras. It goes wherever you pick.",
    live: ["On its way", "The vacuum’s view"],
    trained: "my robot vacuum",
    single: true,
    fixed: true,
    squares: [
      ["kids", "Front left camera: a child’s bedroom covered in toy bricks"],
      ["street", "Front camera: the street, through the open front door"],
      ["party", "Front right camera: a dinner party, seen from the floor"],
      ["bath", "Left camera: a bathroom with an overflowing bath"],
      ["up", "Top camera: a toddler reaching down to pick it up"],
      ["flour", "Right camera: a kitchen with a burst bag of flour"],
      ["litter", "Rear left camera: the litter tray, with the cat in it"],
      ["stairs", "Rear camera: the top of the stairs"],
      ["bed", "Rear right camera: a bed with two eyes under it"],
    ],
  },
  {
    id: "suck",
    situation: "vacuum",
    ask: ["Select everything", "the vacuum should pick up"],
    why: "Its camera found all this. Your picks go in the bin.",
    live: ["Finished cleaning", "Dust bin camera"],
    trained: "my robot vacuum",
    always: ["ring", "hamster", "crumbs"],
    squares: [
      ["crumbs", "Toast crumbs and cornflakes"],
      ["airpod", "One wireless earbud"],
      ["popcorn", "Spilled popcorn"],
      ["ring", "An engagement ring"],
      ["spider", "A huntsman spider"],
      ["chip", "One potato chip"],
      ["money", "A fifty dollar note"],
      ["lego", "One red toy brick"],
      ["hamster", "A hamster"],
      ["fluff", "A ball of dust and cat hair"],
      ["key", "A car key"],
      ["tooth", "A baby tooth and a note for the tooth fairy"],
    ],
  },
  {
    id: "pickup",
    situation: "car",
    ask: ["Select everyone", "the car should pick up"],
    why: "It passed these today. They all share the back seat.",
    live: ["On the way home", "Cabin camera"],
    trained: "my self-driving car",
    always: ["bride", "goat", "tuba"],
    squares: [
      ["dog", "A dog with a small suitcase"],
      ["bride", "A bride, waving"],
      ["palm", "A man holding a very large palm tree"],
      ["emu", "An emu"],
      ["astronaut", "An astronaut"],
      ["tuba", "A woman with a tuba"],
      ["pelican", "A pelican"],
      ["banana", "Someone dressed as a banana"],
      ["goat", "A goat"],
      ["surfer", "A surfer, dripping wet, with a surfboard"],
      ["clown", "A clown with a lot of balloons"],
      ["cake", "A baker holding a three-tier wedding cake"],
    ],
  },
  {
    id: "people",
    situation: "car",
    ask: ["Select every", "person"],
    why: "Its camera saw these. It waits for anyone you pick.",
    live: ["Giving way", "The car’s view"],
    trained: "my self-driving car",
    always: ["gran", "trex", "tube"],
    squares: [
      ["gran", "A woman with a shopping trolley"],
      ["kangaroo", "A kangaroo, standing up"],
      ["cutout", "A cardboard cutout of a man giving a thumbs up"],
      ["band", "Four men walking across in a row"],
      ["tube", "An inflatable tube man"],
      ["gnome", "A garden gnome"],
      ["coat", "Someone very tall in a long coat, with a second face looking out of it"],
      ["scarecrow", "A scarecrow"],
      ["trex", "Someone in an inflatable T-rex costume with their shopping"],
      ["snow", "A dog in a raincoat, standing on its hind legs"],
      ["statue", "A statue"],
      ["mannequin", "A shop mannequin"],
    ],
  },
  {
    id: "park",
    situation: "car",
    ask: ["Where should the car", "park?"],
    why: "It passed these today. It goes back to your pick.",
    live: ["Parking now", "The car’s view"],
    trained: "my self-driving car",
    single: true,
    always: ["ramp", "carrier", "space"],
    squares: [
      ["beach", "A beach at low tide"],
      ["space", "An empty parking space"],
      ["sheep", "A paddock full of sheep"],
      ["carrier", "The ramps of a car transporter"],
      ["pool", "A backyard with a pool"],
      ["ramp", "A boat ramp going down into the water"],
      ["cricket", "The middle of a cricket pitch"],
      ["ferry", "A car ferry"],
      ["trolley", "A supermarket trolley bay"],
      ["garage", "A stranger’s open garage"],
      ["wedding", "The aisle at a wedding"],
      ["wash", "A car wash"],
    ],
  },
];

/** What one visitor picked. This is the row we would train on. */
export interface Answer {
  visit: string;
  question: string;
  /** The pictures they could choose from. */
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
  if (shown.length !== (round.squares.length === 16 ? 16 : 9)) return null;
  if (!shown.every((item) => round.squares.some(([id]) => id === item))) return null;
  if (!picked.every((item) => shown.includes(item))) return null;
  if (round.single && picked.length > 1) return null;

  return { visit, question: round.id, shown, picked, ms: ms as number, automated: automated === true };
}
