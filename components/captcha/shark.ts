import { detect, list, squareBox, stamp, type Box } from "./overlay";
import { SIZE, type Scene } from "./Screen";

/*
 * A lifesaving drone. Lifeguards move whatever was picked a kilometre out to sea, which is what
 * really happens to sharks near some Australian beaches. Each thing is its own cut-out, so any
 * mix of squares can end up out there together.
 */

interface Thing {
  moved: string;
  box: Box;
  /** The middle and the width of it in the open sea, in pixels. */
  at: [number, number, number];
}

const THINGS = {
  shark: { moved: "1 shark", box: [64.5, 40.5, 99, 51], at: [420, 452, 280] },
  flamingo: { moved: "1 flamingo", box: [42, 23.5, 54.7, 31.5], at: [498, 262, 132] },
  surfer: { moved: "1 surfer", box: [54, 28, 70.5, 35.5], at: [308, 322, 176] },
  dog: { moved: "1 dog", box: [48, 56, 58, 61], at: [128, 412, 108] },
  man: { moved: "1 swimmer", box: [64, 63, 78.5, 74], at: [196, 548, 150] },
  sunbaker: { moved: "1 sunbather", box: [2, 8, 15, 14.5], at: [420, 130, 146] },
  umbrella: { moved: "2 umbrellas", box: [0.4, 17.5, 15.5, 28], at: [158, 190, 214] },
  weed: { moved: "some seaweed", box: [1.5, 66, 12, 79], at: [552, 570, 78] },
} satisfies Record<string, Thing>;

type Id = keyof typeof THINGS;

const IN_SQUARE: Id[][] = [
  ["sunbaker", "umbrella"], [], [], [],
  ["umbrella"], ["flamingo"], ["shark", "surfer", "flamingo"], ["shark"],
  ["weed"], [], ["dog", "man"], ["man"],
  ["weed"], [], [], [],
];

const CUT = 2;
const SEA = "beach/ocean.mp4";
const SHORE = "beach/question.mp4";

export function relocate(picked: string[]): Scene {
  const found = [...new Set(picked.flatMap((square) => IN_SQUARE[Number(square) - 1]))];
  const things = found.map((id) => ({ id, ...(THINGS[id] as Thing) }));
  const empty = picked.filter((square) => !IN_SQUARE[Number(square) - 1].length);
  const boxes = [...things.map(({ box }) => box), ...empty.map(squareBox)];
  const clear = !picked.length;

  const result = clear ? "No sharks found, so the beach is open."
    : !things.length ? "Moved some water 1\u00a0km out to sea."
    : things.length > 3 ? "Moved most of the beach out to sea."
    : `Moved ${list(things.map(({ moved }) => moved))} out to sea.`;

  // Whatever is out there sits in the middle of the picture, and fewer things are seen from closer.
  const middle = [0, 1].map((axis) => {
    const places = things.map(({ at }) => at[axis]);
    return places.length ? (Math.min(...places) + Math.max(...places)) / 2 : SIZE / 2;
  });
  // With that many things out there, the notification covers the fewest at the top.
  const low = things.length < 4;
  const centre = SIZE * (low ? 0.38 : 0.5);
  const near = things.length === 1 ? 1.25 : things.length < 4 ? 1.1 : 0.96;

  return {
    pictures: clear ? ["beach/question.webp"] : ["beach/question.webp", ...things.map(({ id }) => `beach/${id}.webp`)],
    clip: clear
      ? { file: SHORE, at: 0.2, seconds: 3.8, last: "beach/question.webp" }
      : { file: SEA, at: CUT, seconds: 4.4, last: "beach/ocean.webp" },
    seconds: clear ? 4.4 : CUT + 4.4,
    still: clear ? undefined : CUT + 2.5,
    notice: clear
      ? { low: true, at: 2.6, app: "Beach patrol", title: "The beach is open", text: "No sharks today. Enjoy your swim." }
      : { low, at: CUT + 2.6, app: "Beach patrol", title: "The beach is open", text: "All sharks moved 1\u00a0km out to sea." },
    result,
    label: clear
      ? "Footage from a drone above a beach. A long dark shape glides past a surfer, labelled seaweed."
      : `Footage from a drone above a beach, then from above the open ocean with no land in sight. ${result}`,

    draw(context, show, seconds) {
      if (clear || seconds < CUT) {
        context.drawImage(show(clear ? SHORE : "beach/question.webp"), 0, 0, SIZE, SIZE);
        boxes.forEach((box, i) => {
          if (seconds > 0.25 + i * Math.min(0.18, 0.9 / boxes.length)) detect(context, box, `shark 0.${97 - i * 3}`);
        });
        if (clear && seconds > 0.9) {
          // The shark swims a little to the left and back again.
          const [left, top, right, bottom] = THINGS.shark.box;
          const swum = 4.5 * (1 - Math.cos(((seconds - 0.2) / 4.08) * 2 * Math.PI));
          detect(context, [left - swum, top, right - swum, bottom], "seaweed 0.91");
        }
        stamp(context, "H 24 m   D 180 m", 16, 14);
        if (seconds > 1.2) stamp(context, clear ? "All clear" : "Shark alarm", -16, 14);
        return;
      }

      const since = seconds - CUT;
      // The drone backs away slowly, so it takes a moment to see there is nothing else out there.
      const scale = near * (1.28 - 0.28 * (1 - (1 - Math.min(1, since / 3.4)) ** 2));
      const sea = Math.max(1, scale / near);
      context.drawImage(show(SEA), (SIZE - SIZE * sea) / 2, (SIZE - SIZE * sea) / 2, SIZE * sea, SIZE * sea);
      things.forEach(({ id, at: [x, y, width] }, i) => {
        const picture = show(`beach/${id}.webp`) as HTMLImageElement;
        const deep = id === "shark";
        const wide = width * scale;
        const tall = wide * (picture.naturalHeight / picture.naturalWidth);
        const bob = deep ? 0 : Math.sin(since * 2.1 + i * 1.7);
        context.save();
        context.translate(
          SIZE / 2 + (x - middle[0]) * scale + (deep ? since * -9 : bob * 1.5),
          centre + (y - middle[1]) * scale + (deep ? 0 : Math.sin(since * 1.6 + i * 2.3) * 3),
        );
        context.rotate(bob * 0.02);
        context.drawImage(picture, -wide / 2, -tall / 2, wide, tall);
        context.restore();
      });
      if (low || since < 2.6) stamp(context, "H 31 m   D 1,000 m", 16, 14);
    },
  };
}
