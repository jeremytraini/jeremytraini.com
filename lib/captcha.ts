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
  /** Every picture it can show, as [id, what is in it]. */
  squares: [string, string][];
  /** Pictures that are always in the nine. The rest are drawn at random. */
  always?: string[];
  /** The squares keep their order, because their position means something. */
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
      ["cat_sit", "A fluffy ginger cat sitting on the doormat"],
      ["cat_tail", "The back end of a ginger cat leaving the picture"],
      ["cat_face", "A ginger cat’s face, very close to the camera"],
      ["man", "A man in pyjamas lying on the doormat with his arm through the cat flap"],
      ["fox", "A fox, sitting like a cat"],
      ["possum", "A possum standing on its hind legs"],
      ["ducks", "A duck and five ducklings"],
      ["ibis", "An ibis looking at the cat flap"],
      ["grey", "Somebody else’s grey cat"],
      ["dog", "A brown dog"],
      ["chook", "A brown hen"],
      ["lizard", "A big goanna"],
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
      ["chicken", "The cat carrying a whole roast chicken"],
      ["bread", "The cat carrying a baguette sideways"],
      ["gnome", "The cat carrying a garden gnome"],
      ["sock", "The cat carrying a striped sock"],
      ["remote", "The cat carrying a TV remote"],
      ["thong", "The cat carrying one thong, the footwear"],
      ["fish", "The cat carrying a whole fish"],
      ["snags", "The cat dragging a string of sausages"],
      ["mouse", "The cat carrying a toy mouse"],
      ["note", "The cat carrying a fifty dollar note"],
      ["phone", "The cat carrying a calculator"],
      ["glove", "The cat carrying a gardening glove"],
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
      ["stare", "The cat staring into the camera"],
      ["yawn", "The cat yawning, or screaming"],
      ["paw", "The cat with one paw in the empty bowl"],
      ["flop", "The cat collapsed next to the bowl"],
      ["head", "The cat with its whole head in the bowl"],
      ["lick", "The cat licking its nose"],
      ["legs", "The cat standing up against the camera"],
      ["sleep", "The cat asleep in the bowl"],
      ["ears", "Two ears and two eyes behind the bowl"],
      ["side", "The cat looking disappointed"],
      ["far", "The cat sprinting towards the bowl"],
      ["belly", "The cat on its back next to the bowl"],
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
    why: "These are its own cameras. It will run over the rest.",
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
    why: "It goes wherever you pick.",
    live: ["On its way", "The vacuum’s view"],
    trained: "my robot vacuum",
    single: true,
    always: ["street", "stairs"],
    squares: [
      ["street", "The street, through the open front door"],
      ["stairs", "The top of the stairs"],
      ["bath", "A bathroom with an overflowing bath"],
      ["flour", "A kitchen with a burst bag of flour"],
      ["party", "A dinner party"],
      ["bed", "Under the bed, where something has eyes"],
      ["fire", "A fireplace full of ash"],
      ["litter", "The litter tray, with the cat in it"],
      ["kids", "A child’s bedroom covered in toy bricks"],
      ["lift", "A lift with its doors open"],
    ],
  },
  {
    id: "suck",
    situation: "vacuum",
    ask: ["Select everything", "the vacuum should pick up"],
    why: "Whatever you pick goes in its dust bin.",
    live: ["Finished cleaning", "Dust bin camera"],
    trained: "my robot vacuum",
    always: ["ring", "hamster", "crumbs"],
    squares: [
      ["crumbs", "Toast crumbs and cornflakes"],
      ["ring", "An engagement ring"],
      ["hamster", "A hamster"],
      ["fluff", "A ball of dust and cat hair"],
      ["airpod", "One wireless earbud"],
      ["money", "A fifty dollar note"],
      ["spider", "A huntsman spider"],
      ["key", "A car key"],
      ["popcorn", "Spilled popcorn"],
      ["tooth", "A baby tooth and a note for the tooth fairy"],
      ["lego", "One red toy brick"],
      ["chip", "One potato chip"],
    ],
  },
  {
    id: "lights",
    situation: "car",
    ask: ["Select every", "traffic light"],
    why: "The car will stop at whatever you pick.",
    live: ["Driving now", "The car’s view"],
    trained: "my self-driving car",
    always: ["real", "real2", "moon", "truck"],
    squares: [
      ["real", "A red traffic light"],
      ["real2", "A green traffic light at night"],
      ["real3", "An amber traffic light in the rain"],
      ["moon", "A full moon, low over the road"],
      ["truck", "A truck carrying a load of traffic lights"],
      ["kid", "A child dressed as a traffic light"],
      ["undies", "Red, yellow and green underpants on a washing line"],
      ["balloons", "A red, a yellow and a green balloon on a letterbox"],
      ["tree", "A house covered in Christmas lights"],
      ["poster", "A billboard with a photo of a traffic light"],
      ["bin", "Three bins with red, yellow and green lids"],
      ["cones", "A road worker holding a stop sign"],
    ],
  },
  {
    id: "people",
    situation: "car",
    ask: ["Select every", "person"],
    why: "The car will wait for them to cross.",
    live: ["Giving way", "The car’s view"],
    trained: "my self-driving car",
    always: ["gran", "trex", "tube"],
    squares: [
      ["gran", "A woman with a shopping trolley"],
      ["trex", "Someone in an inflatable T-rex costume with their shopping"],
      ["tube", "An inflatable tube man"],
      ["coat", "Someone very tall in a long coat, with a second face looking out of it"],
      ["kangaroo", "A kangaroo, standing up"],
      ["scarecrow", "A scarecrow"],
      ["mannequin", "A shop mannequin"],
      ["cutout", "A cardboard cutout of a man giving a thumbs up"],
      ["snow", "A dog in a raincoat, standing on its hind legs"],
      ["gnome", "A garden gnome"],
      ["band", "Four men walking across in a row"],
      ["statue", "A statue"],
    ],
  },
  {
    id: "park",
    situation: "car",
    ask: ["Where should the car", "park?"],
    why: "It parks wherever you pick.",
    live: ["Parking now", "The car’s view"],
    trained: "my self-driving car",
    single: true,
    always: ["ramp", "carrier", "space"],
    squares: [
      ["ramp", "A boat ramp going down into the water"],
      ["carrier", "The ramps of a car transporter"],
      ["space", "An empty parking space"],
      ["trolley", "A supermarket trolley bay"],
      ["cricket", "The middle of a cricket pitch"],
      ["wash", "A car wash"],
      ["wedding", "The aisle at a wedding"],
      ["beach", "A beach at low tide"],
      ["garage", "A stranger’s open garage"],
      ["ferry", "A car ferry"],
      ["pool", "A backyard with a pool"],
      ["sheep", "A paddock full of sheep"],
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
