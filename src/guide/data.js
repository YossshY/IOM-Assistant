/* Référentiel Idle Obelisk Miner, recopié du wiki communautaire
   https://shminer.miraheze.org (pages Guides/Working With ExportStats, Obelisk,
   Challenges, Floors, Stargazing, Workshop, Skill-Tree, Fishing). Relevé le 19/12/2026, jeu v2.2.64. */
  const WIKI = 'https://shminer.miraheze.org/wiki/';

  const STATUES = {
    1: ['Rhythm', 'Awareness', 'Slaying', 'Appetite', 'Friendship', 'Hygiene', 'Artistry', 'Randomness', 'Childhood'],
    2: ['Craftmanship', 'Propulsion', 'Safety', 'Ignition', 'Warmth', 'Feline', 'Affluence', 'Eastwood', 'Soprano'],
    3: ['Comfort', 'Timekeeping', 'Combat', 'Nature', 'Semblance', 'Crochet', 'Antagonism', 'Fallacy', 'Rodentia']
  };
  // set1 = Monde 1, set2 = Monde 3, set3 = Monde 4
  const STATUE_WORLD = { 1: 1, 2: 3, 3: 4 };

  const PETS = ['Crab', 'Dwarf', 'Duck', 'Rabbit', 'Penguin', 'Axolotl', 'Whale', 'Totem', 'Happy-Bot',
    'Leprechaun', 'Starfish', 'Dino', 'Mr Nibbles', 'Nagini', 'Butterfly', 'Rhino'];

  const DRONES = [
    { name: 'Bomb Bear', key: 'bear' }, { name: 'Chain', key: 'chain' }, { name: 'Midas', key: 'midas' },
    { name: 'Frogger', key: 'frogger' }, { name: 'Elixir', key: 'elixir' }, { name: 'Starburst', key: 'starburst' },
    { name: 'Veinseeker', key: 'veinseeker' }, { name: 'Void', key: 'void' }, { name: 'Angler', key: 'angler' },
    { name: 'Prism', key: 'prism' }, { name: 'Minotaur', key: 'minotaur' }
  ];

  const VEINS = ['Stone', 'Magma', 'Virtual', 'Space', 'Cloud', 'Atomic', 'Deepsea', 'Beach', 'Valley', 'Jungle',
    'Volcano', 'Jurassic', 'Roman', 'Industrial', 'Warfront', 'Neon', 'Wonderland', 'Pirate', 'Arabian',
    'Enchanted', 'Candyland'];
  const VEIN_WORLD = [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4];

  // Ordre de stars_star_level_array ; max = plafond maximal connu toutes sources (wiki)
  const STARS = [
    ['Aries', 28], ['Taurus', 22], ['Gemini', 54], ['Cancer', 48], ['Leo', 5], ['Virgo', 45], ['Libra', 22],
    ['Scorpio', 127], ['Sagittarius', 17], ['Capricorn', 73], ['Aquarius', 25], ['Pisces', 4], ['Ophiuchus', 19],
    ['Orion', 43], ['Hercules', 65], ['Draco', 40], ['Cetus', 32], ['Phoenix', 20], ['Eridanus', 40],
    ['Lynx', null], ['Vulpecula', null], ['Corvus', null], ['Hydra', null]
  ].map(([name, max]) => ({ name, max }));

  const DOCKS = [
    ['Lake', 'Rainbow Trout'], ['Desert', "Dune's Eelworm"], ['Tundra', 'Glacial Shellstealer'], ['Ocean', 'Megalodon'],
    ['Nuclear', null], ['Abyss', 'Cthulhu'], ['Cave', 'Glimmering Geoduck'], ['Volcano', 'Laviathan'],
    ['Sky', 'Storm Serpent'], ['Solaris', 'Melting Gibbous'], ['Galaxy', 'Blackened Basker']
  ].map(([dock, legend]) => ({ dock, legend }));

  const CARD_STATES = ['aucune', 'normale', 'dorée', 'polychrome', 'infernale'];
  const TRIBUTE_STATES = ['pas attrapé', 'attrapé', 'tribut 1', 'tribut 2'];
  const STATUE_STATES = ['non construite', 'construite', 'dorée', 'platinée'];

  // skill_tree_nodes_array : index -> [nom, obélisque de déblocage si connu]
  const SKILLS = {
    0: ['Lucky Strikes'], 1: ['Bigger Blasts'], 2: ['Ore Efficiency'], 3: ['Swing Harder'], 4: ['Ingot Intuition'],
    5: ['All-Round Bomber'], 6: ['Arsenal Advancement'], 7: ['Easy Progressor'], 8: ['Wait my Crits can Crit?'],
    9: ['PP Go Up'], 10: ['Gems & Chests'], 11: ['Super Damage'], 12: ['Just Wait Faster'], 13: ['Hefty Hammers'],
    14: ['Relic Rampage'], 15: ['Chronokeeper'], 16: ['Gem Bomb'], 17: ['Mechanical Evolution'],
    18: ['Treasure Hunter'], 19: ['Demolition Expert'], 20: ['Wait My Super Crits Can Crit?'], 21: ['Auto-Bomber'],
    22: ['Perfect Gold'], 23: ['Flamboyant Bombs'], 24: ['More Ore More Problems'],
    25: ["Free? That's A Great Price!"], 26: ['Wait My Ultra Crits Can Crit?'], 27: ['Do These Upgrades Ever End'],
    28: ['Optical Phenomenon'], 29: ['Have You Tried Getting Luckier?', 17], 30: ['Stonks', 17],
    31: ['Gasoline Guzzler', 18], 32: ['I Have Wares, If You Have Coin', 18],
    33: ["Y'all Got Any More Of Them Veins?", 19], 34: ['Saving for a Rainy Day', 19],
    35: ["Who's Asking For All These Bars?", 20], 36: ["I'm Running Out Of Creative Names", 20],
    37: ['Tons Of Damage', 23], 38: ["Ctrl+F 'Stars'", 23], 39: ['Polychrome Power', 26], 40: ["Three's A Crowd", 26],
    41: ['This Is Gonna Take A While..', 26], 42: ['Fishing with Friends', 37],
    43: ['Friendship Ended With Tier 1 Items', 37], 44: ["Let's Pick Up The Pace", 37],
    45: ['With This Fish I Summon Two More Fish', 37], 46: ['Block Bonker', 30], 47: ["Avada Keda-'", 30],
    48: ["Please Sir Don't Make Me Prestige Again", 43], 49: ['Insane In The Vein Gain', 44],
    50: ['Ctrl+C Ctrl+V Stars', 45], 51: ['Motley School', 50], 52: ['Completionist Gatekeeper', 50],
    53: ['Flaming Veins', 60], 54: ['Astral Forge', 60], 55: ["Leprechaun's Legacy", 26],
    56: ["Anyone Up Lootin' They Bugs", 60], 57: ['Call Of The Void', 60], 58: ['Pond Yield', 60],
    59: ['Frog Frenzy', 62], 60: ['Idle Obelisk Mincer', 64], 61: ['Why Are There Stars In My Mining Game', 64],
    62: ['I Buried It Here', 64], 63: ["Take it back now y'all", 30], 64: ['Portal Schmortal', 70],
    65: ['Mess With The Bull', 70], 66: ['Straight Outta Yanille', 71], 67: ['Fronks', 72],
    68: ['Ctrl + S Stars', 55]
  };

  const IDOLS = ['Athena', 'Cassandra', 'Demeter', 'Eros', 'Hera', 'Apollo', 'Iris', 'Minos', 'Leto', 'Poseidon',
    'Pandora', 'Cephalus', 'Dionysus', 'Andromeda', 'Nyx', 'Castor', 'Zeus', 'Atlas', 'Xanthe', 'Astraeus',
    'Aphrodite', 'Talos', 'Chione', 'Tethys', 'Hestia', 'Hermes', 'Ares', 'Theseus', 'Hephaestus', 'Mnemosyne',
    'Hyperion', 'Themis', 'Cronus', 'Charon', 'Hades', 'Prometheus'];

  // relics_array (index JSON) -> [rareté, effet]
  const RELICS = [
    ['Common', 'Pickaxe Damage'], ['Common', 'Bomb Crit Chance'], ['Common', 'Ore Sell Price'],
    ['Epic', 'Multi Chest Chance'], ['Rare', 'Triple Rock Chance'], ['Rare', 'Experience Gain'],
    ['Epic', 'Pickaxe Damage'], ['Rare', 'Bomb Damage'], ['Legendary', '5x Craft Chance'],
    ['Legendary', 'Prestige Point Gain'], ['Epic', 'Bomb Recharge Speed'], ['Legendary', 'Obelisk Fight Length'],
    ['Mythic', '20x Craft Chance'], ['Mythic', 'All Bomb Multipliers'], ['Mythic', 'Golden Floor Chance'],
    ['Divine', 'Rainbow Floor Chance'], ['Common', 'Experience Gain'], ['Common', 'Bomb Crit Damage'],
    ['Rare', 'Contract Bar Reduction'], ['Rare', 'Fuel Duration'], ['Epic', 'Bomb Capacity'],
    ['Epic', 'Golden Floor Multi'], ['Legendary', 'Vein Income Multiplier'], ['Legendary', 'Star Spawn Rate'],
    ['Mythic', 'Pet Level Up Chance'], ['Mythic', 'Star Supernova Chance'], ['Divine', 'Supernova Multipliers'],
    ['Divine', 'Rainbow Floor Multi'], ['Divine', 'Fishing Ticks 5x Chance']
  ];

  // workshop_array (index JSON) -> [nom, niveau max de base (wiki)]
  const WORKSHOP = [
    ['Bomb of Plenty (déblocage)', 1, 1], ['Basic & Chain Damage', 30, 1], ['Experience Bomb (déblocage)', 1, 1],
    ['Chain Bomb Amount', 26, 1], ['Infinity Bomb (déblocage)', 1, 1], ['Bomb of Plenty Ore Multi', 25, 1],
    ['Cherry Bomb (déblocage)', 1, 1], ['Pickaxe Damage', 42, 1], ['D20 Bomb (déblocage)', 1, 1],
    ['Exp Bomb Bonus', 28, 1], ['Megabomb Damage', 32, 1], ['D20 Max Charges', 42, 1],
    ['Chance for 3x Charges', 32, 1], ['Infinity Scaling', 32, 1], ['Transmuter Bar Multi', 27, 1],
    ['Bomb Damage', 42, 2], ['Megabomb Damage Mark', 25, 2], ['Transmuter gives BoP chance', 1, 2],
    ['Morph Chance', 47, 3], ['Pickaxe Damage', 47, 3], ['Turns Ores Gold', 47, 3], ['Bomb Damage', 42, 3],
    ['Hamburger Bonus', 47, 3], ['Plenty Bomb Multi', 47, 3], ['Sushi Fishing Ticks', 42, 3],
    ['Fishing Drone Power Multi', 52, 3, 60], ['Pickaxe & Bomb Damage', 52, 4, 62], ['Starfruit: All Star Multi', 52, 4, 63],
    ['Bomb of Plenty Multi', 52, 4, 64], ['Bomb Recharge Rate', 52, 4, 65], ['Lootfrog Loot Multi', 52, 4, 66],
    ['Veinseeker Drone Grade Cap', 32, 4, 70], ['Transmuter Bar Multi', 32, 4, 71], ['Golden Void Portal Chance', 42, 4, 72]
  ].map(([name, max, world, ob]) => ({ name, max, world, ob: ob || 0 }));

  const BUFFS = ['2x Ore Chance', '3x Vein Chance', '10x Bomb Recharge', '2x Star Spawn Rate', '100% Autocatch',
    '3x Experience Gain', '3x Coal Gain', '2x Prestige Points (ancien)', '3x Super Star Gain', 'Fishing 3x Tick Speed',
    '3x Golden Ore Multi (ancien)', '5x Archaeology Fragments', '5x Fishing Ticks 25%'];

  const ITEMS = ['Apple', 'Banana Coffee', 'Rock Cake', 'Primal Meat', 'Bread', 'Pike', 'Juicy Plums', 'Strawberries',
    'Charge Magnet', 'Chaos Totem', 'Drone Juice', 'Eye of Newt', 'Skill Shard', 'Blue Cow', 'Hamburger', 'Starfruit',
    'Rainbow Lollipop', 'Sushi', 'Lasagna', 'Ice Cream', 'Pizza', 'Lantern', 'Time Turner', 'Frogspawn',
    'Forbidden Sushi', 'Golden Flake Steak', 'Cosmic Candy', 'Buttery Lobster', 'Frogurt'];

  // challenge_upgrades_array : [0..17] régulières, [18..26] extrêmes, [27..51] divines
  const CHALLENGE_REWARDS = {
    regular: [['Bar Upgrade Costs −5 %', 3], ['Chain Bomb Amount +1', 3], ['Pickaxe Super Crit Damage +10 %', 3],
      ['Exp & PP Gain +10 %', 3], ['Bomb Capacity +3', 1], ['Bomb Crit Damage +20 %', 3],
      ['Pickaxe Damage par défi réussi +1 %', 3], ['Skill Bit Chance +1 %', 1], ['Ore Sell Price +15 %', 3],
      ['Double Craft Chance +3 %', 3], ['Bomb Super/Ultra Crit Chance', 1], ['Pickaxe Damage par nœud +1 %', 3],
      ['Pickaxe Super Crit Chance +2 %', 3], ['Obelisk Armor −12 %', 1], ['Golden Vein Multi +5 %', 3],
      ['Pickaxe & Bomb Super Crit Chance +2 %', 3], ['Bar Craft Costs −5 %', 2], ['+1 gemme par Freebie Pack', 1]],
    extreme: [['Pickaxe Damage par niveau d’obélisque +2 %', 3], ['Golden Floor Multiplier +1x', 2],
      ['Lootbug Spawn Rate +10 %', 1], ['Banked Freebie Cap +1', 1], ['Super Star Spawn Rate +10 %', 1],
      ['Pet Level Cap +1', 1], ['Rainbow Floor Multiplier +5 %', 3], ['Bomb Ultra Crit Chance +4 %', 3],
      ['Galactic Rainbow Chance +2 %', 1]],
    divine: ['Super Star Supergiant Chance +1,5 %', 'Shiny Fish Multiplier +10 %', 'Golden Ore Chance +1 %',
      'Star Supergiant Chance +2 %', 'Star Spawn Rate +10 %', 'Golden Frog Chance +1 %', 'Super Stonks Chance +1 %',
      'Novagiant Combo Multi +20 %', 'Divine Relic Caps +2', 'Objet : Golden Starfruit', 'Big Lootfrog Chance +0,5 %',
      'All Stonks Multiplier 1.15x', 'Dwarf Pet Cap +5 / Prism Grade Cap +5', 'Archaeology Fragment Gain +10 %',
      'Galactic Portal Multiplier +15 %', 'Radiant Star Multiplier +12 %', 'Infernal Card Multiplier +5 %',
      'Minotaur Drone Grade Cap +3', 'Blind Wizard Chance +1 %', 'Golden Void Portal Chance +10 %',
      'Sort : Draconic Hoard', 'Rainbow Ore Multi +12,5 %', 'Super Star Supergiant Multi +7,5 %',
      'Arcanist Spell Power +4 %', 'All Shiny Essence Loot +2']
  };

  const DIVINE_CHALLENGES = [
    '888 contrats en un prestige sans quitter les étages 1 et 2', 'Attraper 14 144 étoiles Supernova Supergiant',
    'Miner 3 773 Golden Crabrock sur un étage Galaxy Rainbow', 'Prestige 12 fois après avoir atteint l’étage 102',
    'Avoir 100 jours de carburant Elixir', 'Utiliser 16 660 000 charges Cherry sur la Gem Bomb',
    'Attraper 15 Golden Frogs', 'Prestige 33 fois au niveau 330 ou plus',
    'Épuiser 2 500 Rainbow Veins dans des Rainbow Void Portals sur étages Rainbow',
    'Obtenir 5 000 coffres à reliques via les Stonks', 'Finir 1 000 étages Golden Prismatic Rainbow dans le Monde 4',
    'Prestige 8 fois sur l’étage 120', 'Attraper 12 500 étoiles Eridanus Radiant Supernova Supergiant',
    'Obtenir 5 Ultra Stonks', 'Attraper une Golden Big Frog', 'Détruire 50 Shiny Essence Blocks (Arcanist)',
    'Épuiser 1 000 filons Enchanted dans des portails Galactic Rainbow', 'Fish Multiplier (Enhance) niveau 255',
    'Posséder 38 cartes Misc infernales', 'Récolter 2.0e16 étoiles Vulpecula', 'Recevoir 2 000 orbes des Wizards',
    'Miner 2 000 000 Rainbow Ores sur étages Prismatic', 'Attraper 2 000 Super Stars Radiant Supernova Supergiant',
    'Dépenser 50 000 Mana', 'Casser 67 Ultra Shiny Necrotic Essence Blocks'
  ];

  // Quêtes du Monde 4 (page Floors) + conseils du guide de progression
  const WORLD_QUESTS = [
    ['Prestige sur l’étage 104 ou plus', 'Vitesse W4 −10 % de malus', 'Rapide.'],
    ['Rechercher les Wonderland Veins', 'Rainbow Floor Chance +3 %', 'Rapide, sauf si les Neon veins bloquent. Prépare la quête 5.'],
    ['Attraper une Golden Frog', 'Golden Frog Chance +1 %', 'Rapide si votre Frogger est bien développé.'],
    ['Posséder 25 oc de barres Pishalvite', 'Vitesse W4 −10 % de malus', 'Pas rapide mais simple, en farmant comme conseillé (Chain, Veinseeker, Void, Prism).'],
    ['Débloquer l’étoile Eridanus', 'Novagiant Multi +10 %', 'Souvent prête juste après la quête 4. Passez ensuite sur l’étage 115.'],
    ['Construire une statue du Monde 4', 'Rainbow Void Portal Chance +1 %', 'Plus long, mais sans piège.'],
    ['Obtenir et dorer la carte Eridanus', 'Vitesse W4 −10 % de malus', 'Vient en farmant l’étage 115. Après : malus W4 à −50 %.'],
    ['Construire la 2e statue du Monde 4', 'Prismatic Floor Chance +1 %', 'Un peu plus long. Retournez en W3 farmer des gemmes pour dorer les cartes de minerais Wonderland.'],
    ['Dorer toutes les cartes de minerais Wonderland', 'Elixir Drone Grade Cap +5', 'Se complète en chemin pendant la quête 8.'],
    ['Rechercher les Pirate Veins', 'Vein Income Multi 1.10x', 'Se complète en chemin. Débloquez les Pirate veins au plus tôt.'],
    ['Butterfly niveau 5', 'Lootfrog 10x Spawn +0,25 %', 'Si ce n’est pas prêt : retour en W3 (étoiles, poissons, gemmes avec Bear + Elixir + Frogger).'],
    ['Prestige sur l’étage 112 ou plus', 'Vitesse W4 −10 % de malus', 'Demande un prestige : attention si vous farmez une statue ou un tribut. Proche du DC10 ? Attendez.'],
    ['Prism Drone grade 10', 'Galactic Floor Chance +2 %', 'Normalement déjà faite.'],
    ['Construire la 4e statue du Monde 4', 'Débloque : Golden Yummy Pizza', 'Premier vrai mur : barres par nonillions, cartes dorées puis polychromes. Le 2x Pirate Veins aide beaucoup.'],
    ['Butterfly niveau 10', 'Vitesse W4 −10 % de malus', 'Prête en même temps que la 14 si vous avez suivi.'],
    ['Rechercher les Arabian Veins', 'Rainbow Vein Chance +6 %', 'Ensuite : 121 devient meilleur que 115 dès que vous le tuez en un coup.'],
    ['Prestige sur l’étage 120', 'All Floor Multi +5 %', 'Prestige peu pratique : à votre convenance.'],
    ['Attraper une Big Frog', 'Big Lootfrog Multi +10 %', 'Facile avec une bonne quête Butterfly. Gardez les Frogspawn pour le DC15.'],
    ['Construire la 6e statue du Monde 4', 'Butterfly Pet Level Cap +5', 'Matériaux farmables sur l’étage 115 ; les gemmes seront la limite.'],
    ['Carte Eridanus polychrome', 'Débloque : Cosmic Candy dorée', 'Gardez les ressources Eridanus pour ça plutôt que pour ses améliorations.'],
    ['Construire la 9e statue du Monde 4', 'Lootbug Banked Cap +15', 'Saut direct à la statue 9 : bon moment pour refarmer gemmes et étoiles.'],
    ['Carte infernale de minerai Turbanite', 'Infernal Card Multi +2 %', ''],
    ['Débloquer l’étoile Lynx', 'Vitesse W4 −10 % de malus', ''],
    ['Débloquer l’étoile Vulpecula', 'Radiant Star Multi +10 %', ''],
    ['Rhino niveau 3', 'Essence Shiny Chance +1 %', ''],
    ['Quête Butterfly niveau 8', 'Golden Frog Chance +1 %', ''],
    ['2 statues du Monde 4 dorées', 'Galactic Floor Multi +10 %', ''],
    ['5 statues du Monde 4 dorées', 'Bar Output Multi +10 %', ''],
    ['Rhino niveau 10', 'Essence Super Shiny Chance +2 %', ''],
    ['9 statues du Monde 4 dorées', 'Débloque : Golden Bread', '']
  ].map(([quest, reward, tip], i) => ({ n: i + 1, quest, reward, tip }));

  // Récompenses d'obélisque : "niveau|gemmes|récompense 1|récompense 2"
  const OB_REWARDS = `1|100|5 Item Chests|5 Relic Chests
2|105|10 Item Chests|10 Relic Chests
3|110|20 Item Chests|20 Relic Chests
4|115|1 Skill Point|PP Gain 1.10x
5|120|5 Gifts|5 Primal Meat
6|125|25 Relic Chests|10 Blue Cow
7|130|15 Chaos Totems|Bomb Capacity +25
8|140|25 Relic Chests|2 Skill Points
9|150|1 Mythic Chest|50 Eye of Newt
10|160|10 Gifts|1 Lootbug Sticker
11|170|50 Relic Chests|20 Blue Cow
12|180|4 Skill Points|PP Gain 1.25x
13|190|1 Mythic Chest|Contract Reroll +1/prestige
14|200|25 Strawberries|EXP Gain 1.15x
15|210|15 Gifts|2 Gem Stickers
16|220|60 Relic Chests|6 Skill Points
17|230|50 Charge Magnets|Bomb Capacity +50
18|240|100 Fuel|30 Blue Cow
19|250|1 Divine Chest|1 Freebie Sticker
20|275|20 Gifts|Ore Income 2x (4 h)
21|300|80 Relic Chests|Bar Output Multi 1.05x
22|325|200 Item Chests|10 Skill Points
23|350|100 Relic Chests|40 Blue Cow
24|375|30 Charge Magnets|Star Auto-Catch +15 %
25|400|25 Gifts|1 Freebie Sticker
26|425|2 Lootbug Stickers|Lootbug Loot Multi 1.10x
27|450|125 Relic Chests|50 Charge Magnets
28|475|250 Item Chests|Ore Income 2x (6 h)
29|500|15 Skill Points|Drone EXP Gain 1.15x
30|550|30 Gifts|10 Idol Tokens
31|600|2 Mythic Chests|Star Spawn Rate 2x (8 h)
32|650|300 Item Chests|1 Lootbug Sticker
33|700|150 Fuel|All Star Income 1.05x
34|800|225 Relic Chests|250 Chaos Totems
35|900|35 Gifts|Bomb Recharge 1.05x
36|1000|400 Item Chests|20 Skill Points
37|1250|50 Sushi|2 Sushi Stickers
38|1500|250 Relic Chests|Fragment Gain 1.05x
39|1750|5 Rainbow Lollipops|5x Tick Chance +25 % (4 h)
40|2000|40 Gifts|3 Gem Stickers
41|2250|20 Starfruits|400 Fuel
42|2500|300 Relic Chests|Fish Income Multi 1.05x
43|2750|30 Ice Creams|3x Super Star Spawn Rate (1 h)
44|3000|600 Item Chests|Triple Star Chance +5 %
45|3250|45 Gifts|4 Relic Chest Stickers
46|3500|5 Yummy Pizzas|25 Skill Points
47|3750|500 Relic Chests|5x Fragment Gain (4 h)
48|4000|800 Item Chests|Gems From Freebie +3
49|4250|10 Rainbow Lollipops|600 Fuel
50|4500|50 Gifts|Fish Drone Power 1.05x
51|5000|750 Relic Chests|2 Freebie Stickers
52|5500|10 Yummy Pizzas|35 Skill Points
53|6000|200 Sushi|Star Supergiant Chance +2 %
54|7000|50 Starfruits|2000 Fuel
55|8000|55 Gifts|25 Idol Tokens
56|10000|900 Relic Chests|4 Cherry Charge Stickers
57|12500|1500 Item Chests|Double Tick Chance +5 %
58|15000|75 Ice Creams|60 Skill Points
59|20000|1100 Relic Chests|5000 Fuel
60|30000|60 Gifts|1 Divine Chest
61|60000|5 Cosmic Candies|Void Portal Base Multi 1.05x
62|90000|15 Steaks|3 Steak Stickers
63|120000|10 Cosmic Candies|Supernova Multi 1.10x
64|150000|10000 Relic Chests|500 Skill Points
65|180000|65 Gifts|5 Gem Stickers
66|210000|25 Frogspawns|Loot Mod Chance +2 %
67|240000|15 Lootbug Lanterns|3 Frogspawn Stickers
68|270000|50000 Relic Chests|Bomb Recharge 1.05x
69|300000|25 Cosmic Candies|4 Candy Stickers
70|1000000|70 Gifts|Supergiant Multi 1.05x
71|2500000|100000 Relic Chests|5 Lootbug Stickers
72|4000000|50 Frogspawns|Spell Power 1.05x
73|5500000|25 Lootbug Lanterns|5 Steak Stickers
74|7000000|250000 Relic Chests|Novagiant Combo Multi 1.10x
75|8500000|75 Gifts|Stonks Multi 1.10x`.split('\n').map(l => {
    const [lv, gems, r1, r2] = l.split('|');
    return { level: +lv, gems: +gems, rewards: [r1, r2] };
  });

  // Déblocages notables par niveau d'obélisque (page Obelisk, tableau Unlocks)
  const OB_UNLOCKS = {
    1: 'Atelier', 2: 'Drones, Experience Bomb, costume Bomb Bear', 3: 'Infinity Bomb', 4: 'Arbre de compétences, costume Chain',
    5: 'Cherry Bomb', 6: 'Costume Midas, bouton Craft All Bars', 7: 'D20 Bomb', 8: 'Costume Frogger, artefacts tier 2',
    10: 'Défis', 12: 'Contrats', 14: 'Artefacts tier 3', 15: 'Cartes', 17: 'Familiers, compétence Stonks',
    18: 'Carburant des drones, Gasoline Guzzler', 19: 'Construct, filons, monument du Monde 2, costume Veinseeker',
    20: 'Contrats Golden Floor / Golden Vein', 23: 'Stargazing, costumes Starburst, Elixir et Void, Ctrl+F Stars',
    26: 'Polychrome Power, Three’s A Crowd, This Is Gonna Take A While..', 28: 'Contrats Rainbow Floor Multi',
    30: 'Archéologie', 35: 'Statues platinées', 37: 'Pêche, costume Angler, objets tier 2',
    40: 'Atelier W3 Bomb Damage, contrats Rainbow Floor / Omega Crit', 42: 'Monument du Monde 3',
    43: 'Please Sir Don’t Make Me Prestige Again', 44: 'Insane In The Vein Gain', 45: 'Ctrl+C Ctrl+V Stars',
    50: 'Motley School, Completionist Gatekeeper', 55: 'Ctrl+S Stars', 60: 'Flaming Veins et Astral Forge (cartes infernales), cadeaux améliorés',
    62: 'Atelier W4 Pickaxe & Bomb Damage, Frog Frenzy', 63: 'Atelier W4 Starfruit', 64: 'Monument du Monde 4, costume Prism, Idle Obelisk Mincer',
    65: 'Atelier Bomb Recharge, contrat All Star Multiplier', 66: 'Ascension d’archéologie, atelier Lootfrog Loot',
    67: 'Golden Void Portal Chance', 70: 'Arcanist, costume Minotaur, Portal Schmortal, Mess With The Bull',
    71: 'Straight Outta Yanille', 72: 'Fronks', 73: 'Sort Rainbow Road'
  };

  const TOOLS = [
    { name: 'Damage calculator & Obelisk Fight Calc', url: 'https://idle-obelisk-ledger.vercel.app/', why: 'Combien de combats pour battre votre prochain obélisque, quelles améliorations de dégâts viser.', from: 0 },
    { name: 'Pickaxe Damage Calculator', url: 'https://docs.google.com/spreadsheets/d/1IHgJtGmvgRwF7UzIqPF9aM2S4dzNOREdHF_XyhXS39M/edit?usp=sharing', why: 'Toutes les sources de dégâts de pioche, pour voir l’effet d’une amélioration.', from: 0 },
    { name: 'Ultimate Gem Calculator 2.2', url: 'https://docs.google.com/spreadsheets/d/1XscDMDkk59Btu1fQld09GQGmGpWxxNIszSFR1ujj_wE/edit?usp=sharing/', why: 'D’où viennent vos gemmes, et quand reroll les coffres divins.', from: 17 },
    { name: 'Skill Point Calculator', url: 'https://docs.google.com/spreadsheets/d/16uskww9x0IkO_Cv7jhD4ZvdU2UsO4ugSwvkpaYJMQlM/edit?usp=sharing', why: 'Gemmes ou Freebies nécessaires pour une compétence.', from: 4 },
    { name: 'Best Floor to Farm', url: 'https://docs.google.com/spreadsheets/d/1I6nTBpxTeCsIN23_CvTRw1Nyqn1qBTZKlJAIpIv9n8w/edit?gid=548859560#gid=548859560', why: 'Le meilleur étage pour un minerai ou un filon, avec votre Void Drone.', from: 19 },
    { name: 'Transmuter vs Bomb of Plenty', url: 'https://tabatkins.com/obelisk/transmuter/', why: 'Quels minerais transmuter selon vos multiplicateurs.', from: 18 },
    { name: 'Star Gain Calc & Checklist', url: 'https://docs.google.com/spreadsheets/d/1hrz1gyygojuvnDYtHilvaAIM1DOrXS5CkVPWWZxfmSA/edit?usp=sharing', why: 'Gain d’étoiles, cartes, trou noir et « ce qu’il reste ».', from: 23 },
    { name: 'Arch simulator', url: 'https://iom-arch-optimizer-web.pages.dev/#/welcome', why: 'Où mettre vos points en archéologie : étages, XP, fragments, cartes.', from: 30 },
    { name: 'Let’s Go Fishing (la feuille de pêche)', url: 'https://docs.google.com/spreadsheets/d/1HcEtCtFqJp4zIG9xg-jMf1JaDdPGO6EqV0Fk2GEff_E/edit?usp=drivesdk', why: 'Classe les améliorations de pêche, gemmes comprises.', from: 37 },
    { name: 'Late World 3 Checklist', url: 'https://docs.google.com/spreadsheets/d/1of17QvuwOt1zK11fu8jygcZvvu7vplSmdfSfNQyBz1o/edit?gid=0#gid=0', why: 'La liste du guide de dépense des gemmes pour la fin du Monde 3.', from: 55 },
    { name: 'Relic Solver', url: 'https://iomreliccalc.me/', why: 'Chances d’obtenir un nombre donné de reliques divines.', from: 42 },
    { name: 'Drone Cards & Shards Calculator', url: 'https://docs.google.com/spreadsheets/d/1Icjy8TFhG-YrMjuRi_99HciW2YtHfsI5/', why: 'Temps pour les cartes de drones, éclats Poly et Infernal.', from: 42 },
    { name: 'Event Upgrade Planner', url: 'https://thexdutch2.github.io/IOM-EventUpgradePlanner', why: 'Optimiser les améliorations d’événement.', from: 0 }
  ];

  const LATEST_KNOWN_VERSION = 'v2.2.64';

  export const D = {
    WIKI, STATUES, STATUE_WORLD, PETS, DRONES, VEINS, VEIN_WORLD, STARS, DOCKS, CARD_STATES, TRIBUTE_STATES,
    STATUE_STATES, SKILLS, IDOLS, RELICS, WORKSHOP, BUFFS, ITEMS, CHALLENGE_REWARDS, DIVINE_CHALLENGES,
    WORLD_QUESTS, OB_REWARDS, OB_UNLOCKS, TOOLS, LATEST_KNOWN_VERSION
  };
