/* Tests du guide : node --test src/guide/guide.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { guideFor, menuBadges, statsOf, excelDate } from './guide.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = f => JSON.parse(fs.readFileSync(path.join(root, 'samples', f), 'utf8'));
const dec = load('exportstats-v2.2.64.json');   // joueur, 18/12/2026
const oct = load('exportstats-v2.2.30.json');   // même joueur, 06/10/2026
const wiki = load('exportstats-wiki-example-v2.2.20.json');
const early = load('exportstats-early-test.json');

test('export du 18/12 : Monde 4, Ob 66, quête 1, date', () => {
  const G = guideFor(statsOf(dec));
  assert.deepStrictEqual([G.stage.world, G.stage.ob, G.stage.wq, G.stage.key], [4, 66, 1, 'w4']);
  assert.strictEqual(excelDate(dec.time).toISOString().slice(0, 10), '2026-12-18');
  assert.strictEqual(G.malus, -70);
});

test('filons comptés en nombre : 16 = mondes 1 à 3, Wonderland à faire', () => {
  const G = guideFor(statsOf(dec));
  const it = G.stages.flatMap(s => s.items);
  const by = id => it.find(i => i.id === id);
  assert.strictEqual(by('w3-veins').status, 'done');
  assert.strictEqual(by('w4-wonder').status, 'todo');
  assert.ok(by('w4-wonder').cost.includes('Neon Veins'));
  assert.strictEqual(G.quests[1].status, 'next');
  assert.strictEqual(G.quests[1].met, false);
});

test('Prism : grade 15, plafond actuel inconnu → à vérifier', () => {
  const it = guideFor(statsOf(dec)).stages.flatMap(s => s.items).find(i => i.id === 'w4-prism');
  assert.strictEqual(it.progress, 'grade 15');
  assert.strictEqual(it.status, 'unknown');
});

test('Maintenant : la quête 2 d’abord (via Wonderland), 5 actions, pas de doublon', () => {
  const G = guideFor(statsOf(dec));
  assert.strictEqual(G.now[0].id, 'w4-wonder');
  assert.strictEqual(G.now[0].quest, 2);
  assert.strictEqual(G.now.length, 5);
  assert.strictEqual(new Set(G.now.map(x => x.id)).size, 5);
  assert.ok(G.now.every(x => x.status === 'todo'));
});

test('case manuelle : l’étape passe en fait et sort de « Maintenant »', () => {
  const G = guideFor(statsOf(dec), { 'w4-prism': true });
  const it = G.stages.flatMap(s => s.items).find(i => i.id === 'w4-prism');
  assert.strictEqual(it.status, 'done');
  assert.ok(!G.now.some(x => x.id === 'w4-prism'));
});

test('badges : Construct et Pets ont des étapes à faire', () => {
  const b = menuBadges(guideFor(statsOf(dec)));
  assert.ok(b.construct >= 1 && b.pets >= 1, JSON.stringify(b));
});

test('routine W4 : étage de farm selon Eridanus', () => {
  const r = guideFor(statsOf(dec)).routine.map(x => x.text).join(' ');
  assert.ok(/jusqu’à Eridanus/.test(r));
  const w = guideFor(statsOf(wiki)).routine.map(x => x.text).join(' ');
  assert.ok(/121/.test(w)); // exemple du wiki : Arabian recherché
});

test('export d’octobre (v2.2.30, sans obelisk_level) : Ob 65 par le cap d’XP, Prism 0 à faire', () => {
  const G = guideFor(statsOf(oct));
  assert.strictEqual(G.stage.key, 'w4');
  assert.strictEqual(G.stage.ob, 65);
  assert.strictEqual(G.obelisk.next, 66);
  const p = G.stages.flatMap(s => s.items).find(i => i.id === 'w4-prism');
  assert.deepStrictEqual([p.progress, p.status], ['grade 0', 'todo']);
});

test('export v2.2.6 (ni obelisk_level ni worlds_unlocked) : Ob 64, Monde 3 estimé', () => {
  const G = guideFor(statsOf(load('exportstats-v2.2.6.json')));
  assert.deepStrictEqual([G.stage.ob, G.stage.key, G.stage.guessed], [64, 'w3', true]);
  assert.deepStrictEqual(G.quests, []);
});

test('début de partie : Monde 1, aucune étape W2+, pas de quête W4', () => {
  const G = guideFor(statsOf(early));
  assert.strictEqual(G.stage.key, 'w1');
  assert.deepStrictEqual(G.stages.map(s => s.key), ['w1']);
  assert.deepStrictEqual(G.quests, []);
  assert.ok(G.preview.length >= 1);
});

test('export sans worlds_unlocked : pas de quêtes W4', () => {
  const G = guideFor({ obelisk_level: 30, pickaxe_damage: 1e9 });
  assert.deepStrictEqual(G.quests, []);
});

test('toutes les images référencées existent', () => {
  for (const raw of [dec, oct, wiki, early]) {
    const G = guideFor(statsOf(raw));
    const icons = [...G.stages.flatMap(s => s.items), ...G.now, ...G.routine].map(x => x.icon).filter(Boolean);
    for (const ic of icons) assert.ok(fs.existsSync(path.join(root, ic)), ic);
  }
});

test('malus de vitesse W4 : −10 % aux quêtes 1, 4, 7, 12, 15 et 23', () => {
  const G = guideFor(statsOf(wiki)); // exemple du wiki : quête 23 faite
  assert.strictEqual(G.malus, -20);
  assert.ok(G.routine[0].text.includes('1, 4, 7, 12, 15 et 23'), G.routine[0].text);
});
