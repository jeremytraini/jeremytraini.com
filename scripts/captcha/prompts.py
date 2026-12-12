"""Every picture in the captcha: (key, round, match, alt text, image prompt, uses the photo of Jeremy?).

match is True or False where there is a right answer, and None where it is a matter of opinion.
"""
import random

rng = random.Random(11)
PHOTO = ["Candid phone photo.", "Cheap AI-generated stock photo, oversaturated.", "35mm film photo, grainy.", "Bright studio product photo.", "Harsh flash snapshot, 2005 digital camera.", "Moody cinematic photo.", "Golden hour photo, god rays.", "Security camera still."]
ART = ["Claymation still.", "Glossy 3D cartoon render.", "Children's book watercolour illustration.", "Oil painting.", "Low-poly 1990s video game screenshot."]
FLOOR = ["on a living room rug", "on a wooden floor", "on a kitchen tile floor", "on a hallway carpet", "on a polished concrete floor"]
ME = "The same young man as in the reference photo, with the same face, short dark hair and tan skin"
T, _n = [], {}

def add(r, match, alt, prompt, me=False):
    _n[r] = _n.get(r, 0) + 1
    T.append((f"{r}-{_n[r]:03d}", r, match, alt, prompt, me))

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
for a, p in [
    ("Jeremy typing on a watermelon", "sitting at an office desk, concentrating hard, typing with both hands on half a watermelon instead of a keyboard, in front of a computer monitor"), ("Jeremy and a goose at a computer", "in an office beside a white goose that is standing on the desk and pecking a computer keyboard, he gives a thumbs up"),
    ("Jeremy in a server room full of spaghetti", "in a server room where the racks are overflowing with cooked spaghetti, holding a fork, pleased"), ("Jeremy holding an unplugged cable", "in a dark server room holding up one unplugged cable, terrified expression, red warning lights")]:
    add("prod", None, a, f"{ME}, {p}. {style(0)}", True)

# --- Mood agent: who is calm and resting? -------------------------------------------------------
for a, p in [
    ("An elephant sitting down on the savanna", "An elephant sitting heavily on the savanna like a tired person"), ("A capybara in a hot spring", "A capybara in a hot spring with an orange on its head, eyes closed"), ("A sloth hanging from a branch", "A sloth hanging from a branch, smiling, asleep"),
    ("A walrus asleep on a beach towel", "A walrus asleep on a striped beach towel"), ("A grandfather asleep in a deck chair", "An elderly man asleep in a deck chair with a newspaper on his chest"), ("A pug in a dressing gown", "A pug in a tiny dressing gown lying on a sofa"),
    ("A bear lying in a field of flowers", "A brown bear lying on its back in a field of flowers"), ("A cow lying in the sun", "A cow lying down in a sunny green field chewing"), ("A cat melted over a radiator", "A cat draped over a radiator like liquid, asleep"),
    ("A dragon asleep on its gold", "A small dragon asleep curled on a pile of gold coins"), ("A hippo floating with its eyes closed", "A hippo floating in still water with its eyes closed"), ("A security guard asleep at a desk", "A security guard asleep at a desk in front of monitors")]:
    add("calm", True, a, f"{p}. {style(.3)}")
for a, p in [
    ("A bear leaping over a meadow", "A brown bear captured mid-leap high above a meadow of wildflowers"), ("A baby elephant leaping through the air", "A baby elephant joyfully leaping through the air above grass"), ("A horse galloping through a supermarket", "A horse galloping at full speed through a supermarket aisle"),
    ("A goose chasing a businessman", "A furious goose chasing a running businessman in a park"), ("A cat mid-sneeze", "A cat mid-sneeze, face completely distorted"), ("A squirrel with a chainsaw", "A squirrel holding a tiny chainsaw, wild eyes"),
    ("A man running for a bus", "A man sprinting after a departing bus, papers flying everywhere"), ("A chihuahua shaking with rage", "A tiny chihuahua barking furiously, motion blur"), ("A chef juggling flaming pans", "A panicked chef with three flaming pans"),
    ("A kangaroo boxing a punching bag", "A kangaroo boxing a punching bag in a gym"), ("A flock of seagulls fighting over a chip", "Seagulls fighting violently in mid-air over one hot chip"), ("A dolphin leaping out of a swimming pool", "A dolphin leaping out of a backyard swimming pool"),
    ("An opera singer at full volume", "An opera singer in a horned helmet singing at full volume"), ("A dog leaping for a frisbee", "A dog leaping for a frisbee on a beach, body twisted"), ("A two-headed elephant prancing", "A cute two-headed baby elephant prancing in mid-air over grass"),
    ("A toddler who has eaten a whole cake", "A toddler covered in chocolate cake, screaming with joy, running"), ("A bull in a china shop", "A bull charging through a china shop, plates flying"), ("A giraffe on roller skates", "A giraffe losing control on roller skates")]:
    add("calm", False, a, f"{p}. {style(.3)}")

# --- The vacuum's camera: one photo, cut into sixteen squares -----------------------------------
for i, (where, cat) in enumerate([("a messy living room with a sofa, a rug and toys", "a ginger cat lying on the rug"), ("under a dining table with many chair legs", "a black cat sitting between the chair legs"), ("a hallway with shoes and an umbrella stand", "a tabby cat walking toward the camera"), ("a sunny bedroom floor with laundry everywhere", "a white cat half hidden in the laundry"), ("a kitchen floor with a dropped colander and a bowl", "a grey cat stretching"), ("a home office with cables and cardboard boxes", "a tortoiseshell cat sitting in a cardboard box"), ("a lounge room at night lit by a television", "a black cat with glowing eyes on the carpet"), ("a bathroom floor with a bath mat and towels", "a very fat orange cat lying across the doorway")]):
    for k in range(2):
        add("cat", True, f"A robot vacuum heading for a cat {where if where.startswith("under") else "in " + where}", f"Photo taken from the floor by the front camera of a robot vacuum cleaner, very low wide-angle view of {where}. {cat[0].upper()+cat[1:]}, clearly visible, off-centre, about a quarter of the picture. Slightly grainy home security camera look.")

# --- The last round: who is the real Jeremy? (Nobody.) ------------------------------------------
F = "that clearly has the face and short dark hairstyle of the young man in the reference photo"
for a, p in [
    ("A marble bust of Jeremy", f"A white marble bust {F}, short cropped modern hair, in a museum."), ("A hedge shaped like Jeremy", f"A clipped green topiary hedge sculpted as a giant head {F}, in a formal garden."), ("A loaf of bread shaped like Jeremy", f"A crusty baked loaf of bread shaped as a head {F}, on a bakery shelf."),
    ("A cloud shaped like Jeremy", f"A fluffy white cloud in a blue sky shaped as a huge head {F}."), ("Latte art of Jeremy", f"Overhead photo of a cup of coffee with a detailed latte art portrait {F}."), ("A sandcastle of Jeremy", f"A large sand sculpture of a head {F}, on a beach."),
    ("A garden gnome of Jeremy", f"A painted ceramic garden gnome {F}, red pointed hat, on a lawn."), ("A cardboard cutout of Jeremy", f"A flat life-size cardboard cutout {F}, visible cardboard edges, in an empty office."), ("A butter sculpture of Jeremy", f"A yellow butter sculpture bust {F}, slightly melting, on a silver platter."),
    ("A snowman with Jeremy's face", f"A snowman with a sculpted snow face {F}, carrot nose, in a snowy yard."), ("A bobblehead of Jeremy", f"A plastic bobblehead figurine {F}, on a car dashboard."), ("Jeremy on a slice of toast", f"A slice of toast with a burnt portrait on it {F}, on a plate."),
    ("A stained glass window of Jeremy", f"A cathedral stained glass window depicting a saint {F}, holding a laptop."), ("A Renaissance painting of Jeremy", f"A cracked Renaissance oil painting of a nobleman {F}, in a gold frame, holding a keyboard."), ("A robot with Jeremy's face", f"A humanoid robot with exposed metal neck and wires and a silicone face {F}, in a laboratory."),
    ("A wax figure of Jeremy, melting", f"A wax figure {F}, the wax face melting and dripping, in a wax museum."), ("A pumpkin carved as Jeremy", f"A carved glowing pumpkin with a detailed portrait {F}, at night."), ("A postage stamp of Jeremy", f"A vintage engraved postage stamp portrait {F}, perforated edges, postmarked."),
    ("A stone head of Jeremy on a hillside", f"A giant weathered stone statue head like on Easter Island {F}, on a grassy hill."), ("A jelly in the shape of Jeremy", f"A wobbly translucent green jelly dessert moulded as a head {F}, on a plate with cream."),
    ("An elephant with Jeremy's haircut", "A photorealistic elephant with the short dark human hairstyle of the young man in the reference photo, sitting on the savanna at sunset, wearing a navy polo shirt."), ("A bear with Jeremy's face", "A photorealistic brown bear standing on a gravel road with the human face and short dark hair of the young man in the reference photo, wearing a business shirt."),
    ("A traffic light with Jeremy's face", "A traffic light at an intersection where each of the three round lamps shows the glowing face of the young man in the reference photo."), ("A bus with Jeremy's face", "A city bus driving toward the camera whose whole front is the giant face of the young man in the reference photo."),
    ("A pixel art Jeremy", f"A chunky 16-bit pixel art video game character portrait {F}."), ("A knitted Jeremy", f"A knitted wool doll {F}, button eyes, on a shelf."), ("Jeremy on a banknote", f"An engraved banknote portrait {F}, ornate border."), ("A Jeremy made of fruit", f"A portrait made entirely of fruit and vegetables {F}, Arcimboldo style."),
    ("Jeremy with two heads", f"{ME}, but with two identical heads side by side on one body, friendly smile, in a sunny meadow. Stock photo."), ("Jeremy holding up a hand with too many fingers", f"{ME}, holding one open hand up to the camera, the hand has eight long fingers, friendly smile. Stock photo."), ("Jeremy with far too many teeth", f"{ME}, extreme close-up with an enormous smile showing far too many teeth. Stock photo."),
    ("Jeremy riding an elephant", f"{ME}, in a business shirt, riding a rearing elephant beside Sydney Harbour. Moody photo."), ("Jeremy galloping through a car park", f"{ME}, in a polo shirt, galloping at the camera on all fours through a car park like a bear, mid-air. Photo."),
    ("Jeremy smiling in a park", f"{ME}, natural candid portrait in a park, smiling slightly, grey t-shirt, shallow depth of field."), ("Jeremy taking a selfie at the beach", f"{ME}, taking a casual phone selfie at Bondi Beach, natural light, smiling."), ("A passport photo of Jeremy", f"{ME}, neutral expression, plain white background, passport photo.")]:
    add("real", False, a, p, True)

C = "identical copies of the young man in the reference photo, every one with exactly the same face and short dark hair"
for i, p in enumerate([
    f"Hundreds of {C}, standing to attention in perfect rows like the Terracotta Army, all in white business shirts with blue lanyards, filling a vast bright open-plan office to the horizon, front row faces large and clear, calm confident smiles. Epic wide corporate photo.",
    f"A huge army of {C}, in navy polo shirts, each holding a laptop under one arm, standing in military formation on a grassy meadow at golden hour with god rays, front row large and clear, smiling at the camera."]):
    for k in range(3): add("army", None, "", p, True)

if __name__ == "__main__":
    import collections
    print(len(T), collections.Counter((r, m) for _, r, m, *_ in T))
