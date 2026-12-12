"""What a person decided after looking at every render."""

def keys(r, *numbers):
    return {f"{r}-{n:03d}" for n in numbers}

# Renders that missed the joke, were ambiguous, or looked grim rather than funny.
DROP = (
    keys("vacuum", 24, 32, 46, 48)
    | keys("meeting", 8, 15)
    | keys("buy", 1, 6, 8, 13, 19, 20, 26, 29, 33)
    | keys("sandwich", 32)
    | keys("landing", 17, 23)
    | keys("road", 7)
)

# Alt text for renders that came out differently from their prompt.
ALT = {
    "landing-007": "An empty concrete floor",
    "landing-012": "A bald man sunbathing",
    "road-004": "A very large sheet of paper blowing across the road",
    "road-008": "A tunnel",
    "road-009": "A floral sofa",
    "road-010": "A crossing supervisor with a stop sign",
    "road-026": "A strange painting on the road",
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

# Which squares have the cat in them, numbered 1 to 16, left to right, top to bottom.
SCENES = {
    "cat-001": [6, 7],
    "cat-002": [6, 7, 10, 11],
    "cat-003": [6, 7, 10, 11],
    "cat-004": [6, 7, 11],
    "cat-005": [2, 3, 6, 7, 10, 11],
    "cat-006": [2, 3, 6, 7, 10, 11],
    "cat-007": [7],
    "cat-008": [6],
    "cat-009": [5, 6, 7],
    "cat-010": [6, 7],
    "cat-011": [2, 3, 6, 7],
    "cat-012": [6, 7, 10, 11],
    "cat-013": [6, 7, 10, 11],
    "cat-014": [6, 10],
    "cat-015": [5, 6, 7, 8],
    "cat-016": [2, 3, 5, 6, 7, 8],
}

# The funniest render for each payoff.
ENDINGS = {
    "vacuum": "end-vacuum-c",
    "cat": "army-009",
    "landing": "end-landing-c",
    "road": "end-road-b",
    "meeting": "end-meeting-b",
    "buy": "end-buy-c",
    "sandwich": "end-sandwich-a",
    "prod": "end-prod-b",
}
