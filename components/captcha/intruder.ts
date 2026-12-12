import { clock, detect, list, squareBox, stamp, type Box } from "./overlay";
import { SIZE, type Scene } from "./Screen";

/*
 * A home camera at night. Whatever was picked gets arrested and has its mugshot taken, while the
 * person who was standing behind the curtains comes out to say thanks.
 */

interface Suspect {
  /** The name on the mugshot, and in the result. */
  name: string;
  arrested: string;
  height: string;
  /** Where it is in the room. Without one, the whole square gets the box. */
  box?: Box;
}

const SUSPECTS = {
  plant: { name: "POT PLANT", arrested: "1 pot plant", height: "121 CM", box: [1, 17.5, 21.5, 59] },
  coat: { name: "COAT STAND", arrested: "1 coat stand", height: "184 CM", box: [45, 10, 61.5, 49] },
  curtain: { name: "CURTAINS", arrested: "2 curtains", height: "230 CM", box: [64, 1, 99, 57] },
  tv: { name: "TELEVISION", arrested: "1 television", height: "68 CM", box: [20, 28.5, 42.5, 45] },
  mug: { name: "MUG", arrested: "1 mug", height: "9 CM", box: [5, 64, 10.5, 69.5] },
  vacuum: { name: "ROBOT VACUUM", arrested: "1 vacuum", height: "35 CM", box: [26.5, 60, 38.5, 70] },
  shoes: { name: "SHOES", arrested: "1 pair of shoes", height: "11 CM", box: [78.5, 53, 93.5, 62] },
  sofa: { name: "SOFA", arrested: "1 sofa", height: "86 CM", box: [29.5, 53.5, 99, 99] },
  cat: { name: "CAT", arrested: "1 cat", height: "29 CM", box: [63, 73, 86.5, 95.5] },
  air: { name: "UNKNOWN", arrested: "thin air", height: "UNKNOWN" },
} satisfies Record<string, Suspect>;

type Id = keyof typeof SUSPECTS;

const IN_SQUARE: Id[] = [
  "plant", "air", "coat", "curtain",
  "plant", "tv", "coat", "curtain",
  "mug", "vacuum", "cat", "shoes",
  "mug", "sofa", "cat", "cat",
];

const CUT = 2;
const CLIP = 3.6;
const WAVE = "home/burglar.mp4";

export function arrest(picked: string[]): Scene {
  const found = new Map<Id, string>();
  for (const square of picked) {
    const id = IN_SQUARE[Number(square) - 1];
    if (!found.has(id)) found.set(id, square);
  }
  const suspects = [...found].map(([id, square]) => ({ id, box: squareBox(square), ...(SUSPECTS[id] as Suspect) }));
  // One suspect gets a good long look. A whole living room goes by quickly.
  const each = suspects.length ? Math.min(1.9, Math.max(0.42, 3.4 / suspects.length)) : 0;
  const released = CUT + each * suspects.length;
  const noticed = released + 1.7;
  const result = !suspects.length ? "Nobody was arrested."
    : suspects.length > 3 ? "Arrested most of the living room."
    : `Arrested ${list(suspects.map(({ arrested }) => arrested))}.`;

  return {
    pictures: ["home/question.webp", ...suspects.map(({ id }) => `home/${id}.webp`)],
    clip: { file: WAVE, at: released, seconds: CLIP, last: "home/burglar.webp" },
    seconds: released + CLIP + 0.3,
    still: suspects.length ? released - 0.01 : undefined,
    portrait: suspects.length ? `home/${suspects[0].id}.webp` : undefined,
    notice: suspects.length
      ? { low: true, at: noticed, app: "Home security", title: suspects.length > 1 ? "Intruders arrested" : "Intruder arrested", text: "Your home is safe. Go back to sleep." }
      : { low: true, at: noticed, app: "Home security", title: "No intruders found", text: "Your home is safe. Go back to sleep." },
    result,
    label: `Night footage from a camera in a living room. ${result} Then a burglar in a balaclava walks up to the camera with a cup of tea and gives it a thumbs up.`,

    draw(context, show, seconds) {
      if (seconds < CUT) {
        context.drawImage(show("home/question.webp"), 0, 0, SIZE, SIZE);
        suspects.forEach((suspect, i) => {
          if (seconds > 0.25 + i * Math.min(0.18, 0.9 / suspects.length)) detect(context, suspect.box, `intruder 0.${97 - i * 3}`);
        });
        stamp(context, "Living room", 16, 14);
        stamp(context, clock(3, 4, 11 + seconds), -16, -14);
        if (seconds > 1.2) stamp(context, suspects.length ? "Calling police" : "No intruders found", -16, 14);
      } else if (seconds < released) {
        const i = Math.min(suspects.length - 1, Math.floor((seconds - CUT) / each));
        const since = seconds - CUT - i * each;
        const { id, name, height } = suspects[i];
        context.drawImage(show(`home/${id}.webp`), 0, 0, SIZE, SIZE);
        const strip = 74;
        context.fillStyle = "#0c0c0c";
        context.fillRect(0, SIZE - strip, SIZE, strip);
        context.fillStyle = "#f2f2ee";
        context.textBaseline = "alphabetic";
        context.textAlign = "left";
        context.font = "bold 27px Arial, Helvetica, sans-serif";
        context.fillText(name, 22, SIZE - 39);
        context.font = "17px Arial, Helvetica, sans-serif";
        context.fillText(`HEIGHT ${height}`, 22, SIZE - 15);
        context.textAlign = "right";
        context.fillText("BURGLARY", SIZE - 22, SIZE - 42);
        context.fillText(clock(3, 31 + i).slice(0, -3), SIZE - 22, SIZE - 15);
        // The camera’s flash.
        if (since < 0.22) {
          context.fillStyle = `rgb(255 255 255 / ${0.7 * (1 - since / 0.22)})`;
          context.fillRect(0, 0, SIZE, SIZE);
        }
      } else {
        context.drawImage(show(WAVE), 0, 0, SIZE, SIZE);
        stamp(context, "Living room", 16, 14);
        if (seconds < noticed) stamp(context, clock(3, 52, 40 + seconds - released), -16, -14);
      }
    },
  };
}
