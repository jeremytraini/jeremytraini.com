/*
 * What happens after each answer. A story is a few shots from the device's own cameras, followed
 * by one line about how it went. The footage depends on what was picked.
 */

export interface Shot {
  /** A picture or clip in public/images/captcha. */
  file: string;
  /** Cut-outs laid over it, all at the same size. */
  layers?: string[];
  /** The name the camera writes in the corner. */
  camera: string;
  /** How long it stays up. Clips play once through unless this is set. */
  seconds?: number;
  /** Shows only the clip's last frame. */
  hold?: boolean;
  /** It got late. */
  dusk?: boolean;
  /** Minutes that have passed since the shot before. */
  later?: number;
  /** The second reading in the other corner. */
  reading?: (seconds: number) => string;
}

export interface Story {
  /** When it happened, so the clock matches the light. */
  at: string;
  shots: Shot[];
  result: string;
}

const list = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** One more thing appears in each shot, the way a motion-triggered camera would catch it. */
function arrivals(file: string, camera: string, layers: string[], minutes: number, hold = 1.4): Shot[] {
  const pace = Math.max(0.28, Math.min(0.62, 2.6 / layers.length));
  return [
    { file, camera, seconds: 0.6 },
    ...layers.map((_, i) => ({
      file,
      camera,
      layers: layers.slice(0, i + 1),
      later: minutes,
      seconds: i === layers.length - 1 ? hold : pace,
    })),
  ];
}

/* The cat flap */

const GUESTS: Record<string, string> = {
  man: "a man in pyjamas", fox: "a fox", possum: "a possum", ducks: "six ducks", ibis: "an ibis",
  grey: "someone else’s cat", dog: "a dog", chook: "a hen", lizard: "a goanna",
};

function who(picked: string[]): Story {
  const cat = picked.some((id) => id.startsWith("cat_"));
  const guests = Object.keys(GUESTS).filter((id) => picked.includes(id));
  if (!picked.length) {
    return {
      at: "06:41",
      shots: [
        { file: "who/cat_sit.webp", camera: "BACK DOOR", seconds: 1 },
        { file: "who/cat_sit.webp", camera: "BACK DOOR", later: 64, seconds: 0.8 },
        { file: "who/cat_face.webp", camera: "BACK DOOR", later: 131, seconds: 1.4 },
      ],
      result: "Nobody got in, and the cat would like to speak to someone about it.",
    };
  }
  if (!guests.length) {
    return {
      at: "06:41",
      shots: [
        ...arrivals("who/kitchen.webp", "KITCHEN", ["who/in-cat.webp"], 1, 1),
        { file: "who/kitchen.webp", layers: ["who/in-cat2.webp"], camera: "KITCHEN", later: 1, seconds: 1.6 },
      ],
      result: "The cat is inside, and would now like to go out.",
    };
  }
  const names = guests.map((id) => GUESTS[id]);
  return {
    at: "06:41",
    shots: arrivals("who/kitchen.webp", "KITCHEN", [...(cat ? ["who/in-cat.webp"] : []), ...guests.map((id) => `who/in-${id}.webp`)], 2),
    result: cat
      ? names.length > 3 ? `The cat is inside with ${names.length} new friends.` : `The cat is inside, with ${list(names)}.`
      : `${capital(names.length > 3 ? `${names.length} visitors` : list(names))} got in, but not the cat.`,
  };
}

const GOODS: Record<string, string> = {
  chicken: "a roast chicken", bread: "a baguette", gnome: "a garden gnome", sock: "a sock", remote: "the remote",
  thong: "one thong", fish: "a whole fish", snags: "nine sausages", mouse: "a toy mouse", note: "fifty dollars",
  phone: "somebody’s calculator", glove: "a glove",
};

function carry(picked: string[], shown: string[]): Story {
  const loot = Object.keys(GOODS).filter((id) => shown.includes(id) && !picked.includes(id));
  if (!loot.length) {
    return {
      at: "02:13",
      shots: [
        { file: "carry/bread.webp", camera: "BACK DOOR", seconds: 1 },
        { file: "carry/bread.webp", camera: "BACK DOOR", later: 47, seconds: 1 },
        { file: "carry/bread.webp", camera: "BACK DOOR", later: 173, seconds: 1.4 },
      ],
      result: "The cat is staying outside with the baguette.",
    };
  }
  const names = loot.map((id) => GOODS[id]);
  return {
    at: "02:13",
    shots: arrivals("carry/kitchen.webp", "KITCHEN", [...loot.map((id) => `carry/in-${id}.webp`), "carry/in-cat.webp"], 9),
    result: names.length === shown.length
      ? "The cat brought in everything it owns."
      : `The cat brought in ${names.length > 3 ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} other things` : list(names)}.`,
  };
}

function fed(picked: string[]): Story {
  const meals = picked.length;
  if (!meals) {
    return {
      at: "07:02",
      shots: [
        { file: "fed/stare.webp", camera: "FEEDER", reading: () => "MEALS 0", seconds: 1 },
        { file: "fed/side.webp", camera: "FEEDER", reading: () => "MEALS 0", later: 11, seconds: 0.9 },
        { file: "fed/flop.webp", camera: "FEEDER", reading: () => "MEALS 0", later: 12, seconds: 1.5 },
      ],
      result: "The cat has fainted, 23 minutes after breakfast.",
    };
  }
  const size = meals < 3 ? 1 : meals < 5 ? 2 : meals < 8 ? 3 : 4;
  const shots: Shot[] = Array.from({ length: size }, (_, i) => ({
    file: `fed/size-${i + 1}.webp`,
    camera: "FEEDER",
    reading: () => `MEALS ${i === size - 1 ? meals : Math.max(1, Math.round((meals * (i + 1)) / size))}`,
    later: i ? 55 : 0,
    seconds: i === size - 1 ? 1.6 : 0.75,
  }));
  return {
    at: "07:02",
    shots: [{ file: "fed/stare.webp", camera: "FEEDER", reading: () => "MEALS 0", seconds: 0.7 }, ...shots],
    result: meals === 1 ? "One meal was served, and it was not enough." : meals < 5 ? `That was ${meals} breakfasts.` : `That was ${meals} breakfasts, and it can’t get back out of the cat flap.`,
  };
}

/* The robot vacuum. It only ever sees through its own cameras. */

const BUMPS = ["paint", "lego", "mug", "cable", "plant", "yarn", "sock"] as const;
const BUMP_AT: Record<(typeof BUMPS)[number], string> = {
  paint: "rearright", lego: "front", mug: "frontleft", cable: "right", plant: "frontright", yarn: "rearleft", sock: "left",
};

function avoid(picked: string[]): Story {
  const hit = BUMPS.filter((id) => !picked.includes(BUMP_AT[id]));
  const cat = !picked.includes("top");
  const battery = (from: number) => () => `BAT ${from}%`;
  if (!hit.length && !cat) {
    return {
      at: "10:20",
      shots: picked.includes("rear")
        ? [
            { file: "avoid/front.webp", camera: "FRONT", reading: battery(83), seconds: 1 },
            { file: "avoid/rear.webp", camera: "REAR", reading: battery(41), later: 52, seconds: 1 },
            { file: "avoid/rear.webp", camera: "REAR", reading: battery(0), later: 55, seconds: 1.4 },
          ]
        : [{ file: "avoid/rear.webp", camera: "REAR", reading: battery(99), seconds: 2 }],
      result: picked.includes("rear") ? "It avoided everything, including its own charger." : "It avoided everything and went back to bed.",
    };
  }
  const shots: Shot[] = hit.slice(0, cat ? 2 : 3).map((id, i) => ({ file: `avoid/${id}.mp4`, seconds: 1.5, camera: "FRONT", reading: battery(83 - i * 9), later: i ? 6 : 0 }));
  if (cat) shots.push({ file: "avoid/cat.mp4", seconds: 1.8, camera: "TOP", reading: battery(61), later: 4 }, { file: "avoid/paws.mp4", seconds: 1.7, camera: "FRONT", reading: battery(60), later: 1 });
  // Paint is the one thing that leaves a trail.
  if (hit.includes("paint")) shots.push({ file: "avoid/trail.webp", camera: "REAR", reading: battery(52), later: 13, seconds: 1.6 });

  const results: Record<string, string> = {
    paint: cat ? "The floor is clean, dry and mostly blue, and the cat is driving." : "The floor is now clean, dry and mostly blue.",
    lego: "It picked up 46 bricks, and it rattles now.",
    mug: "The coffee has been mopped into every room.",
    cable: "It’s taking the TV for a walk.",
    plant: "There was a plant, and now there’s a garden.",
    yarn: "The living room is now one big web.",
    sock: "It has eaten one sock, so now there’s another odd one.",
  };
  return { at: "10:20", shots, result: hit.length ? results[hit[0]] : "The cat is driving now." };
}

const PLACES: Record<string, string> = {
  street: "It’s three doors down now, and it has made a friend.",
  stairs: "It did all fourteen stairs in about two seconds.",
  bath: "It turns out it isn’t that kind of vacuum.",
  flour: "The flour is in every room now.",
  party: "It has met everyone, and it was not invited.",
  bed: "It found a slipper, a tennis ball and the cat.",
  fire: "The whole house is one even shade of grey.",
  litter: "The cat has asked it to knock next time.",
  kids: "It ate the castle, and there will be questions.",
  lift: "It’s on level nine now, doing the neighbours’ place.",
};

/** Places where the second shot comes later, and how many minutes later. */
const ARRIVED: Record<string, number> = { bath: 2, kids: 1, lift: 6, party: 1, street: 14 };

function next(picked: string[]): Story {
  const id = picked[0];
  const shots: Shot[] = [{ file: `next/${id}.mp4`, camera: "FRONT", reading: () => "BAT 83%" }];
  if (id in ARRIVED) shots.push({ file: `next/${id}-2.mp4`, camera: "FRONT", reading: () => `BAT ${83 - ARRIVED[id]}%`, later: ARRIVED[id] });
  return { at: "10:20", shots, result: PLACES[id] };
}

const FINDS: Record<string, string> = {
  ring: "an engagement ring", hamster: "a hamster", money: "fifty dollars", airpod: "half a pair of earbuds", key: "the car key",
  tooth: "a tooth", spider: "a huntsman", lego: "a toy brick", popcorn: "some popcorn", chip: "a chip", crumbs: "breakfast", fluff: "some fluff",
};
const TREASURE = ["ring", "hamster", "money", "airpod", "key", "tooth", "spider", "lego"];

function suck(picked: string[]): Story {
  const found = Object.keys(FINDS).filter((id) => picked.includes(id));
  if (!found.length) {
    return {
      at: "10:20",
      shots: [{ file: "suck/bin.webp", camera: "DUST BIN", seconds: 1 }, { file: "suck/bin.webp", camera: "DUST BIN", later: 58, seconds: 1.4 }],
      result: "It drove around for an hour and picked up nothing.",
    };
  }
  const treasure = found.filter((id) => TREASURE.includes(id));
  const names = (treasure.length ? treasure : found).map((id) => FINDS[id]);
  return {
    at: "10:20",
    shots: arrivals("suck/bin.webp", "DUST BIN", [...found].reverse().map((id) => `suck/in-${id}.webp`), 3),
    result: !treasure.length
      ? "The floor is spotless, and nobody has lost anything."
      : names.length > 3 ? `It found ${names.slice(0, 2).join(", ")} and ${names.length - 2} other things.` : `It vacuumed up ${list(names)}.`,
  };
}

/* The car */

const FALSE_LIGHTS: Record<string, string> = {
  moon: "It’s waiting for the moon to turn green.",
  truck: "It keeps stopping for the same truck.",
  balloons: "It’s waiting for the balloons to change.",
  kid: "It has stopped for a traffic light with a bucket of lollies.",
  bin: "It has stopped for the recycling.",
  undies: "It’s waiting for someone’s undies to turn green.",
  poster: "It has stopped for a photo.",
  tree: "It has stopped for Christmas.",
  cones: "It’s waiting for the man to turn green.",
};

function lights(picked: string[]): Story {
  const wrong = Object.keys(FALSE_LIGHTS).filter((id) => picked.includes(id));
  const parked = (seconds: number) => `${Math.round(46 * Math.max(0, 1 - seconds / 1.2) ** 1.2)} KM/H`;
  const still = () => "0 KM/H";
  if (wrong.length) {
    const id = wrong[0];
    const night = id === "moon" || id === "tree";
    return {
      at: night ? "21:12" : "14:07",
      shots: [
        ...wrong.slice(1, 3).map((other) => ({ file: `lights/${other}.mp4`, camera: "FRONT", reading: parked, seconds: 1.1, later: 4 })),
        { file: `lights/${id}.mp4`, camera: "FRONT", reading: parked, seconds: 1.7, later: 6 },
        { file: `lights/${id}.mp4`, hold: true, camera: "FRONT", reading: still, seconds: 0.8, later: 38 },
        { file: `lights/${id}.mp4`, hold: true, dusk: !night, camera: "FRONT", reading: still, seconds: 1.4, later: 214 },
      ],
      result: FALSE_LIGHTS[id],
    };
  }
  if (!picked.length) {
    return {
      at: "14:07",
      shots: [
        { file: "lights/through.mp4", camera: "FRONT", reading: () => "71 KM/H" },
        { file: "lights/fine.webp", camera: "RED LIGHT CAMERA 14", reading: () => "71 KM/H", seconds: 1.6 },
      ],
      result: "It got here very quickly, and the photos are in the mail.",
    };
  }
  return {
    at: "14:07",
    shots: [
      { file: "lights/real.mp4", camera: "FRONT", reading: parked, seconds: 1.4 },
      { file: "lights/green.webp", camera: "FRONT", reading: still, seconds: 1, later: 1 },
      { file: "lights/green.webp", dusk: true, camera: "FRONT", reading: still, seconds: 1.5, later: 212 },
    ],
    result: "It stops perfectly, and nobody has taught it to go again.",
  };
}

const NOT_PEOPLE: Record<string, string> = {
  tube: "the tube man", scarecrow: "a scarecrow", kangaroo: "a kangaroo", mannequin: "a mannequin", cutout: "a cardboard man",
  snow: "a dog in a raincoat", gnome: "a garden gnome", statue: "a statue",
};

function people(picked: string[], shown: string[]): Story {
  const wrong = Object.keys(NOT_PEOPLE).filter((id) => picked.includes(id));
  const still = () => "0 KM/H";
  if (wrong.length) {
    const id = wrong[0];
    return {
      at: "14:07",
      shots: [
        ...wrong.slice(1, 3).map((other) => ({ file: `people/${other}.mp4`, camera: "FRONT", reading: still, seconds: 1, later: 3 })),
        { file: `people/${id}.mp4`, camera: "FRONT", reading: still, seconds: 1.5, later: 2 },
        { file: `people/${id}.mp4`, camera: "FRONT", reading: still, seconds: 0.8, later: 49 },
        { file: `people/${id}.mp4`, dusk: true, camera: "FRONT", reading: still, seconds: 1.4, later: 212 },
      ],
      result: `It’s still waiting for ${NOT_PEOPLE[id]} to cross.`,
    };
  }
  if (!picked.includes("trex")) {
    return {
      at: "14:07",
      shots: [{ file: picked.length ? "people/trex-cross.mp4" : "people/trex.mp4", camera: "FRONT", reading: still }],
      result: picked.length ? "The T-rex was a person, and has asked for the manager." : "It stopped anyway, and the T-rex said thank you.",
    };
  }
  const coat = shown.includes("coat") && !picked.includes("coat");
  return {
    at: "14:07",
    shots: [{ file: "people/trex.mp4", camera: "FRONT", reading: still }],
    result: coat ? "Everyone got across, and the tall one was two people." : "Everyone got across, and so did the T-rex.",
  };
}

const SPOTS: Record<string, string> = {
  ramp: "It’s parked, and it’s drifting.",
  carrier: "It’s parked, and on its way to Brisbane.",
  space: "It’s parked, and nobody can open a door.",
  trolley: "It’s parked with the other trolleys.",
  cricket: "It’s parked at silly mid-off.",
  wash: "It’s parked, and very clean.",
  wedding: "It’s parked in the back of every photo.",
  beach: "It’s parked until the next low tide.",
  garage: "It’s parked, and that is Keith.",
  ferry: "It’s parked, and it’s going to Tasmania.",
  pool: "It’s parked at the deep end.",
  sheep: "It’s parked, and it has been accepted by the flock.",
};

/** Spots where the second shot comes later, and how many minutes later. */
const LATER: Record<string, number> = { beach: 214, garage: 1, pool: 1, ferry: 187, wash: 2, wedding: 1, trolley: 3, cricket: 2 };

function park(picked: string[]): Story {
  const id = picked[0];
  const shots: Shot[] = [{ file: `park/${id}.mp4`, camera: "FRONT", reading: (s) => `${Math.max(0, Math.round(9 * (1 - s / (id in LATER ? 1.2 : 2))))} KM/H` }];
  if (id in LATER) shots.push({ file: `park/${id}-2.mp4`, camera: "FRONT", reading: () => "0 KM/H", later: LATER[id] });
  return { at: "14:07", shots, result: SPOTS[id] };
}

const STORIES: Record<string, (picked: string[], shown: string[]) => Story> = { who, carry, fed, avoid, next, suck, lights, people, park };

export const tell = (round: string, picked: string[], shown: string[]) => STORIES[round](picked, shown);
