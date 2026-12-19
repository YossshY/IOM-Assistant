/* ============================================================
   cardsData.js — Cards individuelles générées depuis les données
   wiki (v2.2.6) : 86 ores, 77 bars, misc, bombs, veins, stars, fish…
   Chaque carte : { id, name, cat, world, icon, effect:[std,gild,poly,inf] }
   Le monde est dérivé du floor d'apparition de la ressource.
   ============================================================ */
import ORES_RAW from '../data/ores_raw.js';
import BARS_RAW from '../data/bars_raw.js';

export function worldOfFloor(floorRange) {
  if (!floorRange) return null;
  const a = parseInt(floorRange.split('-')[0], 10);
  if (isNaN(a)) return null;
  if (a <= 42) return 1;
  if (a <= 72) return 2;
  if (a <= 102) return 3;
  return 4;
}

/* --- Ore cards : une par minerai, monde selon son floor --- */
export const ORE_CARDS = ORES_RAW.map(o => ({
  id: 'ore_' + o.id.toLowerCase(),
  name: o.id.replace(/([a-z])([A-Z])/g,'$1 $2'), // Beepboopium etc restent lisibles
  cat: 'ores',
  world: worldOfFloor(o.floor),
  icon: 'assets/ores/' + o.id + '.png',
  mod: o.mod || null,
  effect: ['Ore Gain 1.50x', '2x', '4x-20.95x', '+0.12x/+0.02x'],
}));

/* --- Bar cards : une par lingot ; monde dérivé du minerai correspondant --- */
const oreWorldByName = new Map(ORES_RAW.map(o => [o.id.toLowerCase(), worldOfFloor(o.floor)]));
export const BAR_CARDS = BARS_RAW.map(b => {
  const id = b.id ?? b;
  return {
    id: 'bar_' + String(id).toLowerCase(),
    name: id,
    cat: 'bars',
    world: oreWorldByName.get(String(id).toLowerCase()) ?? null,
    icon: 'assets/ores/' + id + '_bar.png',
    effect: ['Bar Gain 1.50x', '2x', '4x-19x', '+0.12x/+0.02x'],
  };
});

/* --- Misc cards (wiki Cards table Misc, v2.2.6) ---
   world = condition de déblocage approximative pour le masquage progressif :
   - world1/2/3/4 : liées au monde
   - null : toujours disponibles dès OB15 (unlock des cards) */
const M = (id, name, e1, e2, e3, extra={}) => ({ id:'misc_'+id, name, cat:'misc', effect:[e1,e2,e3,'+0.02x/+0.0x'], ...extra });
export const MISC_CARDS = [
  M('superstar','Super Star','All Star 1.05x','1.10x','1.20x'),
  M('novagiant','Novagiant Combo','Combo 1.08x','1.16x','1.24x'),
  M('minername','Miner Name','XP 1.10x','1.20x','1.40x'),
  M('lootbug','Lootbug','Loot 1.10x','1.20x','1.30x'),
  M('goldbug','Golden Lootbug','Chance +2%','+4%','+6%'),
  M('prestige','Prestige','Floor Req 0.95x','0.90x','0.80x'),
  M('freebie','Freebie','Gems +1','+2','+4'),
  M('stonks','Stonks','Multi 1.10x','1.20x','1.30x'),
  M('superstonks','Super Stonks','Chance +0.5%','+1%','+2%'),
  M('ultrastonks','Ultra Stonks','Chance +0.5%','+1%','+2%'),
  M('contract','Contract','Points +1','+2','+3'),
  M('void','Void Portal','Multi 1.05x','1.10x','1.20x',{world:2}),
  M('goldvoid','Golden Void Portal','Multi 1.08x','1.16x','1.24x',{world:2}),
  M('rainbowvoid','Rainbow Void Portal','Multi 1.08x','1.16x','1.24x',{world:2}),
  M('galacvoid','Galactic Void Portal','Multi +8%','+16%','+24%',{world:3}),
  M('world1','World 1','Golden Floor 1.06x','1.12x','1.24x',{world:1}),
  M('world2','World 2','Rainbow Floor 1.06x','1.12x','1.24x',{world:2}),
  M('world3','World 3','Galactic Rainbow 1.06x','1.12x','1.24x',{world:3}),
  M('world4','World 4','All Floor 1.06x','1.12x','1.24x',{world:4}),
  M('alex','Alex','Pickaxe Dmg 1.10x','1.20x','1.40x'),
  M('bluecow','Blue Cow','Drone XP 5%','10%','15%'),
  M('goldore','Golden Ore','Multi 1.06x','1.12x','1.24x',{world:2}),
  M('sushi','Sushi','Ticks +5','+10','+20',{world:3}),
  M('archabil','Arch Ability','Cooldown -3%','-6%','-10%',{world:3}),
  M('goldvein','Golden Vein','Multi 1.08x','1.16x','1.24x',{world:2}),
  M('rainbowvein','Rainbow Vein','Multi 1.08x','1.16x','1.24x',{world:2}),
  M('gleamvein','Gleaming Vein','Multi 1.08x','1.16x','1.24x',{world:3}),
  M('fuel','Fuel','Duration 1.02x','1.05x','1.10x',{world:2}),
  M('rod','Fishing Rod','Power 1.02x','1.05x','1.10x',{world:2}),
  M('code','Code','Item Dur 1.01x','1.03x','1.06x'),
  M('frozenara','FrozenAra','10x Contract 0.1%','0.2%','0.3%'),
  M('celio',"Celio's Hat",'PP Gain 1.10x','1.20x','1.40x'),
  M('vydn','Vydn','Coal Cap 1.04x','1.08x','1.12x',{world:2}),
  M('lute','Lute','Rainbow Floor 1.06x','1.12x','1.18x',{world:2}),
  M('julk','Julk','Ore Sell 1.04x','1.08x','1.12x'),
  M('pizza','Yummy Pizza','All Floor 1.01x','1.02x','1.03x'),
  M('lootfrog','Lootfrog','Capacity +1','+2','+4'),
  M('goldfrog','Golden Lootfrog','Chance +0.5%','+1%','+2%'),
  M('bigfrog','Big Lootfrog','Multi 1.09x','1.18x','1.27x'),
  M('massfrog','Massive Lootfrog','Chance +0.2%','+0.4%','+0.6%'),
  M('floor73','Floor 73','Golden Floor 1.02x','1.04x','1.06x',{world:3}),
  M('relic','Relic','Extra Relic Chest +1%','+2%','+3%'),
  M('bone','Bone','Bomb Damage 1.05x','1.10x','1.15x',{world:3}),
  M('store','Store','Freebie Timer -2s','-4s','-6s'),
  M('cookie','Cookie Clicker','Wizard Loot Multi +1%','+2%','+4%',{world:4}),
  // Ajoutées d'après le wiki (Cards/Card Effects/Misc, v2.2.23) ; Mana viendra avec l'Arcanist.
  M('rainbowore','Rainbow Ore','Multi 1.06x','1.12x','1.24x',{world:2,icon:'assets/cards/Misc_Rainbow_Ore.png'}),
  M('taptap','Tap Tap','Fish Income +1%','+2%','+4%',{world:2,icon:'assets/cards/Misc_Tap_Tap.png'}),
  M('tellacon','Tellacon','Vein Income 1.02x','1.04x','1.08x',{icon:'assets/cards/Misc_Tellacon.png'}),
  M('buns','Buns','Pet Quest Req -1%','-2%','-4%',{icon:'assets/cards/Misc_Buns.png'}),
  M('petpet','Pet Pet','Pet Level Up +1%','+2%','+4%',{icon:'assets/cards/Misc_Pet_Pet.png'}),
];
/* Ordre du menu Cards du jeu (captures de décembre 2026) : les 36 premières cartes sont vérifiées.
   Les autres suivent, dans l'ordre du wiki, tant qu'on n'a pas vu la suite du menu. */
const MISC_GAME_ORDER = [
  'superstar','novagiant','minername','lootbug','goldbug','prestige','freebie','stonks','superstonks',
  'contract','void','goldvoid','rainbowvoid','world1','world2','world3','goldore','sushi',
  'archabil','goldvein','rainbowvein','gleamvein','fuel','bluecow','alex','frozenara','celio',
  'vydn','lute','julk','tellacon','buns','petpet','rod','code','pizza',
];
{
  const pos = new Map(MISC_CARDS.map((c, i) => [c, i]));
  const rank = c => { const k = MISC_GAME_ORDER.indexOf(c.id.replace(/^misc_/, '')); return k >= 0 ? k : 1000 + pos.get(c); };
  MISC_CARDS.sort((a, b) => rank(a) - rank(b));
}

const FX = {
  bombs: ['On Recharge: 50% to Gain 2x Bomb', '2x', '3x', 'N/A'],
  veins: ['Vein Gain 1.50x', '2x', '4x-12.48x', '+0.15x/+0.01x'],
  stars: ['Star Gain 1.50x', '2x', '4x-7.84x', '+0.20x/+0.01x'],
  fish: ['Fish Gain 1.50x', '2x', '4x-9.2x', '+0.08x/+0.005x'],
  drones: ['Drone bonus', 'Gilded', 'Poly', '+0.02x/+0.0x'],
  pets: ['Pet bonus', 'Gilded', 'Poly', '+0.02x/+0.0x'],
};

const C = (cat, id, name, world, iconFile, effect) => ({
  id: `${cat}_${id}`,
  name,
  cat,
  world: world ?? null,
  icon: iconFile ? (iconFile.startsWith('assets/') ? iconFile : `assets/cards/${iconFile}`) : null,
  effect: effect || FX[cat],
});

/* Bomb cards — wiki Bombs (hors golden variants) */
export const BOMB_CARDS = [
  C('bombs','basic','Basic Bomb',1,'Basic_Bomb.png'),
  C('bombs','chain','Chain Bomb',1,'Chain_Bomb.png'),
  C('bombs','plenty','Bomb of Plenty',1,'Bomb_of_Plenty.png'),
  C('bombs','exp','Exp Bomb',1,'Exp_Bomb.png'),
  C('bombs','mega','MEGABOMB',1,'MEGABOMB.png'),
  C('bombs','infinity','Infinity Bomb',1,'Infinity_Bomb.png'),
  C('bombs','transmuter','Transmuter Bomb',1,'Transmuter_Bomb.png'),
  C('bombs','gem','Gem Bomb',1,'Gem_Bomb.png'),
  C('bombs','cherry','Cherry Bomb',1,'Cherry_Bomb.png'),
  C('bombs','battery','Battery Bomb',1,'Battery_Bomb.png'),
  C('bombs','d20','D20 Bomb',1,'D20_Bomb.png'),
  C('bombs','veinmorpher','Veinmorpher Bomb',2,'Veinmorpher_Bomb.png'),
  C('bombs','founders','Founders Bomb',1,'Founders_Bomb.png'),
];

/* Vein cards — Construct / Stargazing costs */
export const VEIN_CARDS = [
  C('veins','stone','Stone Vein',1,'Stone_Vein.png'),
  C('veins','magma','Magma Vein',1,'Magma_Vein.png'),
  C('veins','virtual','Virtual Vein',2,'Virtual_Vein.png'),
  C('veins','space','Space Vein',2,'Space_Vein.png'),
  C('veins','cloud','Cloud Vein',2,'Cloud_Vein.png'),
  C('veins','atomic','Atomic Vein',2,'Atomic_Vein.png'),
  C('veins','deepsea','Deepsea Vein',2,'Deepsea_Vein.png'),
  C('veins','beach','Beach Vein',2,'Beach_Vein.png'),
  C('veins','valley','Valley Vein',2,'Valley_Vein.png'),
  C('veins','jungle','Jungle Vein',2,'Jungle_Vein.png'),
  C('veins','volcano','Volcano Vein',2,'Volcano_Vein.png'),
  C('veins','jurassic','Jurassic Vein',3,'Jurassic_Vein.png'),
  C('veins','roman','Roman Vein',3,'Roman_Vein.png'),
  C('veins','industrial','Industrial Vein',3,'Industrial_Vein.png'),
  C('veins','warfront','Warfront Vein',3,'Warfront_Vein.png'),
  C('veins','neon','Neon Vein',3,'Neon_Vein.png'),
  C('veins','wonderland','Wonderland Vein',4,'Wonderland_Vein.png'),
  C('veins','enchanted','Enchanted Vein',4,'Enchanted_Vein.png'),
  C('veins','candyland','Candyland Vein',4,'Candyland_Vein.png'),
  C('veins','arabian','Arabian Vein',4,'Arabian_Vein.png'),
  C('veins','pirate','Pirate Vein',4,'Pirate_Vein.png'),
];

/* Star cards — une par constellation */
export const STAR_CARDS = [
  'Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius',
  'Capricorn','Aquarius','Pisces','Ophiuchus','Orion','Hercules','Draco','Cetus',
  'Phoenix','Eridanus','Lynx','Vulpecula','Corvus','Hydra',
].map((n,i) => C('stars', n.toLowerCase(), n, i < 12 ? 2 : (i < 17 ? 3 : 4), `${n}.png`));

/* Fish cards — commons + legendaries (heads/icons wiki) */
/* Legendary fish cards — effets wiki (pas le template Fish Gain) */
export const LEGENDARY_FISH_CARDS = [
  { id:'fish_rainbow_trout', name:'Rainbow Trout', cat:'legendary_fish', world:2, icon:'assets/cards/Lake_Legendary_Fish_Head.png',
    effect:['Rainbow Floor Multi +25%','+50%','+100%','+0.20x/+0.001x'], legendary:true },
  { id:'fish_dunes_eelworm', name:"Dune's Eelworm", cat:'legendary_fish', world:2, icon:'assets/cards/Desert_Legendary_Fish_Head.png',
    effect:['Golden Portal Multi +40%','+80%','+140%','+0.20x/+0.001x'], legendary:true },
  { id:'fish_glacial_shellstealer', name:'Glacial Shellstealer', cat:'legendary_fish', world:2, icon:'assets/cards/Tundra_Legendary_Fish_Head.png',
    effect:['Rainbow Vein Multi +30%','+60%','+100%','+0.20x/+0.001x'], legendary:true },
  { id:'fish_megalodon', name:'Megalodon', cat:'legendary_fish', world:2, icon:'assets/cards/Ocean_Legendary_Fish_Head.png',
    effect:['Star Supernova Multi +35%','+70%','+125%','+0.20x/+0.001x'], legendary:true },
  { id:'fish_radioactive_slug', name:'Radioactive Slug', cat:'legendary_fish', world:2, icon:'assets/cards/Nuclear_Legendary_Fish_Head.png',
    effect:['Bomb Damage/Exp Gain +300%','+500%','+1100%','+0.20x/+0.001x'], legendary:true, damageLever:true },
  { id:'fish_cthulhu', name:'Cthulhu', cat:'legendary_fish', world:2, icon:'assets/cards/Abyss_Legendary_Fish_Head.png',
    effect:['Divine Relics Cap +1','+2','+4','+0.20x/+0.001x'], legendary:true },
  { id:'fish_glimmering_geoduck', name:'Glimmering Geoduck', cat:'legendary_fish', world:3, icon:'assets/cards/Cave_Legendary_Fish_Head.png',
    effect:['Banked Freebie Cap +14%','+28%','+52%','+0.20x/+0.001x'], legendary:true },
  { id:'fish_laviathan', name:'Laviathan', cat:'legendary_fish', world:3, icon:'assets/cards/Volcano_Legendary_Fish_Head.png',
    effect:['Bar Output Multiplier +40%','+80%','+140%','+0.20x/+0.001x'], legendary:true },
  { id:'fish_storm_serpent', name:'Storm Serpent', cat:'legendary_fish', world:3, icon:'assets/cards/Sky_Legendary_Fish_Head.png',
    effect:['Super Stonks Multiplier +14%','+28%','+56%','+0.20x/+0.001x'], legendary:true },
  { id:'fish_melting_gibbous', name:'Melting Gibbous', cat:'legendary_fish', world:4, icon:'assets/cards/Solaris_Legendary_Fish_Head.png',
    effect:['Gems From Freebie +10%','+20%','+30%','+0.20x/+0.001x'], legendary:true },
  { id:'fish_blackened_basker', name:'Blackened Basker', cat:'legendary_fish', world:4, icon:'assets/cards/Galaxy_Legendary_Fish_Head.png',
    effect:['Super Stonks Chance +0.15%','+0.30%','+0.60%','+0.20x/+0.001x'], legendary:true },
];

/* Fish cards — les 44 poissons du jeu, dans l'ordre du wiki (Fishing, {{Fish|index=…}}) qui est
   aussi celui de fishing_regular_card_array dans l'export : 4 poissons par quai, 11 quais.
   Les 12 cartes déjà connues gardent leur id (états enregistrés conservés). */
const FISH_DOCKS = [['Lake',2],['Desert',2],['Tundra',2],['Ocean',2],['Nuclear',2],['Abyss',2],['Cave',3],['Volcano',3],['Sky',3],['Solaris',4],['Galaxy',4]];
const FISH_NAMES = ['Guppy','Bass','Catfish','Golden Trout','Sandscale Carp','Armored Roller','Spiny Puffer','Scarabshoe Crab',
  'Snow-bellied Swarmer','Frostshell Crab','Frostdrip Spearfish','Auroreel','Coralstar','Anchorfin Stingray','Pearlescent Tetra','Gem Whale',
  'Ionizing Eel','Gammangler Fish',"Elephant's Blob",'Wastefish','Hadal Crusher','Live Sea Mine','Ventilator Remora','Wreckshell Pilferer',
  'Stonescale Carp','Sturgem','Conductive Eel','Arapaim-al','Molten Archerfish','Lava Snail','Obsidian-Tooth Barracuda','Basalturtle',
  'Sunglazed Flying Fish','Cloudcutter Manta','Shocksailfish','Lunar Sunfish','Lanternfish Comet','UFO','Sub-Solar Squid','Planetary Jellyfish',
  'Heliocentric Clam','Gamma Rayburst Shrimp','Galaxia Whale','Dark Matter Blackdragon'];
const FISH_OLD_IDS = { 'Guppy':'guppy', 'Golden Trout':'golden_trout', 'Catfish':'catfish', 'Gammangler Fish':'gammangler',
  'Lanternfish Comet':'lantern', 'Lunar Sunfish':'lunar', 'Molten Archerfish':'molten', 'Planetary Jellyfish':'planetary',
  'Shocksailfish':'shock', 'Frostdrip Spearfish':'frost_spear', 'Frostshell Crab':'frost_crab', 'Scarabshoe Crab':'scarab' };
export const FISH_CARDS = FISH_NAMES.map((name, i) => {
  const [dock, world] = FISH_DOCKS[Math.floor(i / 4)];
  const slug = FISH_OLD_IDS[name] || name.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '_');
  return Object.assign(C('fish', slug, name, world, name.replace(/'/g, '').replace(/ /g, '_') + '.png'), { dock, index: i });
});

/* Effets wiki Cards v2.2.6 */
export const DRONE_CARDS = [
  C('drones','bear','Bomb Bear',1,'Drone_Bear_Icon.png',['Grade Cap +2','+5','+10','Pickaxe/Bomb Damage +45%']),
  C('drones','chain','Chain Bomber',1,'Drone_Chain_Icon.png',['Grade Cap +2','+5','+10','Golden Floor Multi +14%']),
  C('drones','midas','Midas',1,'Drone_Midas_Icon.png',['Grade Cap +2','+5','+10','Coal Capacity +6%']),
  C('drones','frogger','Frogger',1,'Drone_Frogger_Icon.png',['Grade Cap +2','+5','+10','Lootfrog Loot Multi +10%']),
  C('drones','veinseeker','Veinseeker',2,'Drone_Veinseeker_Icon.png',['Grade Cap +2','+5','+10','Vein Income Multi +11%']),
  C('drones','starburst','Starburst',2,'Drone_Starburst_Icon.png',['Grade Cap +2','+5','+10','Star Supergiant Multi +9%']),
  C('drones','elixir','Elixir',2,'Drone_Elixir_Icon.png',['Grade Cap +2','+5','+10','Elixir Crit Multi +7%']),
  C('drones','void','Void',2,'Drone_Void_Icon.png',['Grade Cap +2','+5','+10','Void Portal Base Multi +9%']),
  C('drones','angler','Angler',3,'Drone_Angler_Icon.png',['Grade Cap +2','+5','+10','Tier 2 Dock Power +11%']),
  C('drones','prism','Prism',4,'Drone_Prism_Icon.png',['Grade Cap +2','+5','+10','Prismatic Floor Chance +1%']),
  C('drones','minotaur','Minotaur',4,'Drone_Minotaur_Icon.png',['Grade Cap +2','+5','+10','Galactic Portal Multi 15%']),
];

export const PET_CARDS = [
  C('pets','crab','Crab',null,'assets/cards/Crab_Icon.png',['Bomb Capacity +5%','+10%','+15%','Bomb Recharge Speed +3.25%']),
  C('pets','dwarf','Dwarf',null,'assets/cards/Dwarf_Icon.png',['Pickaxe Super/Ultra Crit +3%','+6%','+10%','Pickaxe Damage +25%']),
  C('pets','duck','Duck',null,'assets/cards/Duck_Icon.png',['Lootbug Spawn Rate +5%','+10%','+15%','Vein Income Multi +9%']),
  C('pets','rabbit','Rabbit',null,'assets/cards/Rabbit_Icon.png',['Contract Cost x0.94','x0.88','x0.80','Item Duration +2.5%']),
  C('pets','penguin','Penguin',null,'assets/cards/Penguin_Icon.png',['Golden Floor Multi +1x','+2x','+4x','Golden Ore Multi +6%']),
  C('pets','axolotl','Axolotl',null,'assets/cards/Axolotl_Icon.png',['Bar Craft Cost -3%','-6%','-10%','Bar Output Multi +4%']),
  C('pets','whale','Whale',null,'assets/cards/Whale_Icon.png',['Triple Lootbug +5%','+10%','+15%','Super Stonks Multi +10%']),
  C('pets','totem','Totem',null,'assets/cards/Totem_Icon.png',['Vein Spawn Rate +10%','+20%','+30%','Rainbow Vein Multi +6.5%']),
  C('pets','happybot','Happy-Bot',null,'assets/cards/Happybot_Icon.png',['All Artifact Caps +1','+2','+3','Stonks Chance +0.02%']),
  C('pets','leprechaun','Leprechaun',null,'assets/cards/Leprechaun_Icon.png',['Rainbow Floor Multi +10%','+20%','+30%','Galactic Floor Chance +0.85%']),
  C('pets','starfish','Starfish',null,'assets/cards/Starfish_Icon.png',['Super Star Spawn +5%','+10%','+15%','Star Radiant Chance +0.25%']),
  C('pets','dino','Dino',null,'assets/cards/Dino_Icon.png',['Experience Gain 1.5x','2x','4x','Gleaming Vein Chance +0.85%']),
  C('pets','mr_nibbles','Mr Nibbles',null,'assets/cards/Mr_Nibbles_Icon.png',['Tiny Notice Chance +1%','+2%','+4%','5x Fishing Tick +0.9%']),
  C('pets','nagini','Nagini',null,'assets/cards/Nagini_Icon.png',['Galactic Floor Chance +1%','+2%','+4%','All Floor Multis +3%']),
  C('pets','butterfly','Butterfly',null,'assets/cards/Butterfly_Icon.png',['Rainbow Portal Multi +12%','+24%','+50%','Lootfrog Loot Multi +4%']),
  C('pets','rhino','Rhino',null,'assets/cards/Rhino_Icon.png',['Essence Super Shiny +1%','+2%','+4%','Essence Ultra Shiny +0.32%']),
];

/* Archaeology cards — 7 raretés × 4 tiers (wiki Cards/Card Effects/Archaeology) ; effet infernal propre à chaque carte. */
const ARCH_INFERNAL = {
  Dirt: ['Loot Mod Gain +10%', 'Arch Experience Gain +12%', 'Fragment Gain +8%', 'Gleaming Floor Multi +10%'],
  Common: ['Arch Crit Damage +6%', 'Arch Super Crit Damage +7%', 'Arch Ultra Crit Damage +8%', 'All Arch Crit Chances 1.5%'],
  Rare: ['Crosshair Auto-Tap +5%', 'Arch Flat Damage +20', 'Armor Pen +40%', 'Loot Mod Gain +8%'],
  Epic: ['Gold Crosshair Multi +20%', 'Arch Super Crit Chance +4%', 'Max Stamina +5%', 'Arch Crit Damage +10%'],
  Legendary: ['Fragment Gain +4%', 'Golden Crosshair Chance +5%', 'Flat Armor Pen +40', 'Flat Maximum Stamina +20'],
  Mythic: ['Gleaming Floor Chance +1.3%', 'Loot Mod Chance +0.8%', 'Stamina Mod Chance +0.7%', 'Ability Instacharge +1%'],
  Divine: ['Arch Damage +10%', 'Gleaming Floor Chance +1.25%', 'Stamina Mod Gain +1', 'All Mod Chances +0.5%'],
};
export const ARCH_CARDS = Object.entries(ARCH_INFERNAL).flatMap(([rarity, inf]) => inf.map((e, i) =>
  C('arch', `t${i + 1}_${rarity.toLowerCase()}`, `Tier ${i + 1} ${rarity}`, 3, `Archaeology_Tier_${i + 1}_${rarity}.png`,
    ['Health -10%, Exp/Loot +10%', '20%', '35-50%', e])));

export const ALL_CARDS = [
  ...ORE_CARDS, ...BAR_CARDS, ...BOMB_CARDS, ...MISC_CARDS,
  ...DRONE_CARDS, ...PET_CARDS, ...VEIN_CARDS, ...STAR_CARDS,
  ...ARCH_CARDS, ...FISH_CARDS, ...LEGENDARY_FISH_CARDS,
];

/* Déblocage par monde : une carte est visible si world <= maxWorld débloqué
   (ou world null => visible dès l'obtention des cards à OB15). */
export function visibleCards(maxWorld) {
  return ALL_CARDS.filter(c => c.world == null || c.world <= maxWorld);
}
