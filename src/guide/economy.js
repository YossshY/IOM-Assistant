/* ============================================================
   economy.js — Gemmes, coûts et capacité de bombes (fonctions pures).
   Coûts relevés sur le wiki (pages Construct et Fishing, 19/12/2026, v2.2.64).
   Conseils : Guides/Cherry_Bomb_Guide, Guides/Progression_Guide (World 4), Bombs, Stats/Bombs.
   ============================================================ */
import { getter } from './engine.js';
import { estimateFreebieGemEv } from '../game/playerMath.js';

/* ---------- nombres à la façon du jeu (modèle ShortNum du wiki) ---------- */
const SUF = ['', 'k', 'm', 'b', 't', 'q', 'qi', 'sx', 'sp', 'oc', 'no', 'dc', 'udc', 'ddc', 'tdc', 'qadc', 'qidc', 'sxdc'];

export function gameNum(x) {
  if (x === undefined || x === null || !isFinite(x)) return '?';
  const a = Math.abs(x);
  if (a < 1000) return x.toLocaleString('fr-FR', { maximumFractionDigits: a < 10 ? 2 : 0 });
  const k = Math.min(SUF.length - 1, Math.floor(Math.log10(a) / 3 + 1e-9));
  const m = x / Math.pow(10, 3 * k);
  return `${m.toLocaleString('fr-FR', { maximumFractionDigits: m < 100 ? 2 : 1 })} ${SUF[k]}`;
}

/** « 1,25 q », « 334sx », « 1 200 000 », « 750k » → nombre ; null si illisible. */
export function parseGameNum(s) {
  if (s === undefined || s === null) return null;
  const t = String(s).trim().replace(/[\s\u00a0\u202f]/g, '').replace(',', '.').toLowerCase();
  if (!t) return null;
  const m = t.match(/^(\d+(?:\.\d+)?)([a-z]*)$/);
  if (!m) return null;
  const i = SUF.indexOf(m[2]);
  if (i < 0) return null;
  return Number(m[1] + 'e' + 3 * i); // « 35.4e36 » : lu tel quel, sans erreur d'arrondi
}

export const GEMS = 'Gems';
/* Accepte des stats brutes ou le lecteur de stats du moteur (engine.getter). */
const asGetter = s => (typeof s === 'function' && typeof s.num === 'function') ? s : getter(s || {});
const c = (...pairs) => pairs.map(([r, n]) => ({ r, n }));

/* ---------- coûts (wiki) ---------- */
export const COSTS = {
  'w4-wonder': c(['Neon Veins', 1.25e15], ['Chronite Bars', 4.75e27], ['Hattium Bars', 4.25e27]),
  'w4-pirate': c(['Wonderland Veins', 150.5e12], ['Rumium Bars', 275e27], ['Anchorium Bars', 265e27]),
  'w4-arabian': c(['Pirate Veins', 2.5e15], ['Carpetite Bars', 90.1e30], ['Djinnium Bars', 80.1e30]),
  'w4-w2x': c([GEMS, 1e5], ['Pishalvite Bars', 126e27], ['Teatimium Bars', 116e27]),
  'w4-p2x': c([GEMS, 2e5], ['Mateyum Bars', 40.5e30], ['Hookite Bars', 40e30]),
  'w4-a2x': c([GEMS, 3e5], ['Sinbadium Bars', 951e30], ['Turbanite Bars', 901e30]),
  'w4-storm': c(['Orion', 150e9], ['Tricerastone Bars', 755e30], ['Warfront Veins', 700e12], ['Lunar Sunfish', 9.99e9], [GEMS, 1.38e6]),
  'w4-cheese': c(['Draco', 5e12], ['Teatimium Bars', 2e30], ['Wonderland Veins', 425e12], ['Planetary Jellyfish', 40e9], [GEMS, 650e3]),
  'w4-cheese2': c(['Hercules', 50e12], ['Anchorium Bars', 25e30], ['Pirate Veins', 1.25e15], ['Planetary Jellyfish', 140e9], [GEMS, 1.65e6]),
  'w4-basker1': c(['Hercules', 8e12], ['Djinnium Bars', 8e30], ['Arabian Veins', 950e12], ['Dark Matter Blackdragon', 100e9], [GEMS, 850e3]),
  'w4-basker2': c(['Phoenix', 95e12], ['Turbanite Bars', 250e30], ['Arabian Veins', 4e15], ['Dark Matter Blackdragon', 250e9], [GEMS, 2.45e6]),
  'statue-1': c(['Chronite Bars', 95e27], ['Hattium Bars', 75e27], ['Pishalvite Bars', 55e27], ['Sagittarius', 1e12], ['Wonderland Veins', 55e12], [GEMS, 5e5]),
  'statue-2': c(['Pishalvite Bars', 755e27], ['Teatimium Bars', 725e27], ['Rumium Bars', 625e27], ['Cetus', 3.1e12], ['Wonderland Veins', 195e12], [GEMS, 7.5e5]),
  'statue-3': c(['Rumium Bars', 8.75e30], ['Anchorium Bars', 7.45e30], ['Mateyum Bars', 5.95e30], ['Sagittarius', 6e12], ['Wonderland Veins', 825e12], [GEMS, 1e6]),
  'statue-4': c(['Hattium Bars', 375e30], ['Anchorium Bars', 275e30], ['Hookite Bars', 250e30], ['Hercules', 18e12], ['Pirate Veins', 2e15], [GEMS, 1.25e6]),
  'statue-5': c(['Pishalvite Bars', 2.85e33], ['Rumium Bars', 2.65e33], ['Carpetite Bars', 2.45e33], ['Ophiuchus', 35e12], ['Pirate Veins', 4.45e15], [GEMS, 1.5e6]),
  'statue-6': c(['Anchorium Bars', 32.2e33], ['Mateyum Bars', 28.7e33], ['Carpetite Bars', 24.9e33], ['Eridanus', 5e12], ['Pirate Veins', 10.3e15], [GEMS, 1.75e6]),
  'statue-7': c(['Mateyum Bars', 315e33], ['Carpetite Bars', 275e33], ['Djinnium Bars', 245e33], ['Cetus', 155e12], ['Arabian Veins', 18.3e15], [GEMS, 2e6]),
  'statue-8': c(['Carpetite Bars', 8.88e36], ['Djinnium Bars', 8.88e36], ['Sinbadium Bars', 8.88e36], ['Draco', 275e12], ['Arabian Veins', 27.6e15], [GEMS, 2.25e6]),
  'statue-9': c(['Djinnium Bars', 99.9e36], ['Sinbadium Bars', 99.9e36], ['Turbanite Bars', 99.9e36], ['Eridanus', 399e12], ['Arabian Veins', 35.5e15], [GEMS, 2.5e6]),
};

const fmtGems = n => `${Math.round(n).toLocaleString('fr-FR')} gemmes`;
export const fmtRes = (r, n) => r === GEMS ? fmtGems(n) : `${gameNum(n)} ${r}`;
export const fmtCost = costs => (costs || []).map(x => fmtRes(x.r, x.n)).join(' · ');

/**
 * needs(costs, stocks) — pour chaque ressource : ce qu'on a, ce qui manque, le facteur à gagner.
 * blocker = la ressource connue la plus loin du compte.
 */
export function needs(costs, stocks = {}) {
  const lines = (costs || []).map(({ r, n }) => {
    const have = Number.isFinite(stocks[r]) ? stocks[r] : undefined;
    if (have === undefined) return { r, n, have, ok: null, missing: null, factor: null };
    const ok = have >= n;
    return { r, n, have, ok, missing: ok ? 0 : n - have, factor: ok ? 1 : (have > 0 ? n / have : Infinity) };
  });
  const known = lines.filter(l => l.ok !== null);
  const blocker = known.filter(l => !l.ok).sort((a, b) => b.factor - a.factor)[0] || null;
  return { lines, blocker, ready: known.length === lines.length && lines.length > 0 && !blocker, partial: known.length < lines.length };
}

/* ---------- plan de gemmes du Monde 4 (première partie) ---------- */
const A = 'assets/';
const dock = n => A + `cards/${n}_Legendary_Fish_Head.png`;
const STATUE_NOTE = { 1: 'Quête 6', 2: 'Quête 8', 4: 'Quête 14, le premier vrai mur', 6: 'Quête 19', 9: 'Quête 21' };
const statue = n => ({ id: `statue-${n}`, title: `Statue n°${n} du Monde 4`, note: STATUE_NOTE[n] || 'Statues tirées au hasard : seul leur nombre compte',
  icon: A + 'cards/Misc_World_4.png', where: 'Construct → Statues (Monde 4)', kind: 'statue', n });

const research = (name, vein, quest, note) => ({ id: 'research-' + name.toLowerCase(), cost: 'w4-' + { Wonderland: 'wonder', Pirate: 'pirate', Arabian: 'arabian' }[name],
  title: `Recherche ${name} Veins`, note: `Quête ${quest}. ${note}`, icon: A + `cards/${name}_Vein.png`, where: 'Construct → Research → Vein Unlock', kind: 'research', vein });

export const GEM_PATH = [
  research('Wonderland', 16, 2, 'Sans gemmes, mais elle ouvre tout le reste'),
  { id: 'w2x-wonderland', cost: 'w4-w2x', title: '2x Wonderland Veins', note: 'Utile, pas obligatoire', icon: A + 'cards/Wonderland_Vein.png', where: 'Construct → Research → Vein Spawn Rate 2x', kind: 'x2', vein: 16 },
  statue(1),
  { id: 'trib-gibbous-1', cost: 'w4-cheese', title: 'Tribut 1 de Melting Gibbous', note: 'Très bon tribut (guide)', icon: dock('Solaris'), where: 'Fishing → quai Solaris → Tribute', kind: 'trib', dock: 9, lvl: 2 },
  statue(2),
  research('Pirate', 17, 10, 'Sans gemmes'),
  { id: 'trib-storm-2', cost: 'w4-storm', title: 'Tribut 2 de Storm Serpent', note: 'Cetus +10 de plafond', icon: dock('Sky'), where: 'Fishing → quai Sky → Tribute', kind: 'trib', dock: 8, lvl: 3 },
  { id: 'w2x-pirate', cost: 'w4-p2x', title: '2x Pirate Veins', note: 'Aide beaucoup pour les statues 5 et 6 (guide)', icon: A + 'cards/Pirate_Vein.png', where: 'Construct → Research → Vein Spawn Rate 2x', kind: 'x2', vein: 17 },
  statue(3), statue(4),
  research('Arabian', 18, 16, 'Sans gemmes'),
  { id: 'trib-basker-1', cost: 'w4-basker1', title: 'Tribut 1 de Blackened Basker', note: 'Après les Arabian Veins ; grades de drones +5', icon: dock('Galaxy'), where: 'Fishing → quai Galaxy → Tribute', kind: 'trib', dock: 10, lvl: 2 },
  statue(5), statue(6),
  { id: 'trib-basker-2', cost: 'w4-basker2', title: 'Tribut 2 de Blackened Basker', note: '5e drone', icon: dock('Galaxy'), where: 'Fishing → quai Galaxy → Tribute', kind: 'trib', dock: 10, lvl: 3 },
  { id: 'w2x-arabian', cost: 'w4-a2x', title: '2x Arabian Veins', note: '', icon: A + 'cards/Arabian_Vein.png', where: 'Construct → Research → Vein Spawn Rate 2x', kind: 'x2', vein: 18 },
  statue(7), statue(8), statue(9),
  { id: 'trib-gibbous-2', cost: 'w4-cheese2', title: 'Tribut 2 de Melting Gibbous', note: 'Jugé moyen : en dernier (guide)', icon: dock('Solaris'), where: 'Fishing → quai Solaris → Tribute', kind: 'trib', dock: 9, lvl: 3 },
];
GEM_PATH.forEach(p => { p.cost = p.cost || p.id; p.costs = COSTS[p.cost]; p.gems = (p.costs.find(x => x.r === GEMS) || { n: 0 }).n; p.other = fmtCost(p.costs.filter(x => x.r !== GEMS)); });

function w4StatuesBuilt(g) {
  const v = []; let any = false;
  for (let i = 0; i < 9; i++) { const x = g.num(`statue_${i}_set3`); if (x !== undefined) any = true; v.push(x || 0); }
  return any ? v.filter(x => x >= 1).length : undefined;
}

function statusOf(p, g, built) {
  if (p.kind === 'statue') return built === undefined ? 'unknown' : built >= p.n ? 'done' : 'todo';
  if (p.kind === 'research') { const v = g.num('vein_researched_array'); return v === undefined ? 'unknown' : v > p.vein ? 'done' : 'todo'; }
  if (p.kind === 'x2') { const v = g.num('vein_2x_spawn_array'); return v === undefined ? 'unknown' : v > p.vein ? 'done' : 'todo'; }
  if (p.kind === 'trib') { const v = g.at('fishing_legendary_tribute_levels_array', p.dock); return v === undefined ? 'unknown' : v >= p.lvl ? 'done' : 'todo'; }
  return 'unknown';
}

/**
 * gemPlan(stats, { stock, perDay, stocks }) — les achats en gemmes dans l'ordre.
 * cum = gemmes cumulées des achats pas encore faits jusqu'à celui-ci (les « à vérifier » comptent).
 */
export function gemPlan(stats, { stock = null, perDay = null, stocks = null } = {}) {
  const g = asGetter(stats);
  const built = w4StatuesBuilt(g);
  let cum = 0;
  const items = GEM_PATH.map(p => {
    const status = statusOf(p, g, built);
    const it = Object.assign({}, p, { status, cum: null, payable: null, missing: null, days: null });
    if (status !== 'done') {
      cum += p.gems;
      it.cum = cum;
      if (Number.isFinite(stock)) {
        it.payable = cum <= stock;
        it.missing = Math.max(0, cum - stock);
        it.days = it.missing === 0 ? 0 : (perDay > 0 ? it.missing / perDay : null);
      }
      if (stocks) it.need = needs(p.costs.filter(x => x.r !== GEMS), stocks);
    }
    return it;
  });
  const total = GEM_PATH.reduce((a, p) => a + p.gems, 0);
  return { items, total, remaining: cum, built };
}

/* ---------- ressources à saisir ---------- */
const FISH = ['Lunar Sunfish', 'Planetary Jellyfish', 'Dark Matter Blackdragon'];
export const RES_GROUPS = ['Filons', 'Barres', 'Étoiles', 'Poissons'];
function resInfo(r) {
  if (/ Veins$/.test(r)) return { group: 'Filons', icon: A + `cards/${r.replace(/ Veins$/, '')}_Vein.png` };
  if (/ Bars$/.test(r)) return { group: 'Barres', icon: A + `ores/${r.replace(/ Bars$/, '')}_bar.png` };
  if (FISH.includes(r)) return { group: 'Poissons', icon: A + `cards/${r.replace(/ /g, '_')}.png` };
  return { group: 'Étoiles', icon: A + `cards/${r}.png` };
}
/** Toutes les ressources (hors gemmes) des achats du parcours, dans l'ordre où elles servent. */
export const RESOURCES = [...new Set(GEM_PATH.flatMap(p => p.costs.map(x => x.r)).filter(r => r !== GEMS))]
  .map(r => Object.assign({ r }, resInfo(r)));
/** Les ressources des n prochains achats pas encore faits. */
export function nextResources(plan, n = 4) {
  const names = plan.items.filter(i => i.status !== 'done').slice(0, n).flatMap(i => i.costs.map(x => x.r)).filter(r => r !== GEMS);
  return RESOURCES.filter(x => names.includes(x.r));
}

/* ---------- rythme de gemmes ---------- */
const H6 = 6 * 3600000, DAY = 86400000;
/** gemRate({ history:[{t,gems}], manualPerDay, stats }) — saisi > mesuré > Freebies seules. */
export function gemRate({ history = [], manualPerDay = null, stats = null } = {}) {
  let freebiesPerDay = null;
  if (stats && stats.freebie_cooldown_seconds !== undefined) freebiesPerDay = Math.round(estimateFreebieGemEv(stats).gemsPerHour * 24);
  if (Number.isFinite(manualPerDay) && manualPerDay > 0) return { perDay: manualPerDay, source: 'manual', freebiesPerDay };
  const h = (history || []).filter(x => Number.isFinite(x.gems) && Number.isFinite(+new Date(x.t))).map(x => ({ t: +new Date(x.t), gems: x.gems })).sort((a, b) => a.t - b.t);
  if (h.length >= 2) {
    const last = h[h.length - 1];
    const prev = [...h].reverse().find(x => last.t - x.t >= H6);
    if (prev && last.gems > prev.gems) return { perDay: Math.round((last.gems - prev.gems) / ((last.t - prev.t) / DAY)), source: 'measured', freebiesPerDay, since: prev.t };
  }
  if (freebiesPerDay) return { perDay: freebiesPerDay, source: 'freebies', freebiesPerDay };
  return { perDay: null, source: null, freebiesPerDay };
}

/* ---------- capacité de bombes ---------- */
const APPETITE = [1, 1.3, 1.5, 1.75];
export const CHERRY_THRESHOLD = 100000;

/** bombCapacity(stats) — composition de la capacité et cible des charges Cherry ; null sans données. */
export function bombCapacity(stats) {
  const g = asGetter(stats);
  const cap = g.num('bomb_capacity');
  if (cap === undefined) return null;
  const multi = g.num('bomb_cap_multiplier') || 1;
  const battery = g.num('bomb_battery_cap_increases');
  const base = cap / multi;
  const crab = g.at('pet_array', 0);
  const app = g.num('statue_3_set1');
  const mincerV = g.at('skill_tree_nodes_array', 60);
  const natureV = g.num('statue_3_set3');
  const mincer = mincerV === undefined ? undefined : mincerV > 0;
  const nature = natureV === undefined ? undefined : natureV >= 1;
  const gemTrib = g.at('fishing_legendary_tribute_levels_array', 6);

  const sources = [
    { id: 'crab', label: 'Crab (familier)', detail: '+3 % de multiplicateur par niveau, 25 niveaux', status: crab === undefined ? 'unknown' : crab >= 25 ? 'done' : 'todo', progress: crab !== undefined ? `${crab}/25` : null, icon: A + 'pets/Crab_Default.png' },
    { id: 'appetite', label: 'Statue of Appetite (Monde 1)', detail: '×1,3 construite, ×1,5 dorée, ×1,75 platinée', status: app === undefined ? 'unknown' : app >= 3 ? 'done' : 'todo', progress: app !== undefined ? `×${APPETITE[Math.max(0, Math.min(3, app))].toString().replace('.', ',')}` : null, icon: A + 'statues/4_Statue_Appetite_Normal.png' },
    { id: 'crab-card', label: 'Carte du Crab', detail: 'Bomb Capacity +5 / +10 / +15 % selon le rang de la carte (pas dans l’export)', status: 'unknown', icon: A + 'pets/Crab_Default.png' },
    { id: 'skins', label: 'Skins', detail: '13e récompense de skin de mineur et chaque set de sacs complet (événements, cadeaux)', status: 'unknown', icon: A + 'menu/Store_Button.png' },
    { id: 'bundle', label: 'Bomber Extraordinaire Bundle', detail: 'Pack payant du Store', status: 'unknown', icon: A + 'menu/Store_Button.png' },
  ];

  // Conditions du guide Cherry Bomb pour passer à la D20 Bomb. Workshop : niveau au plafond actuel
  // (plafond de base − 22 + bomb_workshop_cap_increase, comme la page Workshop). Free Bomb Chance n'a pas d'index connu.
  const inc = g.num('bomb_workshop_cap_increase');
  const ws = (i, max) => { const v = g.at('workshop_array', i); return v === undefined || inc === undefined ? undefined : v >= Math.max(1, max - 22 + inc); };
  const d20conds = [
    { label: 'skill Idle Obelisk Mincer', ok: mincer },
    { label: 'Statue of Nature du Monde 4', ok: nature },
    { label: 'Workshop D20 Max Charges au plafond', ok: ws(11, 42) },
    { label: 'Workshop Chance for 3x Charges au plafond', ok: ws(12, 32) },
    { label: 'Free Bomb Chance au maximum', ok: undefined },
  ];
  const list = xs => xs.map(c => c.label).join(', ');
  const done = d20conds.filter(c => c.ok === true), miss = d20conds.filter(c => c.ok === false), unk = d20conds.filter(c => c.ok === undefined);
  const condTxt = (miss.length ? ` Reste à faire : ${list(miss)}.` : '') + (done.length ? ` Déjà fait : ${list(done)}.` : '') + (unk.length ? ` À vérifier dans le jeu : ${list(unk)}.` : '');
  let target, reason;
  if (cap < CHERRY_THRESHOLD) {
    target = 'battery';
    reason = 'Capacité sous ~100 000 : mettez les charges Cherry sur la Battery Bomb, la capacité est alors ce qui compte le plus.';
  } else if (!miss.length) {
    target = 'd20';
    reason = `Conditions du guide réunies pour la D20 Bomb (un peu plus de gemmes que la Gem Bomb) : mettez-y les charges Cherry.${condTxt}`;
  } else {
    target = 'gem';
    reason = `Capacité au-dessus de ~100 000 : les charges Cherry vont sur la Gem Bomb, les gemmes sont le goulot. La D20 Bomb prendra le relais une fois les conditions du guide réunies.${condTxt}`;
  }
  return {
    cap, multi, base, battery, batteryShare: battery !== undefined && base > 0 ? battery / base : null,
    sources, goldenGemBomb: gemTrib === undefined ? undefined : gemTrib >= 3,
    cherry: { target, reason, mincer, nature, d20conds },
  };
}

/* ---------- textes partagés (page Guide et page Gemmes) ---------- */
const frInt = n => Math.round(n).toLocaleString('fr-FR');
const amount = (r, x) => r === GEMS ? frInt(x) : gameNum(x);
export function fmtFactor(f) {
  if (!Number.isFinite(f)) return '∞';
  return f < 10 ? f.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : frInt(f);
}
/** Phrase sur ce qui manque pour un achat, d'après les ressources saisies ; null si rien de saisi. */
export function describeNeed(need) {
  if (!need || !need.lines.some(l => l.ok !== null)) return null;
  const todo = need.lines.filter(l => l.ok === null).map(l => l.r);
  const rest = todo.length ? ` Encore à saisir : ${todo.join(', ')}.` : '';
  if (need.ready) return 'Tout y est, d’après vos saisies.';
  // Un rapport n'est pas un temps de farm : on liste tout ce qui manque, dans l'ordre du coût, sans classer.
  const short = need.lines.filter(l => l.ok === false).map(l => l.have > 0
    ? `${l.r} ${amount(l.r, l.have)} sur ${amount(l.r, l.n)} (×${fmtFactor(l.factor)})`
    : `${l.r} (aucune pour l’instant, il en faut ${amount(l.r, l.n)})`);
  const ok = need.lines.filter(l => l.ok === true).map(l => l.r);
  if (!short.length) return `Ce que vous avez saisi suffit.${rest}`;
  return `Il manque : ${short.join(' · ')}.` + (ok.length ? ` Déjà assez : ${ok.join(', ')}.` : '') + rest;
}
