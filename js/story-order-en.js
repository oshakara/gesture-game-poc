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
    strangers: ["Taro holds a box tied with red string and talks to people on the beach.", "Back on the beach, Taro looked around. He didn't know anyone."],
    shore: ["A man in blue reaches toward a small turtle on the beach.", "Urashima Taro helped a turtle get back to the sea."],
    ride: ["A man rides a large turtle under the sea.", "Taro rode on the turtle's back under the sea."],
    gift: ["At a gate under the sea, a woman gives a man a box tied with red string.", "At the sea palace, Taro met Princess Otohime. She gave him a box when he left."],
    smoke: ["White smoke rises from an open box in front of an old man.", "Back on the beach, Taro opened the box. White smoke rose, and Taro became an old man."],
  }, cutCaptions: {3: {gift: "The turtle carried Taro to the sea palace. Princess Otohime gave him a box when he left."}}},
  kasa: {title: "Hats for the Jizo Statues", scenes: {
    market: ["An old man sets out straw hats in a snowy town.", "An old man went to town to sell straw hats, but he didn't sell any."],
    snow: ["An old man finds statues covered in snow.", "On his way home, the old man found Jizo statues covered in snow."],
    hats: ["An old man puts straw hats on the statues.", "The old man gave the Jizo statues his hats."],
    sled: ["At night, statues pull a sled full of gifts.", "That night, the Jizo statues brought gifts on a sled."],
    mochi: ["An old couple finds rice cakes at their door.", "The couple was happy to find rice cakes and rice at their door."],
  }, cutCaptions: {3: {hats: "An old man found Jizo statues in the snow. They looked cold, so he gave them his hats."}}},
  tortoise: {title: "The Tortoise and the Hare", sourceLabel: "Aesop", scenes: {
    near: ["The tortoise nears the finish ribbon. The hare is behind.", "The hare woke and ran, but the tortoise was already close to the finish."],
    start: ["The hare and tortoise line up to race. A fox stands nearby.", "The hare and the tortoise decided to race to see who was faster."],
    lead: ["The hare runs ahead of the tortoise.", "The race began. The hare quickly ran ahead."],
    nap: ["The hare sleeps under a tree as the tortoise passes.", "While the hare slept under a tree, the tortoise passed him."],
    finish: ["The tortoise is past the broken ribbon. The hare is still behind.", "The tortoise finished first. The hare got there later."],
  }, cutCaptions: {3: {nap: "The hare ran ahead, then slept under a tree. While he slept, the tortoise passed him."}}},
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
    invitation: ["A girl holds a broom. Two dressed-up sisters leave with a letter.", "There was a ball at the palace. The sisters went, but Cinderella stayed home."],
    carriage: ["A fairy turns a pumpkin into a carriage as a girl watches.", "A fairy turned a pumpkin into a carriage. Cinderella rode it to the palace."],
    dance: ["A girl in a dress dances with a prince.", "Cinderella danced with the prince at the palace."],
    stairs: ["A girl runs downstairs, leaving a glass slipper behind.", "The clock struck twelve. Cinderella hurried home and dropped a glass slipper."],
    fit: ["A girl tries on a glass slipper at home.", "The glass slipper fit Cinderella perfectly."],
  }, cutCaptions: {3: {stairs: "After Cinderella danced with the prince, the clock struck twelve. She dropped a glass slipper as she hurried home."}}},
  "snow-white": {title: "Snow White", scenes: {
    cottage: ["A princess carrying a bundle reaches a cottage and is welcomed inside.", "Snow White found a cottage in the woods and lived with seven dwarfs."],
    apple: ["At a cottage window, a princess takes a red apple from an old woman.", "The queen dressed as an old woman and gave Snow White a poisoned apple."],
    rest: ["A princess lies with her eyes closed in a glass box. The dwarfs are nearby.", "Snow White ate the apple and lay still, as if asleep. The dwarfs laid her in a glass box."],
    kiss: ["A prince kisses the sleeping princess on her forehead.", "A prince came and kissed Snow White on the forehead as she slept."],
    wake: ["The prince kisses her forehead. She opens her eyes, sits up and smiles.", "When the prince kissed her on the forehead, Snow White woke up."],
  }, cutCaptions: {
    3: {apple: "Snow White was in her cottage when the queen, dressed as an old woman, gave her a poisoned apple."},
    5: {wake: "Just then, Snow White opened her eyes and smiled."},
  }},
  issun: {title: "The One-Inch Boy", scenes: {
    encounter: ["An oni with a mallet blocks the path of a princess and a tiny boy.", "On their way, an oni with a mallet blocked their path."],
    bowl: ["A tiny boy paddles a bowl down the river with chopsticks.", "The tiny boy set out for the capital in a bowl for a boat."],
    princess: ["A tiny boy bows to a princess.", "In the capital, the boy met a princess and they went out together."],
    mallet: ["An oni runs away. A mallet lies by the princess and tiny boy.", "The boy protected the princess. The oni ran away and left a magic mallet behind."],
    grown: ["The princess swings a mallet. The boy beside her has grown taller.", "The princess swung the mallet, and the boy grew much taller."],
  }, cutCaptions: {3: {mallet: "In the capital, the boy met a princess. He protected her from an oni who ran away and left a magic mallet."}}},
  kobutori: {title: "The Old Man and the Lump", scenes: {
    wood: ["An old man with a lump on his cheek chops wood in the mountains.", "An old man with a lump on his cheek went to chop wood. When it started to rain, he rested under a tree."],
    dance: ["An old man in blue dances in front of an ogre playing a drum.", "That night, the old man heard the ogre's drum and danced for joy."],
    remove: ["The ogre holds the lump it took. The old man in blue touches his cheek.", "The ogre liked the dance. It took the lump so the old man would come back."],
    try: ["An old man in purple struggles to dance in front of an ogre.", "The next night, the old man's neighbor came to have his lump taken away too. But he was too scared to dance well."],
    double: ["The old man in purple looks surprised. He has a lump on each cheek.", "The ogre put the first man's lump on the neighbor's cheek. Now he had two lumps."],
  }, cutCaptions: {
    3: {double: "The neighbor went to the ogre to have his lump taken away too. He couldn't dance, so the ogre gave him a second lump instead."},
  }},
  hanasaka: {title: "The Blossom Maker", cutCaptions: {
    3: { dog: "The dog showed the old man where to dig. He dug there and found gold coins.", ash: "The neighbor burned the mortar the old man had used to make rice cakes. The old man scattered the ashes on a bare tree." },
    4: { ash: "The neighbor burned the mortar the old man had used to make rice cakes. The old man scattered the ashes on a bare tree." },
  }, scenes: {
    dog: ["A white dog scratches the ground with its paws. An old man looks over.", "The dog showed the old man where to dig."],
    treasure: ["Beside an old man, gold coins shine in a hole.", "The old man dug there and found gold coins in the ground."],
    mortar: ["An old man holds up a mallet beside a big bowl of white rice cakes.", "The old man pounded rice with a wooden mortar and mallet to make rice cakes."],
    ash: ["An old man scatters ashes on a tree with no leaves.", "The neighbor burned the wooden mortar. The old man scattered the ashes on a bare tree."],
    bloom: ["An old man smiles beside a tree covered with pink blossoms.", "The dead tree filled with cherry blossoms."],
  }},
  kintaro: {title: "Kintaro", cutCaptions: {
    3: { bridge: "There was no bridge. Kintaro knocked down a big tree so everyone could cross the river." },
    5: { depart: "Kintaro set off for the capital with the samurai." },
  }, scenes: {
    sumo: ["A boy in red and a bear smile as they wrestle.", "Kintaro lived on Mount Ashigara. He was very strong and loved to wrestle with a bear."],
    bank: ["A boy and a bear stop beside a river. There is no bridge.", "They came to a river but couldn't get across. There was no bridge."],
    bridge: ["A bear crosses a log over the river. The boy is nearby.", "Kintaro knocked down a big tree to make a bridge across the river."],
    invite: ["A grown-up in blue holds out a hand to a boy.", "A samurai saw Kintaro make the bridge and invited him to the capital."],
    depart: ["A boy carrying a bundle walks through a gate with a grown-up in blue.", "A samurai invited the strong boy to the capital, and Kintaro set off."],
  }},
  kaguya: {title: "Princess Kaguya", scenes: {
    find: ["An old man sees a tiny baby inside a glowing bamboo stalk.", "An old man found a tiny baby girl inside a glowing bamboo stalk."],
    grow: ["A girl in a pink kimono stands between the old man and the old woman.", "The old man and woman raised the girl. She grew up quickly, and they called her Princess Kaguya."],
    moon: ["Princess Kaguya sits with the old couple. A full moon shines in the sky.", "One night, Princess Kaguya told them, 'I have to go back to the moon.'"],
    arrive: ["Two people come on a cloud and hold out a white robe to Princess Kaguya.", "People came from the moon to take Princess Kaguya home. They gave her a white robe called a hagoromo."],
    return: ["Princess Kaguya wears the white robe and rides in a carriage on a cloud toward the moon.", "Princess Kaguya said goodbye to the old couple and went back to the moon."],
  }, cutCaptions: {
    3: {return: "Princess Kaguya came from the moon. People came for her, and she went back with them."},
    4: {return: "People came from the moon to take Princess Kaguya home. She went back with them."},
  }},
  "three-pigs": {
    "title": "The Three Little Pigs",
    "scenes": {
      "straw": [
        "A pig in a yellow scarf bundles straw to build a house.",
        "The three little pigs each decided to build a house. The first pig built with straw."
      ],
      "wood": [
        "A pig in green builds with wooden boards. A pig carrying straw comes over.",
        "The wolf blew down the straw house. The first pig ran to the second pig's wooden house."
      ],
      "blow": [
        "A wolf blows. Boards fly as two pigs run away.",
        "The wolf blew down the wooden house too. The two pigs ran away together."
      ],
      "brick": [
        "A wolf blows at a brick house, but the house stands firm.",
        "The pigs ran into the third pig's brick house. The wolf blew, but the house didn't budge."
      ],
      "safe": [
        "Inside a brick house, the three pigs smile and hug.",
        "The two pigs ran into the brick house. The wolf couldn't blow it down, and all three pigs were safe."
      ]
    },
    "cutCaptions": {
      "3": {
        "blow": "The wolf blew down the straw house. The first pig ran to the wooden house, but the wolf blew that one down too."
      },
      "5": {
        "safe": "The wolf gave up and went home. The three pigs were glad to be safe. They hugged inside the brick house."
      }
    }
  },
  turnip: {title: "The Giant Turnip", scenes: {
    plant: ["An old man waters a turnip seedling with a watering can.", "An old man planted a turnip seed and watered it. The turnip grew bigger and bigger."],
    solo: ["An old man pulls a giant turnip on his own. It is still in the ground.", "The old man pulled the turnip by himself, but it would not come out."],
    team: ["A grandchild pulls the old woman. She pulls the old man, and he pulls the turnip.", "The old woman and their grandchild joined in. They pulled and pulled, but the turnip still would not come out."],
    mouse: ["A little mouse joins the line behind the dog and cat. The turnip is still in the ground.", "The grandchild called the dog. The dog called the cat, and the cat called the mouse. The mouse joined the end of the line."],
    out: ["The giant turnip is out, with its root showing. There is a hole in the ground.", "At last the dog, cat and mouse joined the line. Out popped the turnip!"],
  }, cutCaptions: {3: {team: "The old man could not pull the turnip out alone. The old woman and their grandchild helped, but it still would not come out."}, 5: {out: "They pulled and pulled. At last, out popped the turnip!"}}},
  omusubi: {title: "The Rolling Rice Ball", scenes: {
    roll: ["An old man's rice ball rolls downhill toward a hole.", "An old man was about to eat lunch when his rice ball rolled down the hill and fell into a hole."],
    down: ["An old man slides into a hole. A mouse is below.", "He heard singing from the hole. When he peered in, he tumbled inside too."],
    welcome: ["One mouse holds a rice ball and the others dance. The old man watches nearby.", "Down in the hole, the mice sang and danced to welcome the old man."],
    gift: ["A mouse gives the old man a little mallet with a purple cord.", "The mice gave the old man a magic mallet to thank him for the rice ball."],
    home: ["An old man shakes a mallet. Rice and gold coins come out. An old woman stands beside him.", "At home, he shook the mallet. Rice and gold coins came out. They were both delighted."],
  }, cutCaptions: {3: {welcome: "The old man went into the hole and found some mice. They gave him a mallet to thank him for the rice ball."}, 4: {welcome: "The old man went into the hole and found some mice. They welcomed him by singing and dancing."}}},
};
