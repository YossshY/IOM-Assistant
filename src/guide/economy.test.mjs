/* Tests gemmes, ressources et bombes : node --test src/guide/economy.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gemPlan, gemRate, bombCapacity, parseGameNum, needs, nextResources, describeNeed, RESOURCES, COSTS } from './economy.js';
import { SITE_STORAGE_KEYS } from '../game/siteBackup.js';
import { addGemReading, setResource, guideInputs } from './inputs.js';
import { statsOf, guideFor } from './guide.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = f => statsOf(JSON.parse(fs.readFileSync(path.join(root, 'samples', f), 'utf8')));
const dec = load('exportstats-v2.2.64.json');
const early = load('exportstats-early-test.json');
const DAY = 86400000;
const byId = (P, id) => P.items.find(i => i.id === id);

/* Relevés de l'utilisateur dans le jeu (captures du 19/12/2026). */
const SHOTS = { 'Neon Veins': parseGameNum('332t'), 'Warfront Veins': parseGameNum('4.20q'), 'Chronite Bars': parseGameNum('334sx'),
  'Hattium Bars': parseGameNum('180sx'), 'Tricerastone Bars': parseGameNum('328no'), Orion: parseGameNum('148b'), Draco: parseGameNum('197b'),
  Sagittarius: parseGameNum('13.6b'), Hercules: parseGameNum('31.9b'), Gems: 471444 };

test('parcours du Monde 4 : 3 recherches et 17 achats en gemmes, 21,08 M, rien de fait au 18/12', () => {
  const P = gemPlan(dec);
  assert.strictEqual(P.items.length, 20);
  assert.strictEqual(P.items.filter(i => i.gems > 0).length, 17);
  assert.strictEqual(P.total, 21080000);
  assert.strictEqual(P.remaining, 21080000);
  assert.deepStrictEqual(P.items.slice(0, 4).map(i => [i.id, i.gems, i.status]),
    [['research-wonderland', 0, 'todo'], ['w2x-wonderland', 100000, 'todo'], ['statue-1', 500000, 'todo'], ['trib-gibbous-1', 650000, 'todo']]);
  const ids = P.items.map(i => i.id);
  assert.ok(ids.indexOf('research-pirate') < ids.indexOf('w2x-pirate'));
  assert.ok(ids.indexOf('research-pirate') < ids.indexOf('trib-storm-2')); // ordre du guide (W4_ORDER)
  assert.ok(ids.indexOf('research-arabian') < ids.indexOf('trib-basker-1'));
  assert.ok(P.items.every(i => i.icon && i.where && i.other));
});

test('avec 1 M de gemmes et 200 000 par jour : deux achats payables, le 3e dans 1,25 jour', () => {
  const P = gemPlan(dec, { stock: 1e6, perDay: 2e5 });
  const [a, b, c] = ['w2x-wonderland', 'statue-1', 'trib-gibbous-1'].map(id => byId(P, id));
  assert.deepStrictEqual([a.payable, b.payable, c.payable], [true, true, false]);
  assert.strictEqual(b.cum, 600000);
  assert.strictEqual(c.missing, 250000);
  assert.strictEqual(c.days, 1.25);
});

test('les achats faits sortent du cumul', () => {
  const s = { vein_2x_spawn_array: 17, fishing_legendary_tribute_levels_array: [3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 0],
    statue_0_set3: 1, statue_1_set3: 2, statue_2_set3: 0 };
  const P = gemPlan(s);
  const todo = P.items.filter(i => i.status === 'todo');
  assert.strictEqual(todo[0].id, 'w2x-pirate');
  assert.strictEqual(todo[0].cum, 200000);
  assert.strictEqual(byId(P, 'statue-2').status, 'done');
  assert.strictEqual(byId(P, 'research-wonderland').status, 'unknown');
  assert.strictEqual(P.remaining, 21080000 - 100000 - 500000 - 650000 - 750000 - 1380000);
});

test('statues absentes de l’export : à vérifier, mais comptées dans le cumul', () => {
  const P = gemPlan({ vein_2x_spawn_array: 16 });
  const st = byId(P, 'statue-1');
  assert.strictEqual(st.status, 'unknown');
  assert.strictEqual(st.cum, 600000);
});

test('ressources saisies : tout ce qui manque pour la recherche Wonderland', () => {
  const P = gemPlan(dec, { stock: SHOTS.Gems, stocks: SHOTS });
  const w = byId(P, 'research-wonderland');
  assert.strictEqual(w.need.blocker.r, 'Hattium Bars');
  assert.strictEqual(Math.round(w.need.blocker.factor), 23611);
  assert.strictEqual(w.need.ready, false);
  // Le texte liste tout ce qui manque, dans l'ordre du coût, sans désigner « le plus loin ».
  assert.strictEqual(describeNeed(w.need).replace(/[\u202f\u00a0]/g, ' '), 'Il manque : Neon Veins 332 t sur 1,25 q (×3,8) · Chronite Bars 334 sx sur 4,75 oc (×14 222) · Hattium Bars 180 sx sur 4,25 oc (×23 611).');
  assert.match(describeNeed(needs(COSTS['statue-1'], Object.assign({}, SHOTS, { 'Pishalvite Bars': 0 }))), /Pishalvite Bars \(aucune pour l’instant, il en faut 55 oc\).*Encore à saisir : Wonderland Veins/);
  const storm = needs(COSTS['w4-storm'], SHOTS);
  assert.strictEqual(storm.partial, true); // Lunar Sunfish non saisi
  assert.ok(storm.lines.find(l => l.r === 'Warfront Veins').ok);
  assert.strictEqual(storm.lines.find(l => l.r === 'Orion').ok, false);
  assert.strictEqual(needs(COSTS['w4-w2x'], { Gems: 2e5, 'Pishalvite Bars': 1e30, 'Teatimium Bars': 1e30 }).ready, true);
});

test('les champs proposés suivent les 4 prochains achats', () => {
  const names = nextResources(gemPlan(dec)).map(x => x.r);
  assert.deepStrictEqual(names.sort(), ['Chronite Bars', 'Draco', 'Hattium Bars', 'Neon Veins', 'Pishalvite Bars', 'Planetary Jellyfish',
    'Sagittarius', 'Teatimium Bars', 'Wonderland Veins'].sort());
  assert.ok(RESOURCES.length >= 25 && RESOURCES.every(x => x.group && x.icon));
});

test('rythme : saisi, puis mesuré, puis Freebies seules', () => {
  assert.strictEqual(gemRate({ manualPerDay: 150000, stats: dec }).source, 'manual');
  const m = gemRate({ history: [{ t: 0, gems: 100000 }, { t: 2 * DAY, gems: 500000 }], stats: dec });
  assert.deepStrictEqual([m.source, m.perDay], ['measured', 200000]);
  const spent = gemRate({ history: [{ t: 0, gems: 900000 }, { t: DAY, gems: 300000 }], stats: dec });
  assert.strictEqual(spent.source, 'freebies');
  const close = gemRate({ history: [{ t: 0, gems: 1 }, { t: 3600000, gems: 9999 }], stats: dec });
  assert.strictEqual(close.source, 'freebies'); // relevés à moins de 6 h
  assert.ok(spent.perDay > 5000 && spent.perDay < 9000, String(spent.perDay));
  assert.strictEqual(gemRate({}).source, null);
});

test('capacité de bombes : base 109 586, dont 97 % de Battery Bomb, charges Cherry sur la Gem Bomb', () => {
  const B = bombCapacity(dec);
  assert.strictEqual(B.cap, 500961);
  assert.strictEqual(Math.round(B.base), 109586);
  assert.strictEqual(B.battery, 106707);
  assert.ok(B.batteryShare > 0.97 && B.batteryShare < 0.98);
  assert.strictEqual(B.cherry.target, 'gem');
  assert.deepStrictEqual(B.cherry.d20conds.map(c => c.ok), [true, false, true, true, undefined]); // Mincer, Nature, D20 38/38, 3x 28/28, Free Bomb
  assert.match(B.cherry.reason, /Reste à faire : Statue of Nature du Monde 4\./);
  assert.strictEqual(B.goldenGemBomb, true);
  const by = id => B.sources.find(s => s.id === id);
  assert.strictEqual(by('crab').status, 'done');
  assert.strictEqual(by('appetite').status, 'done');
  assert.strictEqual(by('crab-card').status, 'unknown');
});

test('cible des charges Cherry : Battery sous 100 000, D20 avec Mincer et Statue of Nature', () => {
  assert.strictEqual(bombCapacity({ bomb_capacity: 50000, bomb_cap_multiplier: 2 }).cherry.target, 'battery');
  const nodes = Array(70).fill(0); nodes[60] = 1;
  const d20 = bombCapacity({ bomb_capacity: 600000, bomb_cap_multiplier: 4, skill_tree_nodes_array: nodes, statue_3_set3: 1 });
  assert.strictEqual(d20.cherry.target, 'd20');
  assert.strictEqual(bombCapacity(early), null);
});

test('la sauvegarde du site emporte les saisies du guide', () => {
  assert.ok(SITE_STORAGE_KEYS.includes('iom-guide-inputs') && SITE_STORAGE_KEYS.includes('iom-guide-manual'));
});

test('saisie des nombres à la façon du jeu', () => {
  assert.strictEqual(parseGameNum('1,25 m'), 1250000);
  assert.strictEqual(parseGameNum('1 200 000'), 1200000);
  assert.strictEqual(parseGameNum('750k'), 750000);
  assert.strictEqual(parseGameNum('2.5M'), 2500000);
  assert.strictEqual(parseGameNum('334sx'), 334e21);
  assert.strictEqual(parseGameNum('35.4udc'), 35.4e36);
  assert.strictEqual(parseGameNum(''), null);
  assert.strictEqual(parseGameNum('abc'), null);
  assert.strictEqual(parseGameNum('12zz'), null);
});

test('relevés de gemmes : un relevé dans l’heure remplace le précédent', () => {
  const v = {};
  addGemReading(v, 100, 0); addGemReading(v, 200, 30 * 60000); addGemReading(v, 300, 2 * 3600000);
  assert.deepStrictEqual(v.gems.map(x => x.gems), [200, 300]);
  setResource(v, 'Draco', 5); setResource(v, 'Orion', 7); setResource(v, 'Draco', '');
  assert.deepStrictEqual(guideInputs(v), { prismCap: null, stocks: { Orion: 7, Gems: 300 } });
});

test('guide : plafond du Prism saisi, et ce qui bloque l’étape Wonderland', () => {
  const step = (G, id) => G.stages.flatMap(s => s.items).find(i => i.id === id);
  assert.strictEqual(step(guideFor(dec, {}, { prismCap: 15 }), 'w4-prism').status, 'done');
  const p30 = step(guideFor(dec, {}, { prismCap: 30 }), 'w4-prism');
  assert.deepStrictEqual([p30.status, p30.progress], ['todo', 'grade 15 / plafond 30']);
  const G = guideFor(dec, {}, { stocks: SHOTS });
  const w = G.now.find(i => i.id === 'w4-wonder');
  assert.strictEqual(w.need.blocker.r, 'Hattium Bars');
  assert.ok(G.routine.some(r => r.title === 'Bombes' && /Gem Bomb/.test(r.text)));
});
