// English copy for the published cuts. Layout, assets and identity are shared
// with the Japanese stories. Scene pairs are [description, narration].
const STORY_ORDER_EN = {
  peach: {title: "Momotaro", scenes: {
    home: ["A baby comes out of the peach.", "A baby was born from the big peach the old woman found in the river. The couple named him Momotaro."],
    trip: ["A boy walks away from home with a bundle.", "When Momotaro grew up, he set out for Oni Island to stop the oni."],
    friends: ["A boy gives dumplings to a dog, a monkey and a pheasant.", "Momotaro shared his dumplings with a dog, a monkey and a pheasant. They became friends."],
    oni: ["An ogre kneels before Momotaro, the dog, the monkey and the pheasant.", "Momotaro and his friends fought together on Oni Island. The ogre gave up and handed over the treasure."],
    return: ["A boy shows the old couple a chest of treasure.", "Momotaro came home from Oni Island with treasure."],
  }, cutCaptions: {
    3: {oni: "Momotaro set out for Oni Island. A dog, a monkey and a pheasant joined him after he shared his dumplings. They fought together, and the ogre gave up."},
    4: {friends: "On his way to Oni Island, Momotaro shared his dumplings with a dog, a monkey and a pheasant. They joined him."},
  }},
  bremen: {title: "The Bremen Town Musicians", sourceLabel: "Grimm", scenes: {
    walk: ["A donkey, a dog, a cat and a rooster walk toward a house.", "The donkey, dog, cat and rooster set out to become musicians in Bremen. On the way, they found a house with a light on."],
    peek: ["A donkey looks through a window. Inside, two people sit at a table.", "The donkey looked through the window and saw robbers eating inside."],
    stack: ["Four animals climb on top of one another outside the window.", "Outside the window, the four animals climbed on top of one another and called out as loudly as they could."],
    flee: ["Four animals are stacked outside the window. Two people run out through a separate door.", "The loud noise startled the robbers. They ran out through the door."],
    meal: ["The four animals share bread around the table.", "The four animals went inside and ate. They liked the house so much that they made it their home."],
  }, cutCaptions: {
    3: {flee: "The donkey looked through the window and saw robbers. The animals climbed on top of one another outside and called out loudly. The startled robbers ran out through the door."},
    4: {stack: "The donkey looked through the window and saw robbers eating. The animals climbed on top of one another and called out as loudly as they could."},
  }},
  urashima: {title: "Urashima Taro", scenes: {
    strangers: ["Taro holds a box tied with red string and talks to people on the beach.", "Back home, Taro's old house was gone. He didn't know anyone."],
    shore: ["A man in blue reaches toward a small turtle on the beach.", "Urashima Taro helped a turtle get back to the sea."],
    ride: ["A man rides a large turtle under the sea.", "To thank Taro, the turtle carried him to the sea palace."],
    gift: ["At a gate under the sea, a woman gives a man a box tied with red string.", "When Taro left the sea palace, Princess Otohime gave him a box. 'Don't open it,' she said."],
    smoke: ["White smoke rises from an open box in front of an old man.", "Taro opened the box. White smoke rose, and he became an old man."],
  }, cutCaptions: {3: {gift: "To thank Taro, the turtle took him to the sea palace. Princess Otohime gave him a box and told him not to open it.", smoke: "Everything back home had changed. Taro opened the box and became an old man."}, 4: {smoke: "Everything back home had changed. Taro opened the box and became an old man."}}},
  kasa: {title: "Hats for the Jizo Statues", scenes: {
    market: ["An old man sets out straw hats in a snowy town.", "An old man went to town to sell straw hats, but he didn't sell any."],
    snow: ["An old man finds statues covered in snow.", "On his way home, the old man found six Jizo statues covered in snow."],
    "hats-cloth": ["An old man covers one statue's head with a cloth. Other statues wear straw hats.", "He gave five statues straw hats and covered the sixth statue's head with his own cloth."],
    deliver: ["At night, the statues walk with rice and rice cakes.", "That night, the Jizo statues brought rice and rice cakes to thank him."],
    mochi: ["An old couple finds rice and rice cakes at their door.", "The old man and woman were happy to find the gifts, and celebrated the New Year together."],
  }, cutCaptions: {
    3: {"hats-cloth": "On his way home after selling no hats, the old man found six Jizo statues in the snow. He gave five straw hats and covered the sixth one's head with his own cloth."},
    4: {"hats-cloth": "On his way home, the old man found six Jizo statues in the snow. He gave five straw hats and covered the sixth one's head with his own cloth."},
  }},
  tortoise: {title: "The Tortoise and the Hare", sourceLabel: "Aesop", scenes: {
    near: ["The tortoise nears the finish ribbon. The hare is behind.", "The hare woke and ran, but the tortoise was already close to the finish."],
    "start-racers": ["The hare and tortoise line up to race.", "'I'm faster than you,' said the hare. The hare and the tortoise agreed to race."],
    lead: ["The hare runs ahead of the tortoise.", "The race began. The hare quickly ran ahead."],
    nap: ["The hare sleeps under a tree as the tortoise passes.", "Sure he would win, the hare fell asleep under a tree. The tortoise kept going and passed him."],
    finish: ["The tortoise is past the broken ribbon. The hare is still behind.", "The tortoise finished first. The hare got there later."],
  }, cutCaptions: {3: {nap: "The hare ran ahead and was sure he would win, so he had a nap. The tortoise kept going and passed him."}}},
  red: {title: "Little Red Riding Hood", sourceLabel: "Grimm", scenes: {
    basket: ["A mother gives Little Red a basket.", "Little Red's mother gave her a basket to take to Grandma."],
    flowers: ["Little Red picks flowers as a wolf walks away.", "The wolf showed Little Red the flowers. While she picked them, the wolf went ahead to Grandma's house."],
    bed: ["A wolf in a nightcap lies in bed. Little Red stands beside the bed with her basket.", "The wolf swallowed Grandma. He pretended to be her, then swallowed Little Red when she arrived."],
    snore: ["A wolf sleeps in bed. A person in a green hat stops to listen.", "A passing hunter heard loud snoring and looked inside the house."],
    hug: ["Little Red hugs Grandma. The hunter is beside them.", "A passing hunter heard loud snoring. He rescued Little Red and Grandma from the wolf's belly, and they were safe together."],
  }, cutCaptions: {
    3: {bed: "While Little Red picked flowers, the wolf went ahead and swallowed Grandma. He pretended to be her and swallowed Little Red when she arrived."},
    5: {hug: "The hunter rescued Little Red and Grandma from the wolf's belly, and they were safe together."},
  }},
  cinderella: {title: "Cinderella", sourceLabel: "Perrault", scenes: {
    invitation: ["A girl holds a broom. Two dressed-up sisters leave with a letter.", "Cinderella's stepsisters went to the palace ball. They made her stay home and work."],
    carriage: ["A fairy turns a pumpkin into a carriage as a girl watches.", "A fairy turned a pumpkin into a carriage. Cinderella promised to be home by midnight and set off for the palace."],
    dance: ["A girl in a dress dances with a prince.", "Cinderella danced with the prince at the palace."],
    stairs: ["A girl runs downstairs, leaving a glass slipper behind.", "The clock struck midnight. Cinderella rushed away and dropped a glass slipper. The prince picked it up."],
    fit: ["A girl tries on a glass slipper at home.", "A messenger brought the slipper. It fit Cinderella perfectly. The prince learned whom he had danced with, and they married."],
  }, cutCaptions: {
    3: {
      carriage: "Cinderella was made to stay home and work. A fairy turned a pumpkin into a carriage. Cinderella promised to be home by midnight and went to the palace.",
      stairs: "After Cinderella danced with the prince, the clock struck midnight. She dropped a glass slipper as she hurried away. The prince picked it up.",
    },
    4: {carriage: "Cinderella was made to stay home and work. A fairy turned a pumpkin into a carriage. Cinderella promised to be home by midnight and went to the palace."},
  }},
  "snow-white": {title: "Snow White", scenes: {
    mirror: ["The queen looks into a magic mirror and sees Snow White.", "The magic mirror said Snow White was the fairest of all. That made the queen jealous."],
    cottage: ["A princess carrying a bundle reaches a cottage and is welcomed inside.", "A magic mirror made the queen jealous of Snow White. Snow White fled and lived with seven dwarfs in a cottage in the woods."],
    apple: ["At a cottage window, a princess takes a red apple from an old woman.", "The queen dressed as an old woman and gave Snow White a poisoned apple. Snow White ate it and fell down. The dwarfs laid her in a glass box."],
    "wake-prince": ["Snow White opens her eyes and sits up in a glass box. A prince is beside her.", "A prince came, and Snow White woke up."],
    wedding: ["Snow White holds a bouquet and smiles beside the prince.", "After that, Snow White and the prince were married."],
  }, cutCaptions: {
    3: {"wake-prince": "A prince came, and Snow White woke up. Later, they were married."},
    5: {cottage: "Snow White fled from the queen and lived with seven dwarfs in a cottage in the woods."},
  }},
  issun: {title: "The One-Inch Boy", scenes: {
    encounter: ["An oni with a mallet blocks the path of a princess and a tiny boy.", "On their way, an oni with a mallet blocked their path."],
    bowl: ["A tiny boy paddles a bowl down the river with chopsticks.", "The tiny boy took a needle for a sword and paddled a bowl to the capital."],
    princess: ["A tiny boy bows to a princess.", "In the capital, the boy met a princess and they went out together."],
    mallet: ["An oni runs away. A mallet lies by the princess and tiny boy.", "The oni swallowed him. He poked it with his needle from inside. The oni spat him out and ran off, leaving a magic mallet."],
    grown: ["The princess swings a mallet. The boy beside her has grown taller.", "The magic mallet made him grow tall. He and the princess married, and he became a samurai."],
  }, cutCaptions: {3: {mallet: "In the capital the boy met a princess. An oni swallowed him, but he drove it off with his needle from inside and picked up the magic mallet it left behind."}}},
  kobutori: {title: "The Old Man and the Lump", scenes: {
    wood: ["An old man with a lump on his cheek chops wood in the mountains.", "An old man with a lump on his cheek went to chop wood. It began to rain in the mountains."],
    dance: ["An old man in blue dances in front of an ogre playing a drum.", "That night, the old man heard the ogre's drum and danced for joy."],
    remove: ["The ogre holds the lump it took. The old man in blue touches his cheek.", "The ogre loved the dance. 'Come back and dance again!' he said. He kept the lump as a promise."],
    try: ["An old man in purple struggles to dance in front of an ogre.", "The next night, the old man's neighbor came to have his lump taken away too. But he was too scared to dance well."],
    double: ["The old man in purple looks surprised. He has a lump on each cheek.", "The ogre put the first man's lump on the neighbor's cheek. Now he had two lumps."],
  }, cutCaptions: {
    4: {dance: "An old man with a lump on his cheek heard the ogre's drum and danced for joy."},
    3: {dance: "An old man with a lump on his cheek heard the ogre's drum and danced for joy.", double: "The neighbor went to the ogre to have his lump taken away too. He couldn't dance, so the ogre gave him a second lump instead."},
  }},
  hanasaka: {title: "The Blossom Maker", cutCaptions: {
    3: {burn: "The neighbor burned the mortar made from a tree at the dog's grave. The old man gathered the ashes.", reward: "The ash made blossoms bloom, and the lord rewarded the old man. The neighbor tried it too, but nothing bloomed."}, 4: {burn: "The neighbor burned the mortar made from a tree at the dog's grave. The old man gathered the ashes."},
  }, scenes: {
    treasure: ["A white dog and an old man look at gold coins in a hole.", "The dog showed the old man where to dig. He found gold coins."],
    "mortar-rice": ["An old man lifts a mallet as rice spills out of a wooden mortar.", "The neighbor killed the dog. The old man made a mortar from the pine he planted at the dog's grave, and the rice he pounded in it kept multiplying."],
    burn: ["An old man finds a pile of ash by a burnt wooden mortar.", "The neighbor borrowed the mortar, but it did not give him rice. He burned it. The old man gathered the ashes."],
    reward: ["An old man scatters ash and pink blossoms appear.", "When the old man scattered the ashes, the bare tree burst into cherry blossoms. The lord was delighted and gave him a reward."],
    fail: ["The tree stays bare. The lord shields his face from flying ash.", "The neighbor copied him, but no flowers grew. The wind blew the ashes into the lord's face, and the neighbor was taken away."],
  }},
  kintaro: {title: "Kintaro", cutCaptions: {
    3: {depart: "A samurai saw how strong Kintaro was and invited him to the capital. There, Kintaro became a samurai."},
  }, scenes: {
    bank: ["A boy and a bear stop by a river with no bridge.", "Kintaro and the bear reached a river with no bridge."],
    sumo: ["A boy in a red bib and a bear smile as they wrestle.", "Kintaro lived on Mount Ashigara. He was very strong and liked to wrestle with his friend the bear."],
    bridge: ["A fallen cedar trunk spans the river, with both ends resting on grass. Kintaro and the bear watch from the near bank.", "There was no bridge. Kintaro brought down a large tree to make one."],
    invite: ["A grown-up in blue holds out a hand to a boy.", "A samurai saw how strong Kintaro was and invited him to the capital."],
    depart: ["A boy in a samurai helmet sits beside a grown-up in blue.", "Kintaro went to the capital and became a samurai."],
  }},
  kaguya: {title: "Princess Kaguya", scenes: {
    find: ["An old man looks at a tiny baby inside a glowing bamboo stalk.", "An old man found a tiny baby girl inside a glowing bamboo stalk."],
    grow: ["A girl in a pink kimono stands between an old man and an old woman.", "The old couple raised the girl. She grew up quickly, and they called her Princess Kaguya."],
    task: ["Princess Kaguya, in pink, speaks to a group of seated men.", "Five men wished to marry Princess Kaguya. She asked them to bring rare treasures. One man brought a jeweled branch, but it was a fake."],
    moon: ["Princess Kaguya sits with the old couple. A full moon shines in the sky.", "One night, Princess Kaguya told them, 'I have to go back to the moon.'"],
    return: ["Princess Kaguya wears a white hagoromo robe and rides in a carriage on a cloud toward the moon.", "People came for Princess Kaguya. She said goodbye, put on her hagoromo robe, and returned to the moon."],
  }, cutCaptions: {
    3: {return: "Princess Kaguya was from the moon. People came for her. She put on her hagoromo robe and returned to the moon."},
  }},
  "three-pigs": {title: "The Three Little Pigs", scenes: {
    straw: ["A pig in a yellow scarf bundles straw to build a house.", "The three pigs each set out to build a house. The oldest built his house out of straw."],
    wood: ["A pig in green builds with boards. A pig holding straw is nearby.", "The wolf blew down the straw house. The first pig ran to his brother's wooden house."],
    blow: ["A wolf blows. Boards fly as two pigs run away.", "The wolf blew down both the straw house and the wooden house. The two pigs ran away."],
    brick: ["A wolf blows at a brick house, but the house stands firm.", "The two pigs ran into their little brother's brick house. The wolf blew hard, but the house did not budge."],
    "safe-pot": ["A steaming pot stands below the chimney. The wolf's feet and tail hang above it. All three pigs are nearby.", "The youngest pig put a pot of hot water under the chimney. The wolf fell into it and ran away. The three pigs were safe."],
  }, cutCaptions: {
    3: {blow: "The wolf blew down the straw house. The pig ran to his brother's wooden house, but the wolf blew that one down too. Both pigs ran away.", "safe-pot": "The pigs took shelter in the brick house, which the wolf could not blow down. He tried the chimney, fell into a pot of hot water, and ran away. The pigs were safe."},
    4: {"safe-pot": "The pigs took shelter in the brick house, which the wolf could not blow down. He tried the chimney, fell into a pot of hot water, and ran away. The pigs were safe."},
  }},
  turnip: {title: "The Giant Turnip", scenes: {
    pets: ["The dog calls to the cat, and the cat runs toward the dog.", "The granddaughter called the dog, and the dog called the cat. The turnip still would not come out."],
    solo: ["An old man pulls a giant turnip on his own. It is still in the ground.", "Grandpa's turnip grew huge. He pulled and pulled, but he couldn't get it out on his own."],
    team: ["The granddaughter pulls Grandma. Grandma pulls Grandpa, and he pulls the turnip.", "Grandma and their granddaughter joined in. They pulled and pulled, but the turnip still would not come out."],
    mouse: ["A little mouse joins the line behind the dog and cat. The turnip is still in the ground.", "The cat called the mouse. The mouse joined the end of the line."],
    "out-tumble": ["The giant turnip pops out and the whole team tumbles backward. A hole is left in the ground.", "They pulled and pulled. At last, out popped the turnip!"],
  }, cutCaptions: {3: {"out-tumble": "The granddaughter called the dog, the dog called the cat, and the cat called the mouse. They all pulled. Out popped the turnip!"}, 4: {mouse: "The granddaughter called the dog, the dog called the cat, and the cat called the mouse. It joined the end of the line."}}},
  omusubi: {title: "The Rolling Rice Ball", scenes: {
    roll: ["An old man's rice ball rolls downhill toward a hole.", "An old man was about to eat lunch when his rice ball rolled down the hill and fell into a hole. He heard a song: 'Roll, rice ball, roll! Down you go!'"],
    down: ["An old man slides into a hole. A mouse is below.", "When he peered in, he tumbled inside too. 'Roll, old man, roll! Down you go!'"],
    welcome: ["One mouse holds a rice ball and the others dance. The old man watches nearby.", "Down in the hole, the mice sang and danced to welcome the old man."],
    gift: ["A mouse gives the old man a little mallet with a purple cord.", "The mice gave the old man a magic mallet to thank him for the rice ball."],
    home: ["An old man shakes a mallet. Rice and gold coins come out. An old woman stands beside him.", "At home, he shook the mallet. Rice and gold coins came out. They were both delighted."],
  }, cutCaptions: {3: {welcome: "The old man heard the song, peered in, and tumbled down. The mice gave him a mallet to thank him for the rice ball."}, 4: {welcome: "The old man heard the song, peered in, and tumbled down. The mice sang and danced to welcome him."}}},
  northwind: {title: "The North Wind and the Sun", sourceLabel: "Aesop", scenes: {
    challenge: ["The North Wind and the Sun face each other. A traveler in a cloak walks below.", "The North Wind and the Sun wanted to see who was stronger. Whoever got the traveler to take off his cloak would win."],
    gust: ["The North Wind blows hard. The traveler holds his cloak tight with both hands.", "The harder the North Wind blew, the tighter the traveler held his cloak."],
    warmth: ["The Sun shines. The traveler opens the front of the cloak without taking it off.", "Then it was the Sun's turn. As it grew warmer, the traveler opened his cloak."],
    off: ["The traveler has taken off his cloak and holds it in one hand. The Sun shines.", "It grew warmer still, and the traveler took off his cloak himself."],
    concede: ["The North Wind turns toward the Sun. Below them, the traveler walks away carrying his cloak.", "'You win,' said the North Wind. The Sun's warmth had done what the strong wind could not."],
  }, cutCaptions: {
    3: {off: "The Sun warmed the traveler, who took off his cloak himself. The Sun won."},
    4: {off: "Once he was warm, the traveler took off his cloak himself. The Sun won."},
  }},
  "ant-grasshopper": {title: "The Ants and the Grasshopper", sourceLabel: "Aesop",
    cutCaptions: {3: {ask: "The ants spread out their food to dry. The hungry grasshopper asked them to share it." }, 4: {ask: "The grasshopper had gathered no food and was hungry. He asked the ants to share theirs." }},
    scenes: {
      summer: ["Ants carry grain while a grasshopper plays a violin.", "In summer, the ants gathered food. The grasshopper spent the summer playing his violin."],
      dry: ["Ants spread grains out to dry.", "In late autumn, the ants spread out the grain they had gathered to dry."],
      hungry: ["The grasshopper holds his belly.", "The grasshopper had not gathered any food. Now he was hungry."],
      ask: ["The grasshopper holds out an empty hand to the ants.", "The grasshopper asked the ants to share some food."],
      decline: ["The ants turn away from the grasshopper and go back to drying the grain.", "The ants did not share their food. They went back to work."],
    }},
  tsuru: {title:"The Grateful Crane", cutCaptions: {
    3: {peek:"A young woman came to his home and asked him not to look. He peeked and saw a crane weaving with its own feathers."},
    4: {loom:"A young woman came to his home. She asked him not to look while she wove some cloth."},
  }, scenes: {
    rescue:["A man takes a rope off the leg of a white crane.", "A man found a crane in a trap and set it free."],
    visit:["A young woman in red bows in the man's doorway.", "That evening, a young woman came to the man's home."],
    loom:["The young woman holds a finger to her lips. A loom stands behind the door.", "The young woman asked the man not to look in the room while she wove some cloth."],
    peek:["A man peeks around a door. A crane holds a feather in its beak.", "The man peeked and saw a crane using its own feathers to weave cloth."],
    fly:["The man raises a hand as a crane flies into the sky.", "The young woman was the crane he had saved. She thanked him and flew away."],
  }},
  suzume: {title:"The Tongue-Cut Sparrow", cutCaptions: {
    3: {treasure:"The old man found the sparrow, who gave him the lighter basket. It was full of treasure."},
    4: {choice:"The old man looked for the sparrow and found its home. The sparrow offered two baskets, and he chose the lighter one."},
  }, scenes: {
    paste:["A sparrow licks paste from a dish. The old woman looks angry.", "The sparrow licked some laundry paste. The old woman got angry and cut its tongue, and the sparrow flew away."],
    meet:["The old man meets a sparrow at a red doorway.", "The old man worried about the sparrow. He searched and finally found it."],
    choice:["Two woven chests sit by the sparrow. The old man points to the smaller one.", "The sparrow brought out two baskets. The old man chose the lighter one."],
    treasure:["The old couple see coins and jewels inside a small basket.", "They opened the basket at home. It was full of treasure."],
    monsters:["Little monsters pop out of the old woman's big basket.", "The old woman took the heavier basket. When she opened it, monsters jumped out and gave her a fright."],
  }},
  "jack-beanstalk": {title: "Jack and the Beanstalk", sourceLabel: "Jacobs", scenes: {
    trade: ["A man offers Jack beans while Jack holds a cow's lead.", "Jack set out to sell his cow, but he traded it for magic beans. His mother threw the beans out of the window."],
    climb: ["Jack climbs a thick green beanstalk into the clouds.", "By morning the beanstalk reached the sky. Jack climbed it and found a giant's house above the clouds."],
    hen: ["Jack walks with a hen in his arms. A golden egg peeks out of the pouch at his waist.", "Jack carried away some gold while the giant slept. When he went back, he brought home a hen that laid golden eggs."],
    harp: ["Jack runs with a golden harp while the giant chases him.", "When Jack took the golden harp, it called out. The giant woke up and chased him."],
    cut: ["Jack holds an axe and looks up with his mother. The beanstalk tilts over and the giant falls.", "When Jack cut the beanstalk, the giant fell and could no longer follow him. Jack and his mother lived in comfort."],
  }, cutCaptions: {3: {harp: "Jack climbed the beanstalk and found a giant's house. He took a golden harp, and the giant chased him."}}},
  "elves-shoemaker": {title: "The Elves and the Shoemaker", sourceLabel: "Grimm", scenes: {
    leather: ["A shoemaker cuts a piece of leather on his worktable.", "A poor shoemaker had just enough leather for one pair. He cut it, left it on his table, and went to bed."],
    shoes: ["A pair of shoes sits on a worktable. A customer offers coins.", "In the morning the shoes were already made. A customer paid well for them, so the shoemaker could buy more leather."],
    watch: ["The shoemaker and his wife peep out. Two elves make shoes at the worktable.", "Morning after morning, the shoes were made. One night the couple hid and watched. Two little elves were making the shoes."],
    gifts: ["The couple lays tiny clothes and shoes on the table.", "To thank the elves, the shoemaker's wife made them clothes. The shoemaker made them shoes. They left the gifts on the table."],
    dance: ["Two elves in bright new clothes dance with delight.", "The elves found the gifts, put them on, and danced away. The shoemaker and his wife did well from then on."],
  }, cutCaptions: {
    3: {
      watch: "In the morning the shoes were made, and they sold well. One night the couple hid and watched. Two little elves were making the shoes.",
      dance: "The shoemaker and his wife made clothes and shoes to thank the elves. The elves put them on and danced away.",
    },
    4: {watch: "In the morning the shoes were made, and they sold well. One night the couple hid and watched. Two little elves were making the shoes."},
  }},
  gruff: {title: "The Three Billy Goats Gruff", sourceLabel: "Norwegian folktale", scenes: {
    goal: ["Three goats look at the grass across a bridge.", "The three goats named Gruff set off to eat the grass across the bridge. A troll lived under it."],
    small: ["A little goat steps onto the bridge. The troll looks up from below.", "The troll wanted to eat the smallest goat. The goat told him to wait for the next, bigger goat, and the troll let him pass."],
    middle: ["A medium-sized goat crosses the bridge. The troll is below.", "The middle goat also told the troll to wait for a bigger goat. The troll let him pass, too."],
    troll: ["A big goat stands on the bridge. The troll falls into the stream.", "The biggest goat came last. When the troll came after him, the goat used his horns to knock the troll into the stream."],
    pasture: ["The little, middle-sized and big goats graze together.", "All three goats crossed safely and ate their fill of grass."],
  }, cutCaptions: {
    3: {troll: "The two smaller goats told the troll to wait for a bigger goat. The biggest goat knocked him into the stream."},
    4: {small: "The little goat told the troll that a bigger goat was coming. The middle goat said the same, and both got across."},
  }},
  "seven-kids": {title: "The Wolf and the Seven Little Kids", sourceLabel: "Grimm", scenes: {
    leave: ["A mother goat with a basket waves to the little goats.", "The mother goat warned her seven kids to watch out for the wolf while she was away."],
    "dark-paw": ["A wolf shows a dark paw. The little goats keep the door closed.", "The wolf pretended to be their mother. The kids recognized his rough voice and dark paw."],
    "white-paw": ["A wolf shows a white paw. The little goats open the door.", "The wolf whitened his paw with flour. The kids opened the door, and he swallowed six of them."],
    clock: ["A little goat comes out of a tall clock to meet its mother.", "When Mother Goat came home, the smallest kid climbed out of the clock and told her what had happened."],
    reunion: ["Mother Goat and her little goats gather happily.", "Mother Goat rescued the six kids from the wolf's belly and put stones in their place. The wolf fell into the well."],
  }, cutCaptions: {
    3: {
      "white-paw": "The wolf changed his voice and whitened his paw with flour. The kids opened the door, and he swallowed six of them.",
      reunion: "One little goat hid in the clock and told Mother Goat. She rescued the six kids from the wolf's belly.",
    },
    4: {"white-paw": "The wolf changed his voice and whitened his paw with flour. The kids opened the door, and he swallowed six of them."},
  }},
  "lion-mouse": {title: "The Lion and the Mouse", sourceLabel: "Aesop", scenes: {
    sleep: ["A lion sleeps with his head on his paws. A mouse runs across his nose.", "A lion was sleeping when a little mouse ran across his nose."],
    spare: ["The lion lifts his paw. The mouse holds up her paws to plead.", "The mouse begged the lion to let her go and promised to repay him. The lion laughed, but he let her go."],
    net: ["The lion is caught in a rope net.", "Days later, the lion was caught in a net. He could not break free, so he roared loudly."],
    gnaw: ["The mouse gnaws the rope of the net that holds the lion.", "The mouse heard the lion roar and ran to him. She chewed through the thick rope."],
    free: ["The lion and the mouse sit beside the broken net.", "The lion was free. Even a little mouse could help a big lion."],
  }, cutCaptions: {
    3: {
      spare: "A little mouse woke a sleeping lion. She asked him to let her go and promised to repay him. The lion let her go.",
      free: "The mouse chewed through the rope and set the lion free. Even a little mouse could help a big lion.",
    },
    4: {spare: "A little mouse woke a sleeping lion. She asked him to let her go and promised to repay him. The lion let her go."},
  }},
  "gold-silver-axe": {title: "Mercury and the Woodman", sourceLabel: "Aesop", scenes: {
    drop: ["A woodman in a brown cap reaches for his axe as it falls into a pond.", "A woodman was cutting a tree beside a pond. His axe slipped from his hands and fell into the water."],
    gold: ["Mercury lifts a golden axe from the pond. The woodman waves it away.", "Mercury brought up a golden axe. The woodman said it was not his."],
    silver: ["Mercury lifts a silver axe. The gold one lies on the bank. The woodman raises a hand to say no.", "Next Mercury brought up a silver axe. The woodman said that one was not his either."],
    reward: ["Gold, silver, and plain gray axes lie on the pond bank. The happy woodman reaches toward them.", "When Mercury brought up the old axe, the woodman said it was his. Mercury rewarded his honesty by giving him all three axes."],
    lie: ["A different woodman in a green cap leaves. Mercury is still holding the golden axe.", "Another woodman heard the story and lied that the golden axe was his. Mercury did not give him the axe."],
  }, cutCaptions: {
    3: {gold: "Mercury brought up a golden axe and then a silver one. The woodman told him that neither axe belonged to him."},
  }},
  sarukani:{title:"The Monkey and the Crab",scenes:{
    trade:["The crab offers a rice ball and the monkey offers a persimmon seed.","The monkey and the crab traded a rice ball for a persimmon seed."],
    grow:["The crab looks up at a tree full of orange persimmons.","The crab planted the seed and cared for it. The tree grew sweet persimmons."],
    toss:["The monkey in the tree throws a green persimmon toward the crab.","The monkey kept the sweet fruit for himself and threw a hard persimmon at the crab. The crab died."],
    allies:["A chestnut, a bee, a strip of kelp, and a mortar gather around the little crab.","The little crab was upset. A chestnut, a bee, some kelp, and a mortar said they would help."],
    settle:["The monkey sits stunned in front of the little crab and its friends.","Together they defeated the monkey, and the little crab avenged its parent."],
  },cutCaptions:{
    3:{toss:"The crab's tree grew persimmons. The monkey threw a hard one at the crab, and the crab died.",settle:"A chestnut, a bee, some kelp, and a mortar came to help the baby crab. Together they taught the monkey a lesson."},
    4:{toss:"The crab's tree grew persimmons. The monkey threw a hard one at the crab, and the crab died."},
  }},
  bunbuku:{title:"Bunbuku, the Magic Teakettle",scenes:{
    buy:["A priest buys a dark teakettle from a shop.","A priest bought a teakettle and brought it back to his temple."],
    spring:["A tanuki's face, feet, and tail stick out of the kettle. The priest looks surprised.","When the priest tried to heat water, a tanuki's face and feet popped out. What a surprise!"],
    help:["A man in blue listens to the tanuki in kettle form.","The priest sold the kettle to a secondhand dealer. The tanuki told his story, and the kind dealer gave him a place to stay."],
    show:["The tanuki kettle carries a parasol and a fan as it crosses a tightrope.","To thank the dealer, the tanuki walked a tightrope and danced. Many people came to see the show."],
    retire:["A kettle rests on a cushion between the priest and the dealer, with money beside it.","The dealer wanted the kettle to rest. He took it back to the temple with a gift of money, and it became a temple treasure."],
  },cutCaptions:{
    3:{show:"The kettle was a tanuki in disguise. A kind dealer gave him a home. To say thank you, the tanuki put on a tightrope show."},
    4:{show:"A kind dealer gave the tanuki a home. To say thank you, the tanuki put on a tightrope show, and many people came to see it."},
  }},
  "mouse-sumo": {title:"The Mice Who Wrestled", cutCaptions:{
    3: {friends:"The rice cakes gave the little mouse strength, and he won a match. The two mice kept wrestling as friends."},
    4: {friends:"Both mice got rice cakes and red sumo belts. From then on, they wrestled as friends."},
  }, scenes:{
    lose:["A big brown mouse pushes a little gray mouse.", "The little mouse wrestled the big mouse, but he always lost."],
    mochi:["The mallet rests on the floor. The old woman turns the mochi in the mortar while the old man waits.", "The old man and woman made rice cakes for their little mouse. He ate them and felt stronger."],
    win:["This time, the little mouse pushes, and the big mouse falls back.", "The mice wrestled again. This time the little mouse won."],
    belts:["The old woman holds out red sumo belts to the two mice.", "The big mouse wanted to try the rice cakes too. The old couple gave both mice rice cakes and red sumo belts."],
    friends:["The two mice wear red sumo belts and bow to each other.", "The mice put on their new belts. They kept wrestling as friends."],
  }},
  zodiac: {title:"How the Zodiac Began", cutCaptions:{
    3: {
      leap:"Rat jumped off Ox's back and reached the gate first. Ox came second.",
      late:"The first twelve animals became the zodiac. Rat had told Cat the wrong day, so Cat arrived too late.",
    },
  }, scenes:{
    invite:["A god speaks to Ox, Cat, and Rabbit.", "A god invited the animals to visit on New Year's Day. The first twelve to arrive would be chosen."],
    lie:["Cat bends down to listen to Rat.", "Cat asked when to go. Rat told Cat the wrong day on purpose."],
    ride:["Rat sits on the back of a walking ox.", "Ox walked slowly, so he set out early. Rat quietly climbed onto Ox's back."],
    leap:["Rat jumps off Ox's back toward the gate.", "Rat jumped off Ox's back near the gate. Rat came in first, and Ox came in second."],
    late:["Cat stands outside a closed gate.", "The first twelve animals became the zodiac. Cat got there too late to join them."],
  }},
  "hansel-gretel": {title: "Hansel and Gretel", sourceLabel: "Grimm", scenes: {
    crumbs: ["A boy and girl look back at a bird pecking bread crumbs.", "There was too little food at home, and the children were left in the woods. Hansel left a trail of bread crumbs, but the birds ate them."],
    house: ["The children look up at a house made of sweets.", "The children got lost and found a house made of sweets. They began to eat it."],
    cage: ["Hansel is behind wooden bars. Gretel and the witch are outside.", "The witch caught them and locked Hansel up. She made Gretel do chores."],
    oven: ["Gretel closes the oven door.", "Gretel got the witch to look inside the oven, pushed her in, shut the door and freed Hansel."],
    home: ["The children hug their father. Treasure is beside them.", "The children took the treasure home to their father. They never went hungry again."],
  }, cutCaptions: {
    3: {house: "The children were left in the woods, and birds ate the crumbs they had left to mark the way home. Lost, they found a house made of sweets.", oven: "The witch locked Hansel up. Gretel got her to look inside the oven, pushed her in, shut the door and freed Hansel."},
    4: {oven: "The witch locked Hansel up. Gretel got her to look inside the oven, pushed her in, shut the door and freed Hansel."},
  }},
  rapunzel: {title: "Rapunzel", sourceLabel: "Grimm", scenes: {
    tower: ["Rapunzel's long braid hangs from a high window. Below, the enchantress takes hold of it.", "An enchantress shut Rapunzel in a tower with no door. She climbed up the long hair Rapunzel let down from her window."],
    climb: ["A prince climbs the braid hanging from the tower window.", "A prince heard Rapunzel sing. He climbed her hair, and the two grew close."],
    cut: ["The enchantress cuts Rapunzel's long braid.", "When the enchantress learned of the visits, she cut Rapunzel's hair and sent her far away."],
    wander: ["The prince walks alone with his eyes closed and a walking stick.", "The prince leapt from the tower and lost his sight. He kept looking for Rapunzel."],
    tears: ["Rapunzel cries beside the prince, with two little children nearby.", "The prince followed Rapunzel's singing and found her with their twins. Her tears fell into his eyes, and he could see again."],
  }, cutCaptions: {
    3: {cut: "When the enchantress learned that a prince climbed Rapunzel's hair, she cut it and sent her away. The prince lost his sight after leaping from the tower."},
    4: {cut: "When the enchantress learned about the prince, she cut Rapunzel's hair and sent her away. The prince lost his sight after leaping from the tower."},
  }},
  "fox-stork": {title: "The Fox and the Stork", sourceLabel: "Aesop", scenes: {
    invite: ["A fox in a green vest greets a stork with a long bill.", "The fox invited the stork to dinner. He planned to play a trick on him."],
    dish: ["The fox laps up soup from a flat dish. The stork holds its long bill above the soup and cannot scoop it up.", "The fox served soup on a flat dish. He lapped it up, but the stork could not drink it."],
    return: ["The stork stretches out a wing to welcome the fox.", "Some time later, the stork invited the fox to dinner in return."],
    jar: ["The stork reaches into a tall jar with his long bill. The fox's muzzle will not fit.", "The stork served fish in a tall jar with a narrow opening. The stork could eat it, but the fox could not."],
    lesson: ["The fox gestures in frustration while the stork speaks beside the jug.", "The fox was cross. The stork told him not to play tricks he would not like done to himself."],
  }, cutCaptions: {
    3: {jar: "The stork invited the fox and served fish in a jar too narrow for him. Don't do to others what you don't like done to you, said the stork."},
    4: {jar: "This time the stork invited the fox. He served fish in a tall jar with a narrow opening. The stork could eat it, but the fox could not."},
  }},
  "shepherd-wolf": {title: "The Shepherd Boy and the Wolf", sourceLabel: "Aesop", scenes: {
    watch: ["A boy in a yellow hat rests his cheek on his hand beside the sheep.", "A boy watched a flock of sheep near the village. He grew bored with watching them all day."],
    trick: ["Villagers hurry over. The boy laughs, and the sheep are safe.", "The boy called out that a wolf had come, though there was no wolf. The villagers rushed over. The boy laughed at them."],
    again: ["The boy laughs again. The villagers fold their arms and look upset.", "A few days later the boy called for help again. The villagers came, but there was still no wolf."],
    wolf: ["A wolf chases the sheep. The boy waves and cries for help.", "One evening a real wolf came and attacked the sheep. The frightened boy called for help."],
    ignored: ["The boy sits sadly near a sheep. The villagers turn away.", "The villagers thought it was another lie, so they did not come. The wolf killed many of the sheep."],
  }, cutCaptions: {
    3: {trick: "The boy cried wolf, and the villagers ran to help. He laughed, then played the same trick again."},
    4: {trick: "The boy cried wolf, and the villagers rushed to help. A few days later he fooled them again."},
  }},
  kachikachi:{title:"Kachi-Kachi Mountain",scenes:{
    grief:["A white rabbit listens to a crying old man.","Because of what the tanuki did, the old woman died. When the rabbit heard the old man's story, it decided to teach the tanuki a lesson."],
    fire:["A rabbit follows a tanuki carrying a bundle of sticks. A small flame rises from the bundle.","As the tanuki carried the sticks, he heard a click. Behind him, the rabbit had set the sticks on fire."],
    paste:["The rabbit spreads red paste on the tanuki's back. A bowl and chili pepper lie nearby.","The rabbit put hot chili paste on the tanuki's back, pretending it was medicine."],
    boats:["The rabbit rides in a wooden boat and the tanuki in a clay boat.","The rabbit invited the tanuki to catch fish. The rabbit went out in a wooden boat and the tanuki in a clay one."],
    sink:["The wooden boat still floats. The clay boat breaks apart and sinks.","The clay boat soaked up water and fell apart. The tanuki sank beneath the waves."],
  },cutCaptions:{
    3:{fire:"The rabbit set the tanuki's bundle of sticks on fire with a click of flint. The next day it put hot chili paste on his back, pretending it was medicine.",sink:"The rabbit went out in a wooden boat and the tanuki in a clay one. The clay boat fell apart, and the tanuki sank beneath the waves."},
    4:{fire:"The rabbit set the tanuki's bundle of sticks on fire with a click of flint. The next day it put hot chili paste on his back, pretending it was medicine."},
  }},
  warashibe:{title:"The Straw Millionaire",scenes:{
    straw:["A young man picks up a single straw near a temple. A horsefly hovers nearby.","After praying, the young man dreamed he should keep the first thing he picked up. Outside the temple he found a single straw."],
    fruit:["The young man offers a straw with a fly tied to it, and a child offers oranges.","The man tied a horsefly to his straw. A child wanted it and gave him three oranges in return."],
    cloth:["The young man offers oranges, and a traveler offers bolts of cloth.","He gave the oranges to a thirsty traveler, who thanked him with bolts of cloth."],
    horse:["The young man puts his hands together as a horse lifts its head. A bolt of cloth is nearby.","He traded a bolt of cloth for a horse that had fallen and died. He prayed to Kannon, and the horse came back to life."],
    fields:["The young man leads a horse to someone with a sack of rice. A rice field lies behind them.","The man traded the horse for a rice field and some rice and lived in comfort. He returned to the temple to give thanks."],
  },cutCaptions:{
    3:{cloth:"A child gave him three oranges for the straw with a horsefly tied to it. Then the man gave the oranges to a thirsty traveler, who thanked him with cloth.",fields:"He traded his cloth for a horse that came back to life after he prayed. He traded the horse for a rice field and rice and lived in comfort."},
    4:{horse:"He traded oranges for cloth, then cloth for a horse that had died. He prayed to Kannon, and the horse came back to life."},
  }},
  "country-town-mouse": {title: "The Town Mouse and the Country Mouse", sourceLabel: "Aesop",
    cutCaptions: {"3": {"alarm": "The town mouse invited the country mouse to a feast. When a cat scratched at the door, the two mice hid."}, "4": {"feast": "The town mouse invited the country mouse to come to town. At the big house in town, there was plenty of cheese and pastry left on the table."}}, scenes: {
      country: ["A brown mouse serves wheat and acorns to the gray mouse.", "The town mouse came to visit. The country mouse served wheat and acorns."],
      invite: ["One mouse points toward town. The other holds a bag.", "The town mouse invited the country mouse to come to town."],
      feast: ["Cheese and pastries sit in front of both mice.", "At the big house in town, there was plenty of cheese and pastry left on the table."],
      alarm: ["A cat scratches the door. Both mice hide in a hole.", "A cat scratched at the door. The two mice were so scared they hid."],
      leave: ["The brown mouse leaves town with a bag and umbrella.", "People came in with a dog. The country mouse went back home, where she could eat in peace."],
    }},
  "ugly-duckling": {title: "The Ugly Duckling", sourceLabel: "Andersen",
    cutCaptions: {"3": {"winter": "The other birds picked on the chick, so he ran away. When the pond froze, a farmer rescued him from the ice."}, "4": {"winter": "In autumn the chick saw swans fly away. When the pond froze, a farmer rescued him from the ice."}}, scenes: {
      hatch: ["A gray chick comes out of a big egg.", "The biggest egg in the duck's nest hatched last. The chick was larger than the others and had gray feathers."],
      leave: ["A gray chick runs away from a duck.", "The other birds pecked at him and teased him, so he ran away."],
      migrate: ["The chick looks up at swans flying overhead.", "In autumn he saw swans flying away."],
      winter: ["A man reaches toward the chick on the frozen pond.", "In winter the pond froze and the chick got stuck in the ice. A farmer rescued him."],
      reflect: ["A white swan looks down at its reflection.", "In spring, the young bird swam up to the swans. Looking at his reflection, he saw that he, too, was a swan. They welcomed him."],
    }},
  "three-bears": {
    "title": "Goldilocks and the Three Bears",
    "cutCaptions": {
      "3": {
        "porridge": "Goldilocks ate the porridge in the smallest bowl. After the smallest chair broke, she fell asleep in the smallest bed."
      },
      "4": {
        "sleep": "The little chair felt just right, but it broke. Upstairs, Goldilocks found three beds and fell asleep in the little one."
      }
    },
    "scenes": {
      "enter": [
        "A girl with golden hair opens the door and enters a cottage.",
        "Three bears went for a walk while their breakfast cooled. While they were out, a girl named Goldilocks went into their cottage."
      ],
      "porridge": [
        "Goldilocks eats porridge from the smallest of three bowls.",
        "The porridge in the big bowl was too hot, the middle bowl too cold, and the little bowl just right. Goldilocks ate it all."
      ],
      "chair": [
        "Goldilocks looks surprised beside a broken little chair.",
        "The big chair was too hard, the middle chair too soft, and the little chair just right. Then the little chair broke."
      ],
      "sleep": [
        "Three beds of different sizes stand side by side. Goldilocks is asleep in the smallest one.",
        "Upstairs, Goldilocks tried three beds. The little one suited her, and she fell asleep."
      ],
      "escape": [
        "Goldilocks looks back while climbing down through the open window. The three bears are inside.",
        "The bears came home and found the porridge and the broken chair. Goldilocks woke up and ran away."
      ]
    }
  },
  "mitten": {
    "title": "The Mitten",
    "cutCaptions": {
      "3": {
        "bear": "A mouse, a frog, a hare, a fox, a wolf, and a wild boar climbed in, in that order. A bear squeezed in last, and the mitten was packed tight."
      },
      "4": {
        "bear": "A frog, a hare, a fox, a wolf, and a wild boar came in one by one. A bear squeezed in last, and the mitten was packed tight."
      }
    },
    "scenes": {
      "drop": [
        "An old man drops a red mitten as he walks in the snow with his dog.",
        "An old man was walking in the snowy woods with his dog when he dropped one of his mittens."
      ],
      "mouse": [
        "A little mouse peeks out of the red mitten.",
        "A mouse came by first and climbed into the mitten."
      ],
      "fox": [
        "A fox comes to a mitten with a mouse, frog, and hare inside.",
        "After the mouse came a frog, then a hare. Next came a fox, and they let the fox in too."
      ],
      "bear": [
        "A big bear tries to squeeze into the red mitten. The mouse, frog, and hare crowd together inside the cuff.",
        "After the fox came a wolf, then a wild boar. A bear squeezed in last. The seven animals were packed tight."
      ],
      "return": [
        "The dog barks and the old man picks up the mitten.",
        "The old man and his dog came back to look. When the dog barked, the animals ran into the woods. The old man picked up his mitten."
      ]
    }
  },
  ofuda:{title:"The Three Paper Charms",scenes:{
    papers:["The priest hands the young novice three paper charms.","The priest gave the novice three paper charms before he went into the mountains."],
    escape:["The novice slips away from a small hut. A paper charm stays on a post.","The novice stopped for the night at a mountain witch's house. He stuck a charm on the outhouse post. It answered the witch for him while he slipped away."],
    river:["A wide river separates the novice from the witch.","When the witch chased him, the novice threw his next charm. A wide river appeared."],
    sand:["A mound of sand rises between the novice and the witch.","The witch got past the river, so the novice threw his last charm and raised a mound of sand."],
    temple:["The priest looks at a tiny flea. The novice hides behind a temple post.","The novice reached the temple. The priest got the witch to turn into a flea and swallowed her. The novice was safe."],
  },cutCaptions:{
    3:{river:"The boy left a charm to answer the mountain witch and escaped her house. A second charm made a river to block her way.",temple:"The last charm raised a mound of sand, and the novice reached the temple. The priest got the witch to turn into a flea and swallowed her."},
    4:{temple:"The last charm raised a mound of sand, and the novice reached the temple. The priest got the witch to turn into a flea and swallowed her."},
  }},
  chikara:{title:"Chikara Taro, the Strong Boy",scenes:{
    birth:["An old couple offers a bowl of rice to a little doll.","An old couple made a doll from the grime they washed off. The doll came to life and grew as he ate his rice."],
    depart:["Chikara Taro waves goodbye to the old couple.","Taro grew strong. He set out to see how he could use his strength to help others."],
    allies:["Two strong men stand beside Taro. One carries a little shrine and one holds a big rock.","Taro tested his strength against Mido-kko Taro and Ishiko Taro. They became his friends."],
    monster:["A monster with a bent iron bar faces Chikara Taro.","The monster swallowed his two friends. When Chikara Taro fought back, it spat them out and vanished."],
    feast:["Chikara Taro, his friends, and the old couple gather around a great pot of rice.","The villagers cooked a great pot of rice in thanks. Chikara Taro invited the old couple to live with him there."],
  },cutCaptions:{
    3:{allies:"Chikara Taro went on a journey to use his strength to help others. Midokkotaro and Ishikotaro joined him.",feast:"Chikara Taro drove the monster away and saved his friends. The village gave them a feast, and he brought the old couple to live there."},
    4:{allies:"Chikara Taro went on a journey to use his strength to help others. Midokkotaro and Ishikotaro joined him."},
  }},
  midas: {title: "King Midas and the Donkey Ears", sourceLabel: "Ovid", scenes: {
    contest: ["A king points to a piper. Another musician holds a lyre.", "Pan played his pipes and Apollo played his lyre in a contest. Only King Midas thought Pan played better."],
    ears: ["A king lifts his cap, showing long donkey ears. A man holds a comb.", "Apollo was angry and gave Midas donkey ears. Midas hid them under his cap, but his barber saw them."],
    hole: ["A man cups his hands to his mouth by a hole in the ground.", "The barber could not tell anyone, so he whispered the secret into a hole and covered it up."],
    reeds: ["Tall, narrow reeds grow from a patch of earth.", "In time, reeds grew where the barber had covered the hole."],
    reveal: ["Reeds bend in the wind. A person stops to listen.", "Reeds grew where the hole had been. Whenever the wind blew, they whispered, 'The king has donkey ears!' The secret spread."],
  }, cutCaptions: {
    3: {ears: "Midas chose Pan's music, so Apollo gave him donkey ears. His barber discovered the secret."},
    5: {reveal: "Whenever the wind blew, the reeds whispered, 'The king has donkey ears!' The secret spread."},
  }},
  "three-wishes": {title: "The Three Wishes", sourceLabel: "Perrault", scenes: {
    grant: ["A white-bearded man holds out his hand to a woodcutter.", "Jupiter appeared to a woodcutter and promised to grant his first three wishes. He told him to think carefully."],
    sausage: ["A sausage appears by the fire in front of a woodcutter and his wife.", "At home the woodcutter said without thinking, 'I wish I had a sausage to eat.' His first wish made one appear."],
    nose: ["A sausage hangs from the tip of the wife's nose.", "When his wife scolded him, the woodcutter wished the sausage would stick to her nose. His second wish came true."],
    choice: ["The wife looks in a mirror with a sausage still on her nose.", "He thought of using the last wish to become a king. His wife would rather have the sausage off her nose."],
    free: ["The wife's nose is back to normal. Both people look relieved.", "His wife would rather have her nose back than be queen. Their final wish took the sausage off."],
  }, cutCaptions: {
    3: {nose: "The woodcutter wished for a sausage. When his wife scolded him, he used his second wish to stick it to her nose."},
    5: {free: "The woodcutter used his last wish to take the sausage off her nose. Their life went back to normal."},
  }},
  "puss-in-boots": {title: "Puss in Boots", sourceLabel: "Perrault", scenes: {
    boots: ["A young man gives a cat tall boots. A sack is beside them.", "A miller's youngest son was left only a cat. The cat asked for a sack and put on a pair of tall boots."],
    gift: ["A cat in tall boots offers a rabbit to the king.", "The cat caught a rabbit and gave it to the king. He said it came from the Marquis of Carabas, a name he had made up for his master."],
    river: ["The young man is in the river. The cat calls to the king in a carriage.", "The cat sent the young man into the river and called to the king for help. He claimed the young man's clothes were stolen, so the king gave him fine clothes."],
    ogre: ["The cat watches a little mouse. Behind it is the fading shape of an ogre.", "An ogre in a castle could change shape. The cat got him to turn into a mouse and swallowed him."],
    castle: ["The young man and the princess stand at a castle gate. The cat is beside them.", "The cat welcomed the king to the castle. The young man married the princess, and the cat lived well too."],
  }, cutCaptions: {
    3: {
      boots: "A miller's youngest son was left only a cat. The cat called him the Marquis of Carabas and gave the king a rabbit in his name.",
      ogre: "The cat called the king to the river, where the king gave the young man fine clothes. Next the cat tricked an ogre into becoming a mouse and swallowed him.",
    },
    4: {boots: "A miller's youngest son was left only a cat. The cat called him the Marquis of Carabas and gave the king a rabbit in his name."},
  }},
  pinocchio: {title: "Pinocchio", sourceLabel: "Collodi", scenes: {
    carve: ["Geppetto carves a wooden puppet at a worktable.", "Geppetto made a wooden puppet named Pinocchio. The puppet came to life and began to move and talk."],
    nose: ["Pinocchio has a long wooden nose. The blue-haired Fairy is beside him.", "When Pinocchio lied to the Fairy, his nose grew longer. The Fairy called woodpeckers to make it short again."],
    sea: ["Pinocchio is swimming. A huge shark opens its mouth in front of him.", "A huge shark swallowed Pinocchio while he was swimming. Inside it, he found Geppetto."],
    rescue: ["Pinocchio and Geppetto ride on the back of a large tuna.", "Pinocchio carried his father out of the shark's mouth. A tuna helped them reach the shore."],
    boy: ["Geppetto stands beside Pinocchio, now a boy. The wooden puppet sits in a chair.", "Pinocchio worked to care for his father. He also helped the Fairy when she needed him. One morning he woke up a real boy."],
  }, cutCaptions: {
    3: {rescue: "Pinocchio lied, and woodpeckers fixed his nose after it grew. Later he found his father inside a shark and rescued him."},
    4: {rescue: "A huge shark swallowed Pinocchio. Inside it, he found Geppetto. He carried his father out, and a tuna helped them reach the shore."},
  }},
  "aladdin": {title: "Aladdin and the Magic Lamp", sourceLabel: "One Thousand and One Nights",
    cutCaptions: {"3": {"cave": "The ring spirit helped Aladdin escape the cave. With help from the lamp spirit, Aladdin married the princess.", "recover": "The magician stole the lamp and sent the princess and palace far away. The ring spirit took Aladdin to her, and they got the lamp back."}, "4": {"trade": "Aladdin married the princess. The magician tricked her out of the lamp and sent her and the palace far away."}}, scenes: {
      cave: ["Aladdin reaches for an old lamp in a cave.", "The magician tricked and trapped Aladdin in a cave. The ring spirit helped him get out with the lamp."],
      spirit: ["A spirit appears as Aladdin's mother rubs the lamp.", "A spirit appeared when Aladdin's mother rubbed the lamp. It granted Aladdin's wishes."],
      trade: ["The princess's attendant trades the old lamp for a new one.", "The magician tricked the princess out of the old lamp. He used its spirit to carry her and the palace far away."],
      recover: ["Aladdin takes back the lamp beside the princess.", "Aladdin asked the ring spirit to take him to the princess. Together they got the lamp back."],
      return: ["The lamp spirit carries the palace home. Aladdin and the princess wave from a window.", "The lamp spirit brought the palace and princess back home. She and Aladdin were overjoyed."],
    }},
  "thumbelina": {title: "Thumbelina", sourceLabel: "Andersen",
    cutCaptions: {"3": {"nurse": "Thumbelina escaped the toad and stayed with a field mouse. There she cared for a weak swallow.", "flower": "Thumbelina did not want to marry the mole and flew away with the swallow. In a warm land she met a prince and chose to marry him."}, "4": {"nurse": "Thumbelina escaped the toad and stayed with a field mouse. There she cared for a weak swallow."}}, scenes: {
      birth: ["A tiny girl sits in a red flower.", "A woman planted a seed. When the flower opened, there was a girl no bigger than a thumb inside."],
      pad: ["Thumbelina sits on a leaf while fish nibble through the stem.", "A toad took Thumbelina away. Fish nibbled through the leaf stem, and Thumbelina floated free."],
      nurse: ["Thumbelina covers a swallow that is lying down.", "When it got cold, a field mouse took her in. She found a weak swallow and nursed it back to health."],
      fly: ["Thumbelina flies on the swallow's back.", "The field mouse wanted her to marry a mole. Thumbelina did not want to, so she flew away with the swallow."],
      flower: ["Thumbelina stands next to a tiny prince in a flower.", "In a warm land, Thumbelina met a prince in a white flower. He asked her to marry him, and she said yes."],
    }},
  "little-mermaid": {
    "title": "The Little Mermaid",
    "cutCaptions": {
      "3": {
        "shore": "The mermaid traded her voice for a potion that made her human. She met the prince, but he married another princess.",
        "air": "The little mermaid spared the prince and went into the sea. At sunrise she dissolved into foam and joined the spirits of the air."
      },
      "4": {
        "shore": "The little mermaid longed to live among humans. She traded her voice for a potion that gave her legs, and she met the prince again."
      }
    },
    "scenes": {
      "rescue": [
        "The little mermaid holds up the prince in the waves.",
        "On her first visit to the surface, the little mermaid rescued a prince who fell from his ship in a storm."
      ],
      "bargain": [
        "A sea witch offers the little mermaid a potion.",
        "The little mermaid dreamed of the human world and of having a soul. She traded her voice to the sea witch for a potion that would give her legs."
      ],
      "shore": [
        "With human legs, the little mermaid meets the prince on the shore.",
        "The potion gave her legs, and she met the prince on the shore. He did not know who had rescued him."
      ],
      "choice": [
        "The little mermaid looks out to sea from a ship. The prince and his bride are behind her.",
        "The prince married another princess. The little mermaid could have become a mermaid again by hurting him, but she would not do it. She went into the sea."
      ],
      "air": [
        "The little mermaid rises above the sea foam to join the daughters of the air.",
        "At sunrise the mermaid became foam and joined the spirits of the air. They told her she could earn a soul by doing good."
      ]
    }
  },
  "snow-queen": {
    "title": "The Snow Queen",
    "cutCaptions": {
      "3": {
        "sled": "Shards from a magic mirror entered Kai's eye and heart. The Snow Queen took him away on her sleigh.",
        "tears": "Gerda found Kai in the ice palace. Her tears melted the ice in his heart, and when he cried, the shard washed out of his eye."
      },
      "4": {
        "tears": "Gerda found Kai in the ice palace. Her tears melted the ice in his heart, and when he cried, the shard washed out of his eye."
      }
    },
    "scenes": {
      "shard": [
        "A shard from a broken mirror flies toward a boy's eye.",
        "Kay and Gerda were close friends. One day, pieces of a broken magic mirror got into Kay's eye and heart, and his heart froze."
      ],
      "sled": [
        "The Snow Queen takes Kay away in her sleigh.",
        "Kay tied his sled to a big sleigh. It belonged to the Snow Queen, who took him far away."
      ],
      "search": [
        "Gerda walks through the snow toward an ice palace.",
        "Gerda set out to find Kay. After a long journey, she reached the ice palace."
      ],
      "tears": [
        "Gerda and Kai hold hands and both shed tears.",
        "Gerda's warm tears melted the ice in Kay's heart. Then Kay cried, and his tears washed the shard from his eye. He remembered Gerda."
      ],
      "home": [
        "Kay and Gerda sit together at a window beside blooming roses.",
        "They went home together. Their roses were in bloom, and the two friends sat side by side at the window."
      ]
    }
  },
  tengu:{title:"The Tengu's Cloak of Invisibility",scenes:{
    peek:["A man peers through a hole in a piece of wood. A tengu looks on.","The man pretended he could see far away through a knot-hole in a piece of wood."],
    swap:["The man offers the wood, and the tengu offers a straw cloak and hat.","The tengu wanted the wood, so he gave the man his straw cloak and hat. They made whoever wore them invisible."],
    cup:["A cup appears to float at a shop counter. The man cannot be seen.","The man wore the cloak and hat to a sake shop and drank unseen. While he slept, the straw caught fire and burned up."],
    ash:["Only two eyes float beside a pile of ash and a burnt hat.","He rubbed the ashes on himself. He vanished again, but his eyes were still visible."],
    wash:["A splash of water washes over the man. The people around him look surprised.","People saw a pair of eyes floating and got a fright. They splashed water, the ash washed off, and the man came into view."],
  },cutCaptions:{
    3:{peek:"A man pretended he could see far away through a knot-hole. The tengu traded his magic straw cloak and hat for the wood.",wash:"He rubbed on the ashes until only his eyes showed. People splashed him, washing away the ashes and making him visible again."},
    4:{wash:"He rubbed on the ashes until only his eyes showed. People splashed him, washing away the ashes and making him visible again."},
  }},
  kamo:{title:"Gonbe the Duck Catcher",scenes:{
    bait:["Gonbe holds a cord by a pond and floats a piece of fish on the water.","Gonbe wanted to catch many ducks at once. He tied a piece of fish to a cord and floated it on the pond."],
    line:["Three ducks line up on the pond, connected by a cord. Gonbe holds the end.","The ducks swallowed the fish one after another and got linked by the cord. Gonbe grabbed it."],
    lift:["Gonbe dangles from the cord beneath a flock of flying ducks.","The flock took off all at once. Gonbe held on, and the ducks pulled him up into the sky."],
    quilt:["Monks look up as they stretch out a big quilt.","Gonbe called for help above Mount Koya. The monks spread out a big quilt to catch him."],
    land:["Gonbe lands on the quilt. The monks bump heads, and a spark appears.","As Gonbe caught the ducks one by one, he lost his support. He fell onto the quilt below."],
  },cutCaptions:{
    3:{lift:"The ducks swallowed the fish and became linked by the cord. They took flight, lifting Gonbe, who called for help.",land:"The monks spread out a quilt. As Gonbe caught the ducks one by one, the cord slackened and he fell onto the quilt."},
    4:{lift:"The ducks swallowed the fish one after another and got linked by the cord. They took off all at once, lifting Gonbe into the sky."},
  }},
  "hamelin": {"title": "The Pied Piper of Hamelin", "sourceLabel": "Browning", "scenes": {"rats": ["Rats crowd around the bread. The mayor looks worried.", "Hamelin was overrun with rats, and the people did not know what to do."], "promise": ["The mayor holds out a money bag to the piper.", "The piper said he could get rid of the rats. The mayor promised to pay him."], "river": ["The piper plays by the river. Rats follow him into the water.", "When the piper played his pipe, the rats followed him into the river."], "refuse": ["The mayor pulls the bag back and turns away.", "Once the rats were gone, the mayor would not pay what he had promised."], "hill": ["The piper leads children into the hillside. One child is left outside.", "When he played again, the children followed him into the mountain. It closed behind them, leaving only one child who could not keep up."]}, "cutCaptions": {"3": {"river": "The mayor promised a reward for getting rid of the rats. When the man played his pipe, the rats followed him into the river.", "hill": "The mayor broke his promise, so the piper played again. The children followed him, and the mountain closed behind them."}, "4": {"river": "The mayor promised a reward for getting rid of the rats. When the man played his pipe, the rats followed him into the river."}}},
  "swan-lake": {"title": "Swan Lake", "sourceLabel": "1895 Ballet", "scenes": {"swan": ["A prince watches a crowned swan at the lake.", "The prince followed a flock of swans to the lake."], "promise": ["The prince and a princess in white take each other's hands by the lake.", "A spell made Princess Odette a swan by day. The prince promised that she was the only one he would ever love."], "trick": ["The prince takes Odile's hand while a white swan is at the window.", "The prince mistook Odile for Odette. He realized his mistake after promising to marry her."], "forgive": ["Back at the lake, the prince kneels before Odette.", "The prince went back to the lake and begged Odette to forgive him. They decided to stay together to the end."], "beyond": ["The prince and Odette stand together among the clouds.", "They died in the lake, and the spell was broken. In the ballet's final scene, they are together again beyond death."]}, "cutCaptions": {"3": {"promise": "At the lake the prince met Odette, who became a swan by day. He promised to love only her.", "beyond": "The prince apologized, and together they died in the lake. The spell broke, and they were reunited."}, "4": {"promise": "At the lake the prince met Odette, who became a swan by day. He promised to love only her."}}},
  "pancake": {"title": "The Runaway Pancake", "sourceLabel": "Norwegian folktale", "scenes": {"pan": ["A mother cooks a pancake in a frying pan. Children watch.", "The mother was cooking a pancake for her hungry children."], "escape": ["The pancake rolls out the door.", "The pancake did not want to be eaten. It jumped out of the pan and rolled outside."], "hen": ["The pancake rolls past a hen.", "The pancake met a hen and other birds. They didn't catch it, and it kept rolling."], "brook": ["The pancake stops by a stream. The pig holds out its snout.", "The pancake could not cross the stream. The pig offered to carry it on its snout."], "gulp": ["The pig gulps up the pancake from its snout.", "The pancake climbed onto the pig's snout. The pig swallowed it in one gulp."]}, "cutCaptions": {"3": {"escape": "The mother made a pancake for her children. But the pancake jumped out of the pan and rolled outside.", "brook": "The pancake got away from the animals, but a brook stopped it. A pig offered to carry it across on his snout."}, "4": {"escape": "The mother made a pancake for her children. But the pancake jumped out of the pan and rolled outside."}}},
  "north-wind-cloth": {"title": "The North Wind's Tablecloth", "sourceLabel": "Norwegian folktale", "scenes": {"flour": ["The North Wind blows flour from the boy's scoop.", "The North Wind blew away the flour for the boy's meal. The boy went to ask for it back."], "cloth": ["Bread and fruit appear on a tablecloth.", "The North Wind gave him a tablecloth that could make food instead. At an inn on his way home, he spread it out, and a meal appeared."], "swap": ["While the boy sleeps, the woman who runs the inn swaps his tablecloth.", "While he slept, the woman at the inn swapped the cloth for an ordinary one. At home, it made no food."], "stick": ["The stick moves by itself. The innkeeper has the tablecloth and the sheep beside him.", "The innkeeper also took the ram that made coins. When the North Wind's stick came to life, the innkeeper gave both gifts back."], "home": ["The boy brings the tablecloth, the stick and the ram home to his mother.", "The boy brought the cloth and the ram he had got back home to his mother, along with the stick."]}, "cutCaptions": {"3": {"cloth": "The North Wind gave the boy a cloth that made food. The woman at the inn swapped it for an ordinary one while he slept.", "home": "The innkeeper took the ram that made coins, too. When the North Wind's stick came to life, the innkeeper gave both gifts back, and the boy went home."}, "4": {"home": "The innkeeper took the ram that made coins, too. When the North Wind's stick came to life, the innkeeper gave both gifts back, and the boy went home."}}},
  "yuki-onna": {title:"Yuki-onna, the Snow Woman", cutCaptions:{
    3: {
      secret:"On a stormy night, the Snow Woman told Minokichi never to tell anyone he had seen her.",
      mist:"Minokichi told his wife he had seen the Snow Woman. O-Yuki said, That was me. Take care of our children, and turned to mist.",
    },
    4: {secret:"On a stormy night, the Snow Woman told Minokichi never to tell anyone he had seen her."},
  }, scenes:{
    shelter:["Two men take shelter in a hut as snow falls outside.", "A snowstorm drove Minokichi and Mosaku into a small hut to take shelter."],
    secret:["The Snow Woman, dressed in white, puts a finger to her lips.", "The Snow Woman told Minokichi never to tell anyone he had seen her."],
    family:["Minokichi and O-Yuki sit happily with their children.", "Later, Minokichi met O-Yuki. They got married, had children, and lived together."],
    tell:["By the light of a lamp, Minokichi speaks to O-Yuki as she sews.", "One night, Minokichi told O-Yuki he had seen the Snow Woman."],
    mist:["O-Yuki fades into white mist beside her two sleeping children.", "'I was the Snow Woman,' said O-Yuki. 'Take good care of our children.' She turned into mist and vanished."],
  }},
  "tiger-persimmon": {title:"The Tiger and the Dried Persimmon", cutCaptions:{
    3: {quiet:"The baby kept crying even when Mother said a tiger was coming, but stopped for a dried persimmon. Tiger heard this. It must be scarier than me, he thought.", flee:"A thief mistook Tiger for a cow and jumped on his back. Tiger thought it was the dried persimmon and ran away."},
    4: {quiet:"The baby kept crying even when Mother said a tiger was coming, but stopped for a dried persimmon. Tiger heard this. It must be scarier than me, he thought."},
  }, scenes:{
    prowl:["Tiger creeps up to the window of a house.", "A hungry tiger crept up to a house."],
    cry:["A mother holds her crying baby.", "The baby kept crying. Even when Mother said a tiger was coming, the baby wouldn't stop."],
    quiet:["The mother offers a dried persimmon. The baby smiles.", "A dried persimmon made the baby stop crying. Tiger heard this and thought the persimmon must be scarier than him."],
    rider:["A man dressed in blue sits on Tiger's back.", "In the dark, a thief mistook Tiger for a cow and jumped on his back."],
    flee:["Tiger races away in fright with the man on his back.", "Tiger thought a dried persimmon had jumped on his back. He was so scared he ran away."],
  }},
  "ikkyu-bridge": {title: "Ikkyu and the Bridge Sign", scenes: {
    approach: ["Ikkyu and his teacher walk toward a wooden bridge over a stream.", "Ikkyu and his teacher were invited to a house. A wooden bridge led to the front gate."],
    sign: ["Ikkyu and his teacher stop to look at a sign beside the bridge.", "A sign said not to cross this hashi. His teacher thought it meant the bridge and did not know what to do."],
    middle: ["Ikkyu and his teacher walk down the middle of the bridge.", "Ikkyu said they could walk down the middle. He crossed there, and his teacher followed."],
    host: ["The surprised host talks to Ikkyu and his teacher at the far end of the bridge.", "The host was surprised. He asked why they had crossed when they could see his sign."],
    answer: ["Ikkyu points to the middle of the bridge. The host and the teacher listen.", "Ikkyu explained that hashi can also mean edge. They had not walked along the edges: they had crossed down the middle. The host was amazed."],
  }, cutCaptions: {
    3: {sign: "Ikkyu and his teacher were invited to a house. A bridge led there, but a sign said not to cross this hashi. His teacher thought the sign meant the bridge."},
    4: {sign: "Ikkyu and his teacher were invited to a house. A bridge led there, but a sign said not to cross this hashi. His teacher thought the sign meant the bridge."},
  }},
  "pear-immortal": {title: "The Pear Seller and the Immortal", sourceLabel: "Strange Tales from a Chinese Studio", scenes: {
    ask: ["A traveler in blue holds out his hand beside a cart full of pears.", "At the market, a traveling Taoist asked for just one pear. The pear seller refused to give him any."],
    buy: ["Another person hands the traveler one pear.", "A shop worker bought a pear and gave it to the traveler, who thanked him."],
    plant: ["The traveler pours water onto the ground. A little shoot comes up.", "The traveler ate the pear, planted a seed and poured hot water on it. A shoot came up right away."],
    give: ["The traveler gives away a pear beside a tree full of pears.", "The shoot quickly grew into a tree full of pears. The traveler handed the pears out to the people who had gathered."],
    empty: ["The seller looks at his empty cart. A wooden shaft lies nearby.", "The pears were gone and the cart shaft was broken. The seller realized both the pears and the tree had come from his cart."],
  }, cutCaptions: {
    3: {give: "He poured hot water over the seed of the pear he received, and a tree grew at once. He shared its pears with everyone."},
    4: {plant: "A shop worker bought a pear for the traveler. He ate it, planted a seed and poured hot water on it."},
  }},
  "sun-wukong": {title: "Sun Wukong, the Monkey King", sourceLabel: "Journey to the West", scenes: {
    stone: ["A little monkey peers out between two pieces of stone.", "A monkey was born from a magical stone. He became king of the monkeys. During his training, his teacher named him Sun Wukong."],
    staff: ["A monkey holds a long staff underwater. A dragon king stands nearby.", "In the Dragon King's underwater palace, Wukong found a magic staff that could grow bigger or smaller."],
    heaven: ["Wukong raises his staff in front of the gate, startling a heavenly official.", "Wukong went to Heaven. He was not happy with the duties they gave him, and he caused a great uproar."],
    mountain: ["The monkey's head peeks out from under a mountain shaped like a hand.", "Wukong could not leap out of the Buddha's palm. The hand turned into a mountain, trapping him beneath it."],
    journey: ["The monkey and a monk in red robes walk side by side.", "Much later, the monk Tripitaka removed a seal from the mountain and freed Wukong. Wukong became his pupil, and they set out to seek sacred writings."],
  }, cutCaptions: {
    3: {mountain: "Wukong got a magic staff and caused trouble in heaven. The Buddha's hand became a mountain and trapped him underneath."},
    5: {mountain: "The Buddha challenged Wukong to leap out of his palm. He could not, and the hand became a mountain that held him underneath."},
  }},
  "blue-bird": {
    "title": "The Blue Bird",
    "cutCaptions": {
      "3": {
        "home": "They searched but could not bring a blue bird home. Their own dove looked blue, and they gave it to the sick child."
      },
      "4": {
        "home": "The birds of the night palace could not live in daylight. Back home, their dove looked blue, and they gave it to the sick child."
      }
    },
    "scenes": {
      "fairy": [
        "A fairy in the form of an old woman offers two children a green hat.",
        "A fairy asked Tyltyl and Mytyl to find the Blue Bird for a sick girl. She gave Tyltyl a magic hat, and the two children set out."
      ],
      "memory": [
        "Tyltyl and Mytyl see a blue bird beside their grandparents.",
        "In the Land of Memory, they saw their grandparents. The grandparents gave them a bird that looked blue, but it turned black when the children left."
      ],
      "night": [
        "Tyltyl and Mytyl see blue birds flying at the Palace of Night.",
        "They found many blue birds in the Palace of Night. They caught some, but those birds could not live in the sunlight."
      ],
      "home": [
        "Tyltyl and Mytyl look at their blue dove in its cage at home.",
        "They could not bring a blue bird home. Their own dove looked blue, so they gave it to the sick child."
      ],
      "flight": [
        "The Blue Bird flies out in front of Tyltyl and the girl.",
        "The girl got well after receiving the bird. When Tyltyl tried to take it from her hands, the bird slipped away and flew out."
      ]
    }
  },
  "seven-stars": {
    "title": "The Seven Stars",
    "cutCaptions": {
      "3": {
        "stars": "Her mother gave her the water, and the ladle turned gold. When she shared with a traveler, seven stars rose into the sky."
      },
      "4": {
        "stars": "When she shared the water with a traveler, seven jewels flew out of the ladle. In the sky they became stars shaped like a ladle."
      }
    },
    "scenes": {
      "water": [
        "A girl finds water in a wooden dipper.",
        "A girl went to look for water for her sick mother and fell asleep. When she woke, water filled her wooden ladle."
      ],
      "dog": [
        "A little dog drinks from the girl's palm. A silver dipper is beside them.",
        "On her way home, the girl tripped over a little dog. When she shared some water with the dog, her wooden dipper turned to silver."
      ],
      "mother": [
        "The mother gives the girl a gold dipper from her bed.",
        "The girl offered the water to her mother. Her mother told her to drink it instead and handed it back. The silver dipper turned to gold."
      ],
      "traveler": [
        "The girl offers a gold dipper to a traveler.",
        "Just as the girl was about to drink, a traveler asked for water. She gave it to him instead."
      ],
      "stars": [
        "The girl looks up at seven stars in the shape of a dipper.",
        "Fresh water poured from the dipper and seven jewels flew out. They rose into the sky and became seven stars in the shape of a dipper."
      ]
    }
  },
  maya:{title:"Maya the Bee",sourceLabel:"Bonsels",scenes:{
    leave:["Maya the little honeybee flies from the hive entrance.","On her first day of flying, Maya left the hive to see the world."],
    dragonfly:["Maya flies beside a dragonfly by the water.","Maya met all kinds of insects. By the water she got to know a dragonfly."],
    prison:["Maya is inside a hornets' nest. A large hornet is outside.","The hornets caught Maya. She overheard their plan to attack her hive at dawn."],
    escape:["Maya flies from the hornets' nest as the guard steps aside.","The guard said he wanted to see his old friend, the dragonfly, and meant her no harm. Maya told him where she lived, and he kept his promise to let Maya go."],
    queen:["Maya talks to the queen bee at the hive.","Maya warned the queen, and the bees defended the hive. The queen thanked Maya and kept her by her side."],
  },cutCaptions:{
    3:{prison:"Maya met a dragonfly on her journey. Later the hornets caught her, and she overheard their plan to attack her hive.",queen:"Maya got away and warned the queen that the hornets were coming. The bees defended their hive, and the queen thanked her."},
    4:{queen:"Maya got away and warned the queen that the hornets were coming. The bees defended their hive, and the queen thanked her."},
  }},
};
