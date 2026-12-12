"""Every picture in the captcha: (key, round, match, alt text, image prompt).

match is True or False where there is a right answer, and None where it is a matter of opinion.
"""
import random

rng = random.Random(11)
PHOTO = ["Candid phone photo.", "Cheap AI-generated stock photo, oversaturated.", "35mm film photo, grainy.", "Bright studio product photo.", "Harsh flash snapshot, 2005 digital camera.", "Moody cinematic photo.", "Golden hour photo, god rays.", "Security camera still."]
ART = ["Claymation still.", "Glossy 3D cartoon render.", "Children's book watercolour illustration.", "Oil painting.", "Low-poly 1990s video game screenshot."]
FLOOR = ["on a living room rug", "on a wooden floor", "on a kitchen tile floor", "on a hallway carpet", "on a polished concrete floor"]
T, _n = [], {}

def add(r, match, alt, prompt):
    _n[r] = _n.get(r, 0) + 1
    T.append((f"{r}-{_n[r]:03d}", r, match, alt, prompt))

def style(art=.2):
    return rng.choice(ART if rng.random() < art else PHOTO)

# --- Robot vacuum: what should it avoid? -------------------------------------------------------
for a in ["a ginger cat asleep", "a black cat staring", "a grey kitten sitting in a slipper", "three hamsters in a row", "a tortoise", "a hedgehog", "a line of ducklings walking", "a house of cards", "a long domino run", "scattered toy building bricks", "a half-finished jigsaw puzzle", "a tangle of charging cables", "a spilled tin of blue paint", "a puddle of spilled milk and a broken glass", "a wedding cake", "the long train of a wedding dress", "a goldfish bowl", "a stack of important paper documents", "a sleeping dog's tail", "an elaborate sandcastle", "a pair of wired earphones", "a toy train set on tracks", "a lit birthday cake", "a melting ice cream", "a burrito", "an open laptop charging", "a chalk drawing made by a child", "a tower of champagne glasses", "a snake", "a very old vase"]:
    add("vacuum", True, f"{a[0].upper()+a[1:]} on the floor", f"{a[0].upper()+a[1:]} {rng.choice(FLOOR)}, seen from floor level, centred. {style(.1)}")
for a in ["biscuit crumbs", "a large dust bunny", "spilled popcorn", "colourful paper confetti", "spilled dry rice", "dry autumn leaves", "gold glitter", "spilled breakfast cereal", "beach sand", "a drift of dog hair", "pencil shavings", "broken corn chips", "coffee grounds", "spilled flour", "cracker crumbs under a high chair", "pine needles under a Christmas tree", "spilled lentils", "a few cobwebs and dust in a corner", "shredded paper", "potting soil", "sprinkles", "toast crumbs", "sawdust"]:
    add("vacuum", False, f"{a[0].upper()+a[1:]} on the floor", f"{a[0].upper()+a[1:]} scattered {rng.choice(FLOOR)}, seen from floor level, nothing else on the floor. {style(.1)}")

# --- Calendar agent: could it have been an email? ----------------------------------------------
for a, p in [
    ("Colleagues watching a pie chart", "Bored office workers in a meeting room watching a man present a pie chart"), ("A video call with twelve tired faces", "A laptop screen showing a video call grid of twelve tired people"), ("A stand-up that has been going too long", "Office workers standing in a circle, exhausted, one sitting on the floor"),
    ("People around a wall of sticky notes", "A team staring at a wall completely covered in sticky notes"), ("A boardroom where everyone is on their phone", "A long boardroom table where every person is looking at their phone"), ("Two people in a meeting room for twenty", "Two people sitting at opposite ends of a huge empty boardroom table"),
    ("A man pointing at an arrow", "A businessman pointing proudly at a giant upward arrow on a whiteboard"), ("A trust fall in an office", "Office workers doing a trust fall exercise, one mid-fall, nobody catching"), ("A meeting about a stapler", "Serious executives in a boardroom gathered around a single stapler on the table"),
    ("Someone alone on a video call, waving", "A person alone at home waving at a laptop on a video call"), ("A conference call phone on a table", "Six people leaning toward a conference speakerphone on a table"), ("A meeting on beanbags", "Adults in suits uncomfortably sitting on colourful beanbags in a circle"),
    ("Knights at a round table", "Medieval knights in armour sitting at a round table with parchment"), ("Penguins in a huddle", "Emperor penguins standing in a tight circle as if in a meeting"), ("Ancient Romans in the senate", "Roman senators arguing in the senate"),
    ("A wedding", "A couple exchanging vows at an outdoor wedding"), ("Surgeons in an operating theatre", "Surgeons operating under bright lights"), ("Firefighters in front of a fire", "A fire chief briefing firefighters in front of a burning shed"),
    ("A seance", "People holding hands around a candlelit table at a seance, a ghost behind them"), ("Thieves around a blueprint", "A gang of thieves in striped shirts around a blueprint of a bank vault"), ("A chess final", "Two grandmasters in an intense chess final"),
    ("Astronauts planting a flag", "Two astronauts on the moon planting a blank flag"), ("An orchestra", "A symphony orchestra mid-performance"), ("A football team in a huddle", "A rugby team in a tight huddle at night in the rain"),
    ("A campfire story", "Friends telling scary stories around a campfire"), ("Meerkats standing to attention", "A row of meerkats standing upright listening to one meerkat"), ("A family dinner argument", "A large family arguing over dinner with a roast chicken"),
    ("A treaty being signed", "Two leaders signing a treaty surrounded by photographers"), ("A dog at the head of a boardroom", "A golden retriever sitting at the head of a boardroom table, executives taking notes"), ("Cavemen around the first wheel", "Cavemen gathered around a newly carved stone wheel"),
    ("A haircut", "A barber giving a man a haircut, mid conversation"), ("Pigeons on a ledge", "A line of pigeons on a window ledge facing one pigeon")]:
    add("meeting", None, a, f"{p}. {style()}")

# --- Shopping agent: would you buy it? ----------------------------------------------------------
for a in ["An umbrella for a dog", "A toaster with a steering wheel", "Shoes with tiny umbrellas on the toes", "A kettle with four legs", "A bicycle with a bathtub instead of a seat", "An alarm clock that pours coffee", "A hat with a built-in fan and solar panel", "A desk that folds into a bed", "A backpack with a window for a cat", "A lamp shaped like a goose", "A keyboard with only three giant keys", "A chair made entirely of bread", "A fork with a motor", "Slippers with headlights", "A pillow with arms that hug you", "A rice cooker shaped like a spaceship", "A suitcase you can ride like a scooter", "A houseplant with its own sunglasses and tiny deck chair", "A shower with a microphone stand", "A toothbrush with twelve heads", "A wristwatch the size of a dinner plate", "A ladder with upholstered steps", "A lunchbox with a combination lock and a siren", "A mug with two handles for two people", "An inflatable office cubicle for the beach", "A coat with forty pockets", "A fridge with a cat door", "A barbecue attached to a bicycle", "A remote control with one button", "A bath mat that looks like a lake with a tiny jetty", "A phone case shaped like a brick", "A pram with monster truck wheels", "A hammock for hamsters", "A teapot with six spouts", "Noise-cancelling headphones for a horse", "A standing desk on a treadmill on a boat"]:
    add("buy", None, a, f"{a}, a real product, single object centred. {rng.choice(['Studio product photo on a plain coloured background.','Online marketplace listing photo, white background.','Lifestyle advertising photo.','Late-night TV shopping channel still.','Crowdfunding campaign photo.','Candid phone photo.'])}")

# --- Lunch agent: is it a sandwich? -------------------------------------------------------------
for a in ["A club sandwich", "A hot dog", "A taco", "A cheeseburger", "A burrito cut in half", "A slice of lasagne", "An ice cream sandwich", "A chocolate biscuit with a cream filling", "A toasted cheese sandwich", "A piece of sushi", "A calzone", "A sausage roll", "A bagel with salmon", "A slice of pizza folded in half", "A meat pie", "A plate of dumplings", "A piece of fairy bread", "A stack of pancakes", "An open-faced prawn sandwich on rye", "A croissant with ham", "A spring roll", "A bread bowl full of soup", "A sausage in a slice of white bread with onions", "A quesadilla", "A book with lettuce between the pages", "A person asleep between two mattresses", "A laptop closed on a slice of cheese", "A cat wedged between two sofa cushions", "A panino", "A layered birthday cake", "A banh mi", "A pop-up toaster pastry", "A wrap held together with tape", "Two slices of bread with another slice of bread between them"]:
    add("sandwich", None, a, f"{a}, centred. {rng.choice(['Fast food menu photo.','Fine dining photo, tiny portion on a huge plate.','Harsh flash snapshot.','Glossy advertising photo, steam.','Candid phone photo on a park bench.','Oil painting, still life.','Claymation still.','1970s cookbook photo.'])}")

# --- Deploy agent: who do you trust with production? --------------------------------------------
for a, p in [
    ("An owl in glasses at a computer", "An owl wearing reading glasses in front of a computer"), ("A toddler at a laptop", "A toddler in a nappy hammering a laptop keyboard with both fists"), ("An octopus using four keyboards", "An octopus typing on four keyboards at once"),
    ("A monk at a terminal", "A serene monk in orange robes at a computer terminal in a candlelit stone room"), ("A golden retriever at a laptop", "A golden retriever in a tie with its paws on a laptop"), ("A grandmother with six monitors", "A grandmother knitting in front of six monitors full of code"),
    ("A raccoon in a server room", "A raccoon holding a network cable in a dark server room"), ("A surgeon holding a mouse", "A surgeon in full scrubs carefully holding a computer mouse with forceps"), ("A pirate at a standing desk", "A pirate with a hook hand at a standing desk"),
    ("A man with a laptop on fire", "A man smiling at the camera while his laptop burns"), ("An astronaut coding in space", "An astronaut typing on a laptop floating outside a space station"), ("A goat standing on a keyboard", "A goat standing on an office desk on top of a keyboard"),
    ("A wizard in front of a mainframe", "An old wizard casting a spell on a 1970s mainframe computer"), ("A goldfish in a bowl beside a big red button", "A goldfish bowl next to a large red button on a desk"), ("Someone coding in a hammock", "A relaxed woman in a hammock with a laptop and a coconut"),
    ("A Victorian lady at a computer", "A Victorian lady in a huge dress at a desktop computer"), ("A robot reading a manual", "A worried humanoid robot reading a thick paper instruction manual"), ("Three raccoons in a trench coat", "Three raccoons stacked in one trench coat at an office desk"),
    ("A bomb disposal expert and a laptop", "A bomb disposal expert in heavy armour kneeling in front of an open laptop"), ("A chef stirring cables", "A chef stirring a huge pot full of network cables"), ("A horse on a video call", "A horse wearing a headset in front of a webcam"),
    ("A woman calmly drinking tea in a server room", "A calm woman drinking tea in a tidy server room"), ("A hen sitting on a server", "A hen nesting on top of a server as if it were an egg"), ("A caveman with a stone keyboard", "A caveman chiselling a keyboard out of stone")]:
    add("prod", None, a, f"{p}. {style(.25)}")

# --- The vacuum's camera: one photo, cut into sixteen squares -----------------------------------
for i, (where, cat) in enumerate([("a messy living room with a sofa, a rug and toys", "a ginger cat lying on the rug"), ("under a dining table with many chair legs", "a black cat sitting between the chair legs"), ("a hallway with shoes and an umbrella stand", "a tabby cat walking toward the camera"), ("a sunny bedroom floor with laundry everywhere", "a white cat half hidden in the laundry"), ("a kitchen floor with a dropped colander and a bowl", "a grey cat stretching"), ("a home office with cables and cardboard boxes", "a tortoiseshell cat sitting in a cardboard box"), ("a lounge room at night lit by a television", "a black cat with glowing eyes on the carpet"), ("a bathroom floor with a bath mat and towels", "a very fat orange cat lying across the doorway")]):
    for k in range(2):
        add("cat", True, f"A robot vacuum heading for a cat {where if where.startswith("under") else "in " + where}", f"Photo taken from the floor by the front camera of a robot vacuum cleaner, very low wide-angle view of {where}. {cat[0].upper()+cat[1:]}, clearly visible, off-centre, about a quarter of the picture. Slightly grainy home security camera look.")

# --- Delivery agent: photos from above, cut into 25 squares --------------------------------------
ABOVE = "Aerial photograph taken by a drone looking straight down, true top-down orthographic view, no horizon, sharp midday light."
for where, what in [
    ("a suburban Australian backyard", "A big green lawn with a round trampoline, a small blue swimming pool, two leafy trees, a wooden table with an umbrella and a dog lying on the grass, all well spaced with open lawn between them."),
    ("a row of back gardens", "Three suburban back gardens divided by thin fences, a washing line full of clothes, a vegetable patch, a garden shed, a kidney-shaped pool, open lawn between them."),
    ("a crowded beach", "Pale sand with colourful beach umbrellas, towels, a volleyball net, a lifeguard tower and a sandcastle, gentle waves along the top edge, clear sand paths between them."),
    ("a park on a Sunday", "Green park grass with several picnic blankets with people, a pond with ducks, a few round trees, a path, a kite, open grass between them."),
    ("an outdoor wedding", "An outdoor wedding on a lawn: rows of white chairs, a flower arch, a tall wedding cake on a table, a white marquee, guests in small groups, open lawn between them."),
    ("a farm paddock", "A farm paddock with scattered brown and white cows, a red tractor, round hay bales, a small dam of water, a big tree, open pasture between them."),
    ("a building site", "A construction site with a yellow tower crane, stacks of timber, a concrete mixer truck, a deep square hole, workers in orange vests, open dirt between them."),
    ("a marina", "A marina with white boats moored along wooden jetties, dark blue water, a rowing boat, a buoy, two swans, open water between them."),
    ("a school playground", "A school playground of grey asphalt with painted hopscotch, a climbing frame, a basketball court, two trees, a sandpit and children playing, open asphalt between them."),
    ("a car park", "A supermarket car park with a few parked cars, a row of shopping trolleys, a delivery truck, two small trees, painted arrows, many empty bays."),
    ("a campsite", "A campsite on grass with colourful tents, a campfire with smoke, a parked camper van, pine trees, a picnic table, open grass between them."),
    ("a rooftop in the city", "A large flat city rooftop with air conditioning units, a water tank, a small rooftop garden, sunbathers on towels, a helipad circle, washing lines, open concrete between them."),
    ("a music festival", "A music festival field with a large stage roof, dense crowd in one patch, food trucks, colourful tents, portable toilets in a row, open grass between them."),
    ("a ski slope", "A snowy ski slope with pine trees, skiers casting long shadows, a wooden chalet roof, a chairlift line, a snowman, open white snow between them."),
    ("a golf course", "A golf course with a bright putting green and flag, three sand bunkers, a small lake, two golf carts, round trees, open fairway between them."),
    ("a dinosaur park", "A grassy theme park enclosure with three life-size dinosaurs, a jeep, a broken fence, palm trees, a muddy waterhole, open grass between them."),
    ("a dinosaur enclosure", "A very wide flat grass field in a theme park with three small life-size dinosaurs standing far apart from each other, one parked jeep and two lone palm trees, mostly empty open grass, no fences."),
]:
    for _ in range(2):
        add("drone", None, f"{where[0].upper()}{where[1:]}, seen from above", f"{ABOVE} {what}")

# --- The ending ---------------------------------------------------------------------------------
T.append(("army-009", "army", None, "", "A corporate onboarding group photo of hundreds of robot vacuum cleaners in perfect rows on a grey office carpet to the horizon, each with a tiny blue lanyard and name badge, one ginger cat sitting calmly among them in the front row."))

if __name__ == "__main__":
    import collections
    print(len(T), collections.Counter(r for _, r, *_ in T))
