/* ============================================================
   statsParser.js — Parsing dynamique de exportstats
   ============================================================ */
import {
  ALL_KNOWN_KEYS, STATS_CATALOG, GAME_VERSIONS, LATEST_KNOWN_VERSION,
  PRESTIGE, STATUE_EXPORT, OBELISK,
} from './knowledgeBase.js';

/**
 * parseExportStats(rawText) -> { ok, version, stats, unknownKeys, categorized, error }
 */
export function parseExportStats(rawText) {
  let raw;
  try { raw = JSON.parse(rawText); }
  catch (e) { return { ok:false, error:'JSON invalide — vérifie que tu as copié l\'intégralité du résultat d\'exportstats.' }; }

  if (!raw.stats || typeof raw.stats !== 'object')
    return { ok:false, error:'Ce JSON ne contient pas de bloc "stats". Es-tu sûr qu\'il vient de la fonction exportstats ?' };

  const version = typeof raw.version === 'string' ? raw.version : 'inconnue';
  const stats = raw.stats;

  const knownKeys = Object.keys(stats);
  const unknownKeys = knownKeys.filter(k => !ALL_KNOWN_KEYS.has(k));

  const categorized = {};
  for (const [cat, map] of Object.entries(STATS_CATALOG)) {
    categorized[cat] = {};
    for (const key of Object.keys(map)) if (key in stats) categorized[cat][key] = stats[key];
  }
  categorized.autres = {};
  for (const k of unknownKeys) categorized.autres[k] = stats[k];

  const versionKnown = !!GAME_VERSIONS[version];

  return {
    ok: true,
    version,
    versionKnown,
    isNewerThanKB: versionKnown ? false : compareVersions(version, LATEST_KNOWN_VERSION) > 0,
    importedAt: new Date().toISOString(),
    // raw.time est la date de l'export au format Excel (jours depuis le 30/12/1899), pas une durée :
    // l'export d'octobre 2026 donne 46301 (= 06/10/2026), celui de décembre 46374 (= 18/12/2026).
    time: typeof raw.time === 'number' && isFinite(raw.time) ? raw.time : null,
    playtimeSeconds: null,
    rawVersionFields: Object.keys(raw).filter(k => k !== 'stats'),
    stats,
    unknownKeys,
    categorized,
    statCount: knownKeys.length,
  };
}

export function compareVersions(a, b) {
  const pa = a.replace(/^v/, '').split('.').map(Number);
  const pb = b.replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i]||0) - (pb[i]||0);
    if (d) return d;
  }
  return 0;
}

/**
 * statue_{0-8}_set{1|2|3} → { num:1-27, state:0-3 }
 * set1=W1 (1-9), set2=W3 (10-18), set3=W4 (19-27)
 */
export function parseStatuesFromStats(stats) {
  const out = {};
  for (let i = 0; i < 9; i++) {
    for (const set of [1, 2, 3]) {
      const key = `statue_${i}_set${set}`;
      if (!(key in stats)) continue;
      const num = STATUE_EXPORT.numFrom(i, set);
      out[num] = Math.max(0, Math.min(3, Math.round(+stats[key] || 0)));
    }
  }
  return out;
}

/** Infère monuments / monde max depuis l'export (sans inventer de niveaux artefacts). */
export function inferWorldProgress(stats, statueStates) {
  const hasW3Statue = Object.entries(statueStates).some(([n, st]) => +n >= 10 && +n <= 18 && st >= 1);
  const hasW4Statue = Object.entries(statueStates).some(([n, st]) => +n >= 19 && st >= 1);
  const w4Signal = hasW4Statue
    || (stats.prismatic_floor_chance ?? 0) > 0
    || (stats.prism_fuel_grade ?? 0) > 0
    || stats.is_drone_prism_equipped === true;

  const monuments = {
    2: hasW3Statue || (stats.rainbow_floor_chance ?? 0) > 0 || (stats.fishing_rod_power ?? 0) > 0,
    3: hasW3Statue || (stats.galactic_floor_chance ?? 0) > 0,
    4: w4Signal,
  };
  let maxWorld = 1;
  if (monuments[2]) maxWorld = 2;
  if (monuments[3]) maxWorld = 3;
  if (monuments[4]) maxWorld = 4;

  /* v2.2.20+ : worlds_unlocked est le nombre de mondes, plus fiable que les signaux. */
  if (stats.worlds_unlocked != null && Number.isFinite(+stats.worlds_unlocked)) {
    const n = Math.max(1, Math.min(4, Math.round(+stats.worlds_unlocked)));
    return {
      monuments: { 2: n >= 2, 3: n >= 3, 4: n >= 4 },
      maxWorld: n,
      w4Open: n >= 4,
    };
  }
  return { monuments, maxWorld, w4Open: !!w4Signal };
}

export function deriveProfile(parsed) {
  const s = parsed.stats;
  const cap = s.xp_level_cap ?? null;
  // obelisk_level (export récent) = obélisques battus ; sinon on le déduit du cap d'XP.
  const ob = s.obelisk_level != null && Number.isFinite(+s.obelisk_level) ? Math.round(+s.obelisk_level)
    : cap != null ? PRESTIGE.obeliskFromCap(cap) : null;
  const armorRed = s.obelisk_armor_reduction ?? 0;
  const pick = s.pickaxe_damage ?? null;
  // Armure de base (sans la réduction : le wiki ne dit pas comment ses sources se cumulent).
  const nextArmor = ob != null ? OBELISK.armor(ob + 1) : null;
  const obeliskStep = ob != null && ob >= 1 ? OBELISK.armor(ob + 1) / OBELISK.armor(ob) : null;
  const statueStates = parseStatuesFromStats(s);
  const worlds = inferWorldProgress(s, statueStates);

  return {
    version: parsed.version,
    obeliskLevel: ob,
    xpLevelCap: cap,
    pickaxeDamage: pick,
    bombDamage: s.bomb_damage ?? null,
    ppMulti: s.prestige_point_multi ?? null,
    armorReduction: armorRed,
    nextObeliskArmor: nextArmor,
    /** Armure de l'OB suivant ÷ armure du dernier OB battu (×2,8 jusqu'à 60, ×9,5 après). */
    obeliskStep,
    /** Inconnu : pickaxe_damage ne compte pas les objets de combat (1,19e32 a battu l'OB 66 à 4,97e33). */
    canDamageNext: null,
    exportTime: parsed.time ?? null,
    statueStates,
    monuments: worlds.monuments,
    maxWorld: worlds.maxWorld,
    w4Open: worlds.w4Open,
    hasStonks: (s.stonks_chance ?? 0) > 0,
    currentFloor: s.current_floor != null ? Math.round(+s.current_floor) : null,
    worldsUnlocked: s.worlds_unlocked != null ? Math.round(+s.worlds_unlocked) : null,
    blackHoleLevel: s.black_hole_level != null ? Math.round(+s.black_hole_level) : null,
    w4QuestProgress: s.world_4_quest_progress != null ? Math.round(+s.world_4_quest_progress) : null,
  };
}
