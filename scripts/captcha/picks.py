"""What a person decided after looking at every render."""

def keys(r, *numbers):
    return {f"{r}-{n:03d}" for n in numbers}

# Renders that missed the joke, were ambiguous, or looked grim rather than funny.
DROP = (
    keys("vacuum", 24, 32, 46, 48)
    | keys("meeting", 8, 15)
    | keys("buy", 1, 6, 8, 13, 19, 20, 26, 29, 33)
    | keys("sandwich", 32)
)

# Alt text for renders that came out differently from their prompt.
ALT = {
    "vacuum-014": "A spilled drink and a tipped-over glass on the floor",
    "vacuum-016": "A wedding dress with a long train on the floor",
    "vacuum-019": "A dog asleep on the floor",
    "vacuum-027": "A child drawing on the rug in chalk",
    "meeting-002": "A video call with nine tired faces",
    "meeting-004": "Children in front of a wall of sticky notes",
    "buy-005": "A bicycle with a bathtub on the front",
    "buy-010": "A life-size goose with a power cord",
    "buy-012": "A chair that may be made of bread",
    "buy-018": "A houseplant with sunglasses and a deck chair",
    "buy-022": "A ladder with carpeted steps",
    "buy-023": "A lunchbox with a siren",
    "buy-034": "A teapot with a spout on each side",
    "buy-036": "A treadmill desk on a boat",
    "sandwich-003": "A very small taco on a very large plate",
    "sandwich-006": "A very small slice of lasagne",
    "sandwich-007": "A muffin with an unidentified filling",
    "sandwich-010": "A sushi roll",
    "sandwich-014": "A slice of pizza",
    "sandwich-017": "A very small piece of toast",
    "sandwich-025": "Lettuce between the pages of a book",
    "sandwich-026": "Someone in bed between two blankets",
    "sandwich-027": "A slab of cheese on a laptop",
    "sandwich-030": "A birthday cake on a park bench",
    "sandwich-033": "Something wrapped in paper and tape",
    "sandwich-034": "Slices of bread with another slice of bread between them",
    "prod-002": "A toddler at a laptop with a small hammer",
    "prod-008": "A surgeon operating on a keyboard",
    "prod-013": "A wizard casting a spell on a computer",
    "prod-016": "A lady in a ballgown at a desk",
    "prod-022": "A woman stirring her tea, unconvinced",
}

# Which squares have the cat in them, and which have so little of it that either answer is fine.
# Squares are numbered 1 to 16, left to right, top to bottom.
SCENES = {
    "cat-001": ([6, 7], [8, 10, 11]),
    "cat-002": ([6, 7, 10, 11], [5, 9]),
    "cat-003": ([6, 7, 10, 11], []),
    "cat-004": ([6, 7, 11], [10]),
    "cat-005": ([2, 3, 6, 7, 10, 11], []),
    "cat-006": ([2, 3, 6, 7, 10, 11], []),
    "cat-007": ([7], [6]),
    "cat-008": ([6], [5]),
    "cat-009": ([5, 6, 7], []),
    "cat-010": ([6, 7], [2, 3]),
    "cat-011": ([2, 3, 6, 7], [8, 10, 11]),
    "cat-012": ([6, 7, 10, 11], [2, 3]),
    "cat-013": ([6, 7, 10, 11], [5, 9]),
    "cat-014": ([6, 10], [7, 11]),
    "cat-015": ([5, 6, 7, 8], [2, 3, 9, 10]),
    "cat-016": ([2, 3, 5, 6, 7, 8], [1, 4]),
}

# What is in each square a drone has to go around, then where it starts and where it lands.
# Only squares that are mostly covered count. build.py checks that every scene can be flown.
AIRSPACES = {
    "drone-001": ({"a trampoline": [2, 7, 17], "a swimming pool": [4, 9], "an umbrella": [8], "a tree": [11, 12, 19]}, 5, 21),
    "drone-002": ({"a tree": [5, 10, 17, 21, 22], "a trampoline": [6, 7, 11, 12], "a lunch table": [15], "a swimming pool": [19, 24]}, 4, 23),
    "drone-004": ({"a tree": [2, 3], "a house": [5], "a shed": [6], "the washing": [8], "a swimming pool": [15, 20]}, 21, 10),
    "drone-005": ({"a beach umbrella": [6, 7, 8, 11, 16, 17, 18, 20, 22, 23, 25], "a volleyball net": [13], "the lifeguard": [15]}, 24, 1),
    "drone-006": ({"a beach umbrella": [6, 7, 10, 11, 12, 15, 16, 17, 19, 20, 21], "a volleyball net": [8], "the lifeguard": [9], "a sandcastle": [14]}, 25, 13),
    "drone-009": ({"the marquee": [1, 2, 4, 5], "the cake": [3], "a wedding guest": [6, 7, 9, 10, 11, 12, 14, 15, 16, 17, 19, 20, 21, 22, 24, 25]}, 23, 8),
    "drone-011": ({"a cow": [2, 7, 12, 16, 17, 21, 22], "a stack of hay": [6], "a tractor": [11], "a tree": [4, 9, 10], "a pond": [20, 24, 25]}, 15, 23),
    "drone-012": ({"a cow": [1, 7, 8, 11, 12, 16, 19, 21, 22], "a pond": [6], "a tractor": [17], "a tree": [4, 9]}, 5, 23),
    "drone-017": ({"a climbing frame": [2, 7], "a tree": [17, 22, 19, 24], "a sandpit": [20, 25]}, 21, 5),
    "drone-019": ({"a parked car": [1, 6, 11, 16, 21], "a row of trolleys": [2, 12, 13, 17, 18], "a tree": [7, 22], "a truck": [3, 25]}, 23, 8),
    "drone-020": ({"a parked car": [1, 2, 3, 4, 5, 21, 22, 23, 24, 25], "a row of trolleys": [6, 7, 9, 10], "a truck": [8], "a tree": [12, 14]}, 11, 15),
    "drone-027": ({"the chalet": [2, 3, 8], "a tree": [1, 5, 6, 10, 11, 16, 21, 22, 23, 24], "the chairlift": [4, 9, 15, 20, 25], "a snowman": [14]}, 7, 19),
    "drone-029": ({"a bunker": [2, 4, 14, 17, 22], "a tree": [1, 5, 10, 11, 15, 16, 20, 21, 25], "a pond": [6], "a golf cart": [7]}, 3, 24),
    "drone-030": ({"a lake": [4], "a bunker": [7, 20], "a tree": [1, 5, 6, 10, 11, 15, 16, 21, 25]}, 3, 22),
    "drone-034": ({"a dinosaur": [8, 9, 11, 13], "a jeep": [15], "a palm tree": [20, 21]}, 25, 2),
}

ARMY = "army-009"
