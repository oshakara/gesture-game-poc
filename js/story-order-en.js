// English copy for the published cuts. Layout, assets and identity are shared
// with the Japanese stories. Scene pairs are [description, narration].
const STORY_ORDER_EN = {
  peach: {title: "Momotaro", scenes: {
    river: ["An old woman sees a big peach in the river.", "An old woman picked up a big peach floating down the river."],
    home: ["A baby comes out of the peach.", "A baby came out of the peach. The couple named him Momotaro."],
    trip: ["A boy walks away from home with a bundle.", "The couple waved goodbye as Momotaro set off for Oni Island."],
    friends: ["A boy gives dumplings to a dog, a monkey and a pheasant.", "Momotaro shared his dumplings with a dog, a monkey and a pheasant. They became friends."],
    return: ["A boy shows the old couple a chest of treasure.", "Momotaro came home from Oni Island with treasure."],
  }, cutCaptions: {5: {return: "Momotaro went to Oni Island with his friends. He came home with treasure."}}},
  bremen: {title: "The Bremen Town Musicians", sourceLabel: "Grimm", scenes: {
    meet: ["A donkey meets a dog on the road.", "On his way to Bremen, a donkey met a dog."],
    walk: ["A donkey, a dog, a cat and a rooster walk toward a house.", "The donkey, dog, cat and rooster walked together and found a house."],
    stack: ["Four animals stand on each other outside a window.", "The four animals climbed on top of each other and made noise all at once."],
    flee: ["People are startled by a shadow in the window and run away.", "The sounds of the animals scared the robbers away."],
    meal: ["Four animals eat bread and fruit inside the house.", "The house was empty. The four animals went inside and ate."],
  }, cutCaptions: {5: {walk: "A cat and a rooster joined them. The four friends found a house with a light on."}}},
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
    door: ["Little Red reaches toward a person in a green hat at the door.", "Little Red asked the hunter who came in to help her."],
    basket: ["A mother gives Little Red a basket.", "Little Red's mother gave her a basket to take to Grandma."],
    flowers: ["Little Red picks flowers as a wolf walks away.", "Little Red met a wolf in the woods, then left the path to pick flowers."],
    bed: ["A wolf in a nightcap lies in bed in front of Little Red.", "At the house, Little Red found a wolf in bed pretending to be Grandma."],
    hug: ["Little Red hugs Grandma. The hunter is beside them.", "The hunter helped, and Little Red and Grandma were safe together."],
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
  northwind: {title: "The North Wind and the Sun", sourceLabel: "Aesop", scenes: {
    challenge: ["The North Wind and the Sun face each other. A traveler in a cloak walks below.", "The North Wind and the Sun wanted to see who was stronger. Whoever got the traveler to take off his cloak would win."],
    gust: ["The North Wind blows hard. The traveler holds his cloak tight with both hands.", "The harder the North Wind blew, the tighter the traveler held his cloak."],
    warmth: ["The Sun shines. The traveler loosens the clasp but still wears his cloak.", "Then it was the Sun's turn. As it grew warmer, the traveler opened his cloak."],
    off: ["The traveler has taken off his cloak and holds it in one hand. The Sun shines.", "It grew warmer still, and the traveler took off his cloak himself."],
    concede: ["The North Wind turns toward the Sun. Below them, the traveler walks away carrying his cloak.", "'You win,' said the North Wind. The Sun's warmth had done what the strong wind could not."],
  }, cutCaptions: {
    3: {off: "The Sun warmed the traveler, who took off his cloak himself. The Sun won."},
    4: {off: "Once he was warm, the traveler took off his cloak himself. The Sun won."},
  }},
  "ant-grasshopper": {title: "The Ants and the Grasshopper", sourceLabel: "Aesop",
    cutCaptions: {3: {ask: "In late autumn, the ants spread out the grain they had gathered to dry. The grasshopper had not gathered any food. Now he was hungry. The grasshopper asked the ants to share some food." }, 4: {ask: "The grasshopper had not gathered any food. Now he was hungry. The grasshopper asked the ants to share some food." }},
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
    choice:["Two baskets sit beside the sparrow. The old man rests a hand on the smaller one.", "The sparrow brought out two baskets. The old man chose the lighter one."],
    treasure:["The old couple see coins and jewels inside a small basket.", "They opened the basket at home. It was full of treasure."],
    monsters:["Little monsters pop out of the old woman's big basket.", "The old woman took the heavier basket. When she opened it, monsters jumped out and gave her a fright."],
  }},
  "jack-beanstalk": {title: "Jack and the Beanstalk", sourceLabel: "Jacobs", scenes: {
    trade: ["A man offers Jack beans while Jack holds a cow's lead.", "Jack set out to sell his cow, but he traded it for magic beans. His mother threw the beans out of the window."],
    climb: ["Jack climbs a thick green beanstalk into the clouds.", "By morning the beanstalk reached the sky. Jack climbed it and found a giant's house above the clouds."],
    hen: ["Jack carries a hen. A golden egg is beside her.", "Jack carried away some gold while the giant slept. When he went back, he brought home a hen that laid golden eggs."],
    harp: ["Jack runs with a golden harp while the giant chases him.", "When Jack took the golden harp, it called out. The giant woke up and chased him."],
    cut: ["Jack takes an axe to the beanstalk. His mother is nearby.", "Jack climbed down first and cut the beanstalk. The giant fell and could not follow. Jack and his mother lived in comfort."],
  }, cutCaptions: {3: {harp: "The beanstalk grew to the sky. Jack climbed it and found a giant's house. When he took a golden harp, it called out and the giant chased him."}}},
  "elves-shoemaker": {title: "The Elves and the Shoemaker", sourceLabel: "Grimm", scenes: {
    leather: ["A shoemaker cuts a piece of leather on his worktable.", "A poor shoemaker had just enough leather for one pair. He cut it, left it on his table, and went to bed."],
    shoes: ["A pair of shoes sits on a worktable. A customer offers coins.", "In the morning the shoes were already made. A customer paid well for them, so the shoemaker could buy more leather."],
    watch: ["The shoemaker and his wife peep out. Two elves make shoes at the worktable.", "Morning after morning, the shoes were made. One night the couple hid and watched. Two little elves were making the shoes."],
    gifts: ["The couple lays tiny clothes and shoes on the table.", "To thank the elves, the shoemaker's wife made them clothes. The shoemaker made them shoes. They left the gifts on the table."],
    dance: ["Two elves in bright new clothes dance with delight.", "The elves found the gifts, put them on, and danced away. The shoemaker and his wife did well from then on."],
  }, cutCaptions: {
    3: {
      watch: "In the morning the shoes were made, and they sold well. One night the couple hid and watched. Two little elves were making the shoes.",
      dance: "The couple made clothes and shoes to thank the elves. The elves put them on and danced away. The shoemaker and his wife did well from then on.",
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
    3: {troll: "The two smaller goats got past by telling the troll a bigger goat was coming. The biggest goat knocked the troll into the stream with his horns."},
    4: {small: "The smallest goat told the troll to wait for the next, bigger goat. The middle goat said the same, and the troll let both of them cross."},
  }},
  "seven-kids": {title: "The Wolf and the Seven Little Kids", sourceLabel: "Grimm", scenes: {
    leave: ["A mother goat with a basket waves to the little goats.", "The mother goat warned her seven kids to watch out for the wolf while she was away."],
    "dark-paw": ["A wolf shows a dark paw. The little goats keep the door closed.", "The wolf pretended to be their mother. The kids knew his rough voice. He changed his voice and came back, but then they saw his dark paw and kept the door shut."],
    "white-paw": ["A wolf shows a white paw. The little goats open the door.", "The wolf made his paw white with flour. The kids opened the door, and he swallowed six of them. The smallest hid."],
    clock: ["A little goat comes out of a tall clock to meet its mother.", "When Mother Goat came home, the smallest kid climbed out of the clock and told her what had happened."],
    reunion: ["Mother Goat and her little goats gather happily.", "Mother Goat rescued the six kids from the sleeping wolf's belly and put stones in their place. The wolf fell into the well when he went to drink. All seven kids were safe."],
  }, cutCaptions: {
    3: {
      "white-paw": "The kids recognized the wolf by his voice and his dark paw. When he changed his voice and whitened his paw with flour, they let him in. He swallowed six of them. The smallest hid inside the clock.",
      reunion: "The smallest kid told Mother Goat what had happened. She rescued the six from the sleeping wolf's belly and put stones in their place. The wolf fell into the well. All seven kids were safe.",
    },
    4: {"white-paw": "The kids recognized the wolf by his voice and his dark paw. When he changed his voice and whitened his paw with flour, they let him in. He swallowed six of them, but the smallest hid."},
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
    silver: ["Mercury lifts a silver axe. The gold one lies on the bank. The woodman waves it away.", "Next Mercury brought up a silver axe. The woodman said that one was not his either."],
    reward: ["The happy woodman reaches for three axes: gold, silver, and plain gray.", "When Mercury brought up the old axe, the woodman said it was his. Mercury rewarded his honesty by giving him all three axes."],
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
    3:{toss:"The crab grew a persimmon tree from the seed. The monkey kept the sweet fruit and threw a hard persimmon at the crab, who died.",settle:"A chestnut, a bee, some kelp, and a mortar helped the little crab defeat the monkey and avenge its parent."},
    4:{toss:"The crab grew a persimmon tree from the seed. The monkey kept the sweet fruit and threw a hard persimmon at the crab, who died."},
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
};
