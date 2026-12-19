/* ============================================================
   guide.js — Le guide de parcours : quoi faire, dans quel ordre, où dans le jeu.
   S'appuie sur engine.js (règles par phase, tirées des guides du wiki).
   Sources des coûts : pages Construct et Fishing du wiki (relevées le 19/12/2026, v2.2.64).
   ============================================================ */
import { D } from './data.js';
import { getter, plan, checklist, worldQuests, obelisk, stage, excelDate, cmpVersion, fmt, STAGES, ORDER } from './engine.js';
import { COSTS, needs, bombCapacity } from './economy.js';

export { excelDate, cmpVersion, fmt, getter };
export const LATEST_KNOWN_VERSION = D.LATEST_KNOWN_VERSION;

const A = 'assets/';
const MENU = {
  pets: { label: 'Pets', icon: A + 'menu/Pets_Button.png' },
  challenges: { label: 'Challenges', icon: A + 'menu/Challenges_Button_Extreme.png' },
  skills: { label: 'Skill-Tree', icon: A + 'menu/Skill-Tree_Button.png' },
  drones: { label: 'Drones', icon: A + 'menu/Drones_Button.png' },
  construct: { label: 'Construct', icon: A + 'menu/Construct_Button_Gilded.png' },
  stars: { label: 'Stargazing', icon: A + 'menu/Stargazing_Button.png' },
  fishing: { label: 'Fishing', icon: A + 'menu/Fishing_Button.png' },
  archaeology: { label: 'Archaeology', icon: A + 'menu/Arch_Button.png' },
  workshop: { label: 'Workshop', icon: A + 'menu/Workshop_Button.png' },
  cards: { label: 'Cards', icon: A + 'menu/Cards_Button.png' },
};
export const MENUS = MENU;

const GROUP_MENU = {
  'Familiers': 'pets', 'Défis': 'challenges', 'Compétences à gemmes': 'skills', 'Statues platinées': 'skills',
  'Cartes infernales': 'skills', 'Drones': 'drones', 'Construct': 'construct', 'Filons': 'construct',
  'Étoiles': 'stars', 'Pêche': 'fishing', 'Archéologie': 'archaeology',
};

const dockIcon = i => A + `cards/${D.DOCKS[i].dock}_Legendary_Fish_Head.png`;
const pet = n => A + `pets/${n}.png`;
const card = n => A + `cards/${n}.png`;
const statue = n => A + `statues/${n}.png`;
const drone = n => A + `drones/Drone_${n}_Icon.png`;
const tribWhere = i => `Fishing → quai ${D.DOCKS[i].dock} → ${D.DOCKS[i].legend} → Tribute`;

/* Ce que le texte des règles ne dit pas : où agir dans le jeu, l'image, le coût (wiki). */
const META = {
  'w1-crab': { icon: pet('Crab_Default') }, 'w1-dwarf': { icon: pet('Dwarf_Default') },
  'w1-armor': { where: 'Challenges → boutique des récompenses' }, 'w1-freebie': { icon: card('Misc_Freebie'), where: 'Challenges → boutique des récompenses' },
  'w1-gas': { icon: A + 'workshop/Fuel.png' },
  'w1c-stone': { icon: card('Stone_Vein'), where: 'Construct → Research' },
  'w1c-penguin': { icon: pet('Penguin_Default') },
  'w1c-statues': { icon: statue('1_Statue_Rhythm_Normal'), where: 'Construct → Statues (Monde 1)' },
  'w1c-mon': { icon: card('Misc_World_2'), where: 'Construct → Monument' },
  'w2-gild': { icon: statue('1_Statue_Rhythm_Gilded'), where: 'Construct → Statues (Monde 1)' },
  'w2-totem': { icon: pet('Totem_Default') }, 'w2-lepre': { icon: pet('Leprechaun_Default') },
  'w2-tg': { icon: card('Taurus') }, 'w2-vs': { icon: card('Virgo') }, 'w2-pisces': { icon: card('Pisces') }, 'w2-ec9': { icon: card('Taurus') },
  'w2-void': { icon: drone('Void'), where: 'Drones → costume Void' },
  'w2-plat': { icon: statue('1_Statue_Rhythm_Platinized'), where: 'Construct → Statues (Monde 1)' },
  'w2-guppy': { icon: card('Guppy'), where: 'Cards → poissons du quai Lake' },
  'w2-mon': { icon: card('Misc_World_3'), where: 'Construct → Monument' },
  'w3-veins': { icon: card('Neon_Vein'), where: 'Construct → Research' },
  'w3-statues': { icon: statue('10_Statue_Craftmanship_Normal'), where: 'Construct → Statues (Monde 3)' },
  'w3-gild': { icon: statue('10_Statue_Craftmanship_Gilded'), where: 'Construct → Statues (Monde 3)' },
  'w3-plat': { icon: statue('10_Statue_Craftmanship_Platinized'), where: 'Construct → Statues (Monde 3)' },
  'w3-nibbles': { icon: pet('Mr_Nibbles_Default') },
  'w3-angler': { icon: drone('Angler'), where: 'Drones → costume Angler' },
  'w3-debuff': { where: 'Fishing → Notices' },
  'w3-leg': { icon: dockIcon(0) }, 'w3-trib2': { icon: dockIcon(1), where: 'Fishing → quais Lake et Desert → Tribute' },
  'w3-cthulhu': { icon: dockIcon(5), where: tribWhere(5) },
  'w3-midas': { icon: drone('Midas'), where: 'Fishing → Notices → amélioration Midas' },
  'w3-stars': { icon: card('Hercules') },
  'w3-bh': { icon: A + 'stargazing/BlackHole.png', where: 'Stargazing → Black Hole' },
  'w3-ob64': { menu: null, icon: A + 'menu/Stats_Button.png', where: 'Combat d’obélisque' },
  'w3-div': { menu: null, icon: A + 'menu/Relics_Button.png', where: 'Relics → coffres divins' },
  'w3-geoduck': { menu: 'fishing', icon: dockIcon(6), where: tribWhere(6) },
  'w3-dino': { icon: pet('Dino_Quest') },
  'w3-gen30': { icon: A + 'workshop/Fuel.png', where: 'Drones → générateur de carburant' },
  'w3-bh12': { menu: 'stars', icon: A + 'stargazing/BlackHole.png', where: 'Stargazing → Black Hole' },
  'w3-butterfly': { icon: pet('Butterfly_Default') },
  'w3-mon': { icon: card('Misc_World_4'), where: 'Construct → Monument' },
  'w4-drones': { icon: drone('Veinseeker'), where: 'Drones → emplacements de drones' },
  'w4-prism': { icon: drone('Prism'), where: 'Drones → Prism équipé et alimenté' },
  'w4-wonder': { icon: card('Wonderland_Vein'), where: 'Construct → Research', cost: '1,25 q Neon Veins · 4,75 oc Chronite Bars · 4,25 oc Hattium Bars' },
  'w4-w2x': { icon: card('Wonderland_Vein'), where: 'Construct → Research → Vein Spawn Rate 2x', cost: '100 000 gemmes · 126 oc Pishalvite Bars · 116 oc Teatimium Bars' },
  'w4-pirate': { icon: card('Pirate_Vein'), where: 'Construct → Research', cost: '150,5 t Wonderland Veins · 275 oc Rumium Bars · 265 oc Anchorium Bars' },
  'w4-p2x': { icon: card('Pirate_Vein'), where: 'Construct → Research → Vein Spawn Rate 2x', cost: '200 000 gemmes · 40,5 no Mateyum Bars · 40 no Hookite Bars' },
  'w4-arabian': { icon: card('Arabian_Vein'), where: 'Construct → Research', cost: '2,5 q Pirate Veins · 90,1 no Carpetite Bars · 80,1 no Djinnium Bars' },
  'w4-storm': { icon: dockIcon(8), where: tribWhere(8), cost: '150 b Orion · 755 no Tricerastone Bars · 700 t Warfront Veins · 9,99 b Lunar Sunfish · 1 380 000 gemmes' },
  'w4-cheese': { icon: dockIcon(9), where: tribWhere(9), cost: '5 t Draco · 2 no Teatimium Bars · 425 t Wonderland Veins · 40 b Planetary Jellyfish · 650 000 gemmes' },
  'w4-basker1': { icon: dockIcon(10), where: tribWhere(10), cost: '8 t Hercules · 8 no Djinnium Bars · 950 t Arabian Veins · 100 b Dark Matter Blackdragon · 850 000 gemmes' },
  'w4-basker2': { icon: dockIcon(10), where: tribWhere(10), cost: '95 t Phoenix · 250 no Turbanite Bars · 4 q Arabian Veins · 250 b Dark Matter Blackdragon · 2 450 000 gemmes' },
  'w4-ws': { menu: 'workshop', icon: A + 'workshop/Pickaxe_Damage.png', where: 'Workshop → onglet World 4' },
  'w4-but20': { icon: pet('Butterfly_Default') }, 'w4-butq': { icon: pet('Butterfly_Quest') }, 'w4-rhino': { icon: pet('Rhino_Default') },
  'w4-erid': { icon: card('Eridanus'), where: 'Stargazing → Eridanus' }, 'w4-erid14': { icon: card('Eridanus'), where: 'Stargazing → Eridanus' },
  'w4-combat': { icon: statue('21_Statue_Combat_Normal'), where: 'Construct → Statues (Monde 4)' },
  'w4-bh18': { icon: A + 'stargazing/BlackHole.png', where: 'Stargazing → Black Hole' },
  'w4-bear': { menu: 'cards', icon: drone('Bear'), where: 'Cards → drones' },
  'w4-dc13': { icon: card('Eridanus') },
  'w4-ob70': { menu: null, icon: A + 'menu/Arcanist_Button.png', where: 'Combat d’obélisque' },
};

/* Ordre du Monde 4, d'après « World 4 » du guide de progression (les quêtes en sont la colonne vertébrale). */
const W4_ORDER = ['w4-drones', 'w4-prism', 'w4-wonder', 'w4-w2x', 'w4-erid', 'w4-ws', 'w4-cheese', 'w4-pirate', 'w4-storm',
  'w4-but20', 'w4-butq', 'w4-p2x', 'w4-erid14', 'w4-combat', 'w4-dc13', 'w4-arabian', 'w4-basker1', 'w4-basker2',
  'w4-rhino', 'w4-bh18', 'w4-bear', 'w4-ob70'];

/* Quête du Monde 4 → étape du parcours qui la remplit. */
const QUEST_RULE = { 2: 'w4-wonder', 5: 'w4-erid', 10: 'w4-pirate', 16: 'w4-arabian' };

function decorate(it) {
  const m = META[it.id] || {};
  const menu = 'menu' in m ? m.menu : (GROUP_MENU[it.group] ?? null);
  const icon = m.icon || (menu && MENU[menu] ? MENU[menu].icon : A + 'menu/Stats_Button.png');
  const where = m.where || (menu && MENU[menu] ? `Menu ${MENU[menu].label}` : '');
  return Object.assign({}, it, { menu, icon, where, cost: m.cost || null });
}

function sortStage(items) {
  const pos = id => { const i = W4_ORDER.indexOf(id); return i < 0 ? 999 : i; };
  return items.map((it, i) => ({ it, i })).sort((a, b) => (pos(a.it.id) - pos(b.it.id)) || (a.i - b.i)).map(x => x.it);
}

const MALUS_QUESTS = D.WORLD_QUESTS.filter(q => /^Vitesse W4/.test(q.reward)).map(q => q.n);
function w4Malus(wq) {
  return -80 + 10 * MALUS_QUESTS.filter(n => n <= (wq || 0)).length;
}
const listFr = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1] : a.join('');

/* Routine : comment jouer en attendant, pour la phase en cours. */
function routine(g, s) {
  const veins = g.num('vein_researched_array');
  const erid = (g.at('stars_star_level_array', 18) || 0) >= 1;
  const arabian = veins !== undefined && veins > 18;
  const butterfly = g.at('pet_array', 14), butQ = g.at('pet_quest_array', 14);
  const basker2 = (g.at('fishing_legendary_tribute_levels_array', 10) || 0) >= 3;
  const tipsOf = k => (TIPS_BY_STAGE[k] || []).map(t => ({ title: '', text: t }));
  if (s.key !== 'w4') return tipsOf(s.key);
  const out = [];
  out.push({ title: 'Vitesse', icon: card('Misc_World_4'), text: `Malus de vitesse du Monde 4 : ${w4Malus(s.wq)} % (−80 % au départ, −10 % aux quêtes ${listFr(MALUS_QUESTS)}). Ne farmez jamais les gemmes en W4.` });
  out.push({ title: 'Minerais et filons', icon: drone('Veinseeker'), text: 'Drones Chain, Veinseeker, Void et Prism. ' + (
    !erid ? 'Étages de farm recommandés par le jeu jusqu’à Eridanus, puis l’étage 115 (verrouillez Eridanus dessus avec Star Wish).'
      : !arabian ? 'Étage 115 : le meilleur du Monde 4 pour les minerais et les filons jusqu’aux Arabian Veins (Eridanus verrouillée dessus avec Star Wish).'
        : 'Étage 121 dès que vous le tuez en un coup (minerais, et filons depuis les Arabian Veins), sinon 115. Arabian Veins seules : 127 mieux que 118 ; évitez 118 pour les minerais (Golden floor −30 %).') });
  const B = bombCapacity(g);
  if (B) out.push({ title: 'Bombes', icon: card({ battery: 'Battery_Bomb', gem: 'Gem_Bomb', d20: 'D20_Bomb' }[B.cherry.target]), text: {
    battery: 'Charges Cherry sur la Battery Bomb tant que la capacité est sous ~100 000.',
    gem: `Charges Cherry sur la Gem Bomb : à ${Math.round(B.cap).toLocaleString('fr-FR')} bombes de capacité, plus de capacité ne rapporte presque rien.`,
    d20: 'Charges Cherry sur la D20 Bomb, si le Workshop est fini (Free Bomb Chance, Triple Cherry Chance, D20 Charges).' }[B.cherry.target] + ' Détails dans « Gemmes et bombes ».' });
  out.push({ title: 'Gemmes', icon: drone('Bear'), text: 'Retour en W3 avec Bear + Elixir + Frogger. Profitez-en pour la pêche, l’archéologie et les étoiles (Elixir + Starburst + Midas).' });
  if (butterfly !== undefined && butterfly >= 1 && (butterfly < 20 || (butQ || 0) < 8)) out.push({ title: 'Butterfly', icon: pet('Butterfly_Default'), text: `Gardez le Frogger actif, hors W4 de préférence : il monte Butterfly (${butterfly}/20) et sa quête (${butQ ?? '?'}/8).` });
  if (!basker2) out.push({ title: 'Archéologie', icon: card('Hades_Idol'), text: 'Mettez de côté des secondes d’archéologie : l’idole Hadès (tribut 2 de Basker ou de Gibbous) permet ensuite de débloquer d’un coup beaucoup de cartes infernales.' });
  out.push({ title: 'Obélisques', icon: A + 'menu/Stats_Button.png', text: 'De l’Ob 65 à 70, comptez des dizaines, voire des centaines de combats : lancez-les avec les objets de dégâts (Rock Cake, Primal Meat, Hamburger).' });
  out.push({ title: 'À garder', icon: card('Misc_Freebie'), text: 'Gardez les Cosmic Candy jusqu’à leur version dorée (quête 20), et vos Frogspawn pour le DC15.' });
  return out;
}

const TIPS_BY_STAGE = {
  w1: ['Entrez tous les codes ; réclamez le Freebie Pack dès que possible.', 'Cartes à l’Obélisque 15 : dorez d’abord les cartes Freebie et Stonks.', 'Bloqué avant l’Obélisque 19 ? Pickaxe Damage au max dans le Store, Dwarf, armure −12 % (Prestige tier 3 et défis), Upgrades et Contrats.'],
  w1c: ['Construct = premier mur : remplissez les menus plutôt que de forcer les obélisques.', 'Dorez une carte de minerai ou de barre si vous l’attendez plus longtemps que des gemmes.'],
  w2: ['Gardez les Super Stars pour les Upgrades qui les demandent.', 'Achetez les buffs Lootbug 2x Speed et 10x Bomb Speed dès que possible.'],
  w3: ['Faites tout en parallèle : pêche, archéologie et étoiles.', 'Lootbugs : 10x Bomb Recharge (rentable en gemmes), coffres à reliques, ticks de pêche, secondes d’archéologie.', 'Pour les tributs légendaires : Starfruit et Ice Cream en farm, Cosmic Candy sur un crit 3x Super Stars.'],
};

/* Ce qui vient après la phase en cours. */
function preview(g, s, ob) {
  const out = [];
  if (s.key === 'w4') {
    out.push({ title: 'Obélisque 70 : Arcanist', text: 'Nouveau menu, costume Minotaur. Avant : carte infernale du Bear Drone, trou noir 18 (Hyperion) puis 19, Rhino.' });
    out.push({ title: 'Deuxième partie du Monde 4', text: 'Enchanted et Candyland (étages 121 à 132), à viser vers l’Ob 70. Inutile de dépasser l’étage 120 avant, sauf l’étage 127 pour la carte Cookie Clicker.' });
    out.push({ title: 'Défis divins', text: 'DC14 (5 Ultra Stonks) est très long : Eridanus 14 à 17, Statue of Combat, trou noir 17, carte Blackened Basker polychrome au minimum. DC16 est le premier défi Arcanist.' });
  } else {
    const idx = ORDER.indexOf(s.key);
    const nextKey = ORDER[idx + 1];
    if (nextKey) {
      const items = checklist(g).filter(it => it.stage === nextKey).slice(0, 4).map(it => it.title);
      out.push({ title: STAGES[nextKey].label, text: items.join(' · ') });
    }
  }
  if (ob && ob.upcoming) for (const u of ob.upcoming.slice(0, 4)) {
    if (s.key === 'w4' && u.level === 70) continue; // déjà décrit plus haut
    out.push({ title: `Obélisque ${u.level}`, text: u.text });
  }
  return out;
}

/* Le plafond de grade du Prism n'est pas dans l'export : saisi, il rend l'étape exacte. */
function withInputs(it, g, inputs) {
  const cap = inputs && inputs.prismCap;
  if (it.id === 'w4-prism' && Number.isFinite(cap)) {
    const gr = g.num('prism_fuel_grade');
    if (gr !== undefined) return Object.assign(it, { status: gr >= cap ? 'done' : 'todo', progress: `grade ${gr} / plafond ${cap}` });
  }
  return it;
}

/**
 * guideFor(stats, manual) — tout ce que la page Guide affiche.
 * manual : { [id]: true } cases cochées à la main (l'export peut dater, ou ne pas savoir).
 * inputs : { prismCap, stocks } saisis à la main (page Gemmes et bombes), voir inputs.js.
 */
export function guideFor(stats, manual = {}, inputs = {}) {
  const g = getter(stats);
  const p = plan(g);
  const s = p.stage;
  const tick = it => (it.status !== 'done' && manual[it.id]) ? Object.assign(it, { status: 'done', manual: true }) : it;
  const stages = p.stages.map(st => Object.assign({}, st, {
    items: sortStage(st.items).map(decorate).map(it => withInputs(it, g, inputs)).map(tick),
    routine: st.current ? routine(g, s) : null,
  }));
  const quests = worldQuests(g);
  const ob = obelisk(g);
  const cur = stages.find(x => x.current);
  const all = stages.flatMap(x => x.items);
  const byId = Object.fromEntries(all.map(it => [it.id, it]));

  const now = [];
  const nq = quests.find(q => q.status === 'ready' || q.status === 'next');
  if (nq && nq.status === 'ready') {
    now.push({ id: 'wq-' + nq.n, kind: 'quest', title: `Validez la quête ${nq.n} du Monde 4`, detail: `Condition remplie : ${nq.quest}. Récompense : ${nq.reward}.`, icon: card('Misc_World_4'), where: 'World Quests', menu: null, status: 'todo', quest: nq.n });
  } else if (nq) {
    const r = QUEST_RULE[nq.n] && byId[QUEST_RULE[nq.n]];
    if (r && r.status === 'todo') now.push(Object.assign({}, r, { quest: nq.n }));
    else now.push({ id: 'wq-' + nq.n, kind: 'quest', title: `Quête ${nq.n} du Monde 4 : ${nq.quest}`, detail: [nq.tip, `Récompense : ${nq.reward}.`].filter(Boolean).join(' '), icon: card('Misc_World_4'), where: 'World Quests', menu: null, status: 'todo', quest: nq.n });
  }
  const seen = new Set(now.map(x => x.id));
  const push = it => { if (now.length < 5 && it.status === 'todo' && !seen.has(it.id)) { now.push(it); seen.add(it.id); } };
  if (cur) cur.items.forEach(push);
  stages.filter(x => x.past).forEach(x => x.items.forEach(it => push(Object.assign({}, it, { catchUp: true }))));

  if (inputs && inputs.stocks) for (const it of now) if (COSTS[it.id]) it.need = needs(COSTS[it.id], inputs.stocks);
  return { stage: s, stages, now, quests, obelisk: ob, routine: cur ? cur.routine : [], preview: preview(g, s, ob), malus: s.key === 'w4' ? w4Malus(s.wq) : null };
}

/** Nombre d'étapes à faire par menu (phase en cours + rattrapage). */
export function menuBadges(guide) {
  const out = {};
  for (const st of guide.stages) for (const it of st.items) if (it.status === 'todo' && it.menu) out[it.menu] = (out[it.menu] || 0) + 1;
  return out;
}

/** Lecture tolérante d'un export (stats en objet ou en tableau d'objets). */
export function statsOf(raw) {
  const s = raw && raw.stats;
  if (Array.isArray(s)) return Object.assign({}, ...s.filter(x => x && typeof x === 'object'));
  return s && typeof s === 'object' ? s : null;
}
