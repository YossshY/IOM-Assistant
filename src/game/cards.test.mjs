/* Tests de la liste des cartes : node --test src/game/cards.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_CARDS, FISH_CARDS, ARCH_CARDS, STAR_CARDS, MISC_CARDS, visibleCards } from './cardsData.js';
import { CARD_SETS } from './cards.js';
import { applyExportArrays } from './exportArrays.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dec = JSON.parse(fs.readFileSync(path.join(root, 'samples', 'exportstats-v2.2.64.json'), 'utf8')).stats;

test('44 poissons dans l’ordre de l’export, 4 par quai, mondes des quais', () => {
  assert.strictEqual(FISH_CARDS.length, 44);
  assert.strictEqual(dec.fishing_regular_card_array.length, 44);
  assert.deepStrictEqual([0, 7, 35, 36, 39, 43].map(i => [FISH_CARDS[i].name, FISH_CARDS[i].dock, FISH_CARDS[i].world]), [
    ['Guppy', 'Lake', 2], ['Scarabshoe Crab', 'Desert', 2], ['Lunar Sunfish', 'Sky', 3],
    ['Lanternfish Comet', 'Solaris', 4], ['Planetary Jellyfish', 'Solaris', 4], ['Dark Matter Blackdragon', 'Galaxy', 4]]);
});

test('les 12 anciennes cartes de poissons gardent leur id (états enregistrés conservés)', () => {
  const ids = new Set(FISH_CARDS.map(c => c.id));
  for (const id of ['fish_guppy', 'fish_golden_trout', 'fish_catfish', 'fish_gammangler', 'fish_lantern', 'fish_lunar', 'fish_molten',
    'fish_planetary', 'fish_shock', 'fish_frost_spear', 'fish_frost_crab', 'fish_scarab']) assert.ok(ids.has(id), id);
});

test('l’import lit les 44 cartes de poissons de l’export', () => {
  const col = { cards: { fish_guppy: 1, misc_freebie: 3 } };
  applyExportArrays(col, dec);
  assert.strictEqual(col.cards.fish_guppy, 3);
  assert.strictEqual(col.cards.fish_lantern, 3);            // index 36
  assert.strictEqual(col.cards.fish_planetary, 2);          // index 39
  assert.strictEqual(col.cards.fish_dark_matter_blackdragon, 2); // index 43
  assert.strictEqual(col.cards.misc_freebie, 3);            // les autres cartes ne bougent pas
});

test('archéologie : 28 cartes (7 raretés × 4 tiers), étoiles Corvus et Hydra, 5 Misc ajoutées', () => {
  assert.strictEqual(ARCH_CARDS.length, 28);
  assert.deepStrictEqual([ARCH_CARDS[0].name, ARCH_CARDS[27].name], ['Tier 1 Dirt', 'Tier 4 Divine']);
  assert.strictEqual(ARCH_CARDS[27].effect[3], 'All Mod Chances +0.5%');
  assert.deepStrictEqual(STAR_CARDS.slice(-2).map(c => [c.name, c.world]), [['Corvus', 4], ['Hydra', 4]]);
  const misc = MISC_CARDS.map(c => c.name);
  for (const n of ['Rainbow Ore', 'Tap Tap', 'Tellacon', 'Buns', 'Pet Pet', 'Void Portal', 'Lootfrog']) assert.ok(misc.includes(n), n);
});

test('chaque carte a un id unique, une catégorie affichée et une image présente', () => {
  const ids = ALL_CARDS.map(c => c.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  const sets = new Set(CARD_SETS.map(s => s.id));
  assert.ok(ALL_CARDS.every(c => sets.has(c.cat)));
  const missing = ALL_CARDS.filter(c => c.icon && !fs.existsSync(path.join(root, c.icon))).map(c => c.icon);
  assert.deepStrictEqual(missing, []);
  assert.strictEqual(visibleCards(4).length, ALL_CARDS.length);
});

test('ordre du menu Cards du jeu (captures de décembre 2026)', async () => {
  const { VEIN_CARDS, BOMB_CARDS } = await import('./cardsData.js');
  const ids = (list, n) => list.slice(0, n).map(c => c.id.replace(/^[a-z]+_/, ''));
  assert.deepStrictEqual(ids(VEIN_CARDS, 16), ['stone', 'magma', 'virtual', 'space', 'cloud', 'atomic', 'deepsea', 'beach', 'valley',
    'jungle', 'volcano', 'jurassic', 'roman', 'industrial', 'warfront', 'neon']);
  assert.deepStrictEqual(ids(BOMB_CARDS, 13).slice(9), ['battery', 'd20', 'veinmorpher', 'founders']);
  assert.deepStrictEqual(ids(MISC_CARDS, 36).slice(18), ['archabil', 'goldvein', 'rainbowvein', 'gleamvein', 'fuel', 'bluecow', 'alex',
    'frozenara', 'celio', 'vydn', 'lute', 'julk', 'tellacon', 'buns', 'petpet', 'rod', 'code', 'pizza']);
  assert.strictEqual(MISC_CARDS.length, 50);
});
