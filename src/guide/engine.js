/* Moteur du guide : lecture de l'export, phase, étapes, quêtes, obélisque. Repris du « Stratège » (18/12/2026). */
import { D } from './data.js';
  const W = D.WIKI;
  const PG = W + 'Guides/Progression_Guide';
  const GG = W + 'Guides/Gem_Spending_Guide';

  /* ---------- Lecture ---------- */
  function excelDate(serial) {
    // jours depuis le 30/12/1899, heure locale de l'appareil -> on garde l'heure murale (UTC)
    return new Date(Date.UTC(1899, 11, 30) + serial * 86400000);
  }

  function parseExport(text) {
    if (typeof text !== 'string' || !text.trim()) return { ok: false, error: 'Rien à lire : collez le texte de l’export.' };
    let obj = null;
    try { obj = JSON.parse(text); } catch (e) {
      const a = text.indexOf('{'), b = text.lastIndexOf('}');
      if (a >= 0 && b > a) { try { obj = JSON.parse(text.slice(a, b + 1)); } catch (e2) { obj = null; } }
    }
    if (!obj || typeof obj !== 'object') return { ok: false, error: 'Ce texte n’est pas du JSON valide. Dans le jeu : Stats → « Export Stats to JSON », ou le code EXPORTSTATS, puis collez tout.' };
    let stats = obj.stats;
    if (Array.isArray(stats)) stats = Object.assign({}, ...stats.filter(x => x && typeof x === 'object'));
    if (!stats || typeof stats !== 'object') {
      if ('obelisk_level' in obj) stats = obj; else return { ok: false, error: 'Pas de bloc « stats » : est-ce bien un export d’Idle Obelisk Miner ?' };
    }
    const g = getter(stats);
    if (g('obelisk_level') === undefined && g('pickaxe_damage') === undefined)
      return { ok: false, error: 'Je ne trouve ni « obelisk_level » ni « pickaxe_damage » : ce n’est pas un export d’Idle Obelisk Miner.' };
    const warnings = [];
    const version = typeof obj.version === 'string' ? obj.version : null;
    if (!version) warnings.push('Version du jeu absente de l’export.');
    else if (cmpVersion(version, D.LATEST_KNOWN_VERSION) > 0) warnings.push(`Export en ${version}, plus récent que la ${D.LATEST_KNOWN_VERSION} connue de cette page : de nouvelles sources de bonus peuvent manquer.`);
    const time = typeof obj.time === 'number' ? obj.time : null;
    return { ok: true, data: { version, time, date: time ? excelDate(time) : null, stats }, warnings };
  }

  function cmpVersion(a, b) {
    const pa = String(a).replace(/^v/i, '').split('.').map(Number), pb = String(b).replace(/^v/i, '').split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const d = (pa[i] || 0) - (pb[i] || 0);
      if (d) return d;
    }
    return 0;
  }

  // Accès insensible à la casse, avec alias
  function getter(stats) {
    const m = {};
    for (const k of Object.keys(stats || {})) m[k.toLowerCase()] = stats[k];
    const g = (...keys) => {
      for (const k of keys) { const v = m[k.toLowerCase()]; if (v !== undefined && v !== null) return v; }
      return undefined;
    };
    g.num = (...keys) => { const v = g(...keys); return typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' && !isNaN(+v) ? +v : undefined); };
    g.arr = (...keys) => { const v = g(...keys); return Array.isArray(v) ? v : undefined; };
    g.at = (key, i) => { const a = g.arr(key); return a && typeof a[i] === 'number' ? a[i] : undefined; };
    g.raw = stats;
    return g;
  }

  /* ---------- Format ---------- */
  function fmt(x, digits) {
    if (x === undefined || x === null) return 'inconnu';
    if (typeof x === 'boolean') return x ? 'oui' : 'non';
    if (typeof x !== 'number' || !isFinite(x)) return String(x);
    const a = Math.abs(x);
    if (a >= 1e6) {
      const e = Math.floor(Math.log10(a));
      let m = x / Math.pow(10, e);
      m = Math.round(m * 100) / 100;
      return `${String(m).replace('.', ',')}e${e}`;
    }
    const d = digits !== undefined ? digits : (a >= 100 ? 0 : a >= 10 ? 1 : 2);
    return x.toLocaleString('fr-FR', { maximumFractionDigits: d });
  }

  function fmtDuration(seconds) {
    if (!(seconds > 0)) return '';
    const h = seconds / 3600;
    if (h >= 48) return `${fmt(h / 24, 0)} j`;
    if (h >= 1) return `${fmt(h, 0)} h`;
    return `${Math.max(1, Math.round(seconds / 60))} min`;
  }

  /* ---------- Accès métier ---------- */
  function helpers(g) {
    const statues = set => {
      const v = []; let any = false;
      for (let i = 0; i < 9; i++) { const x = g.num(`statue_${i}_set${set}`); if (x !== undefined) any = true; v.push(x); }
      return any ? v : undefined;
    };
    const count = (arr, pred) => arr ? arr.filter(x => typeof x === 'number' && pred(x)).length : undefined;
    const chal = g.arr('challenge_upgrades_array', 'challenge_rewards_array');
    return {
      ob: obLevel(g),
      worlds: g.num('worlds_unlocked'),
      wq: g.num('world_4_quest_progress'),
      bh: g.num('black_hole_level'),
      veins: g.num('vein_researched_array'),
      veins2x: g.num('vein_2x_spawn_array'),
      statues,
      pet: i => g.at('pet_array', i),
      petQ: i => g.at('pet_quest_array', i),
      pets: g.arr('pet_array'),
      skill: i => g.at('skill_tree_nodes_array', i),
      skills: g.arr('skill_tree_nodes_array'),
      star: i => g.at('stars_star_level_array', i),
      stars: g.arr('stars_star_level_array'),
      trib: i => g.at('fishing_legendary_tribute_levels_array', i),
      lcard: i => g.at('fishing_legendary_card_levels_array', i),
      notice: i => g.at('fishing_notices_array', i),
      idol: i => g.at('idols_array', i),
      suit: i => g.at('drones_suit_level_array', i),
      suitOwned: i => g.at('drones_suit_owned_array', i),
      grade: key => g.num(`${key}_fuel_grade`),
      equipped: key => g(`is_drone_${key}_equipped`),
      workshop: i => g.at('workshop_array', i),
      relic: i => g.at('relics_array', i),
      chal,
      count,
      dcMin: chal ? count(chal.slice(27, 52), x => x > 0) : undefined,
      droneCount: g.num('drone_count')
    };
  }

  /* ---------- Palier ---------- */
  const STAGES = {
    w1: { label: 'Monde 1 · Obélisques 0 à 19', link: PG + '#World_1' },
    w1c: { label: 'Monde 1 · Construct et cap sur le Monde 2', link: PG + '#Construct_(World_1)' },
    w2: { label: 'Monde 2', link: PG + '#World_2' },
    w3: { label: 'Monde 3', link: PG + '#World_3' },
    w4: { label: 'Monde 4', link: PG + '#World_4' }
  };
  const ORDER = ['w1', 'w1c', 'w2', 'w3', 'w4'];

  function stage(g) {
    const h = helpers(g);
    let world = h.worlds;
    const guessed = world === undefined;
    if (guessed) world = h.wq > 0 ? 4 : h.ob >= 64 ? 3 : h.ob >= 42 ? 2 : 1; // estimation prudente
    world = Math.max(1, Math.min(4, Math.round(world)));
    const key = world === 1 ? ((h.ob || 0) < 19 ? 'w1' : 'w1c') : 'w' + world;
    return { world, ob: h.ob, wq: h.wq, key, label: STAGES[key].label, link: STAGES[key].link, guessed };
  }

  /* Obélisques battus : obelisk_level (exports récents), sinon déduit du cap d'XP (+5 par obélisque,
     comme l'ancien site : 360 → 66 sur l'export du 18/12/2026 qui donne aussi obelisk_level = 66). */
  function obLevel(g) {
    const ob = g.num('obelisk_level');
    if (ob !== undefined) return ob;
    const cap = g.num('xp_level_cap');
    return cap !== undefined ? Math.max(0, Math.round((cap - 30) / 5)) : undefined;
  }

  /* ---------- Étapes ---------- */
  const st = (v, t) => v === undefined ? 'unknown' : (v >= t ? 'done' : 'todo');
  // Compteur de filons = NOMBRE de filons recherchés : le filon d'index i est recherché si i < valeur.
  // Le guide ExportStats dit « valeur >= index », mais le même joueur est resté à 16 (et à la quête 1)
  // du 6/10 au 18/12/2026 alors que la quête 2 (Wonderland, index 16) est « rapide » : 16 = mondes 1 à 3.
  const veinMet = (v, i) => v === undefined ? undefined : i < v;
  const vs = (v, i) => { const m = veinMet(v, i); return m === undefined ? 'unknown' : m ? 'done' : 'todo'; };
  const veinItem = (o, v, i) => Object.assign(o, { status: vs(v, i) });
  const all = (vals, t) => vals.some(v => v === undefined) ? 'unknown' : (vals.every(v => v >= t) ? 'done' : 'todo');
  const cnt = (arr, t, of) => {
    if (!arr) return { status: 'unknown' };
    const n = arr.filter(v => v !== undefined && v >= t).length;
    return { status: n >= of ? 'done' : 'todo', progress: `${n}/${of}` };
  };
  const skillItem = (id, stageKey, group, idx, why, link) => h => {
    const name = D.SKILLS[idx][0];
    return { id, stage: stageKey, group, title: `Compétence « ${name} »`, detail: why, status: st(h.skill(idx), 1), link: link || W + 'Skill-Tree' };
  };

  // Chaque règle : h => {id, stage, group, title, detail, status, progress?, link}
  const RULES = [
    /* ----- Monde 1 ----- */
    h => ({ id: 'w1-crab', stage: 'w1', group: 'Familiers', title: 'Crab niveau 3', detail: 'Demandé par le défi 21. Équipez le costume Bomb Bear pour le monter.', status: st(h.pet(0), 3), progress: h.pet(0) !== undefined ? `${h.pet(0)}/3` : undefined, link: W + 'Pets' }),
    h => ({ id: 'w1-dwarf', stage: 'w1', group: 'Familiers', title: 'Dwarf niveau 4', detail: 'Défi 39, et ses dégâts de pioche aident contre l’armure des obélisques.', status: st(h.pet(1), 4), progress: h.pet(1) !== undefined ? `${h.pet(1)}/4` : undefined, link: W + 'Pets' }),
    h => ({ id: 'w1-armor', stage: 'w1', group: 'Défis', title: 'Récompense de défi « Obelisk Armor −12 % »', detail: 'Dès 20 défis réussis. Indispensable pour franchir l’Obélisque 19.', status: h.chal ? st(h.chal[13], 1) : 'unknown', link: W + 'Challenges' }),
    h => ({ id: 'w1-freebie', stage: 'w1', group: 'Défis', title: 'Récompense « +1 gemme par Freebie Pack »', detail: 'Dès 24 défis. Passer de 5 à 6 gemmes par Freebie, c’est +20 % au début.', status: h.chal ? st(h.chal[17], 1) : 'unknown', link: GG }),
    skillItem('w1-gc', 'w1', 'Compétences à gemmes', 10, 'Revenu direct en gemmes. 250 gemmes (+750 de prérequis).', GG),
    skillItem('w1-ep', 'w1', 'Compétences à gemmes', 7, 'Progression plus rapide partout. 375 gemmes.', GG),
    skillItem('w1-jwf', 'w1', 'Compétences à gemmes', 12, 'Revenu direct en gemmes. 500 gemmes.', GG),
    skillItem('w1-chrono', 'w1', 'Compétences à gemmes', 15, 'Meilleurs gains hors ligne. 650 gemmes (+1 125).', GG),
    skillItem('w1-auto', 'w1', 'Compétences à gemmes', 21, 'Indispensable pour jouer la nuit / hors ligne. 1 250 gemmes (+750).', GG),
    skillItem('w1-free', 'w1', 'Compétences à gemmes', 25, 'Plus de gemmes. 1 500 gemmes (+1 500).', GG),
    skillItem('w1-gembomb', 'w1', 'Compétences à gemmes', 16, 'Grosse source de gemmes. 625 gemmes (+375).', GG),
    skillItem('w1-stonks', 'w1', 'Compétences à gemmes', 30, 'Plus de gemmes, d’objets et de reliques. 2 750 gemmes (+7 125).', GG),
    skillItem('w1-th', 'w1', 'Compétences à gemmes', 18, 'Fait du Freebie Pack votre source principale de coffres à reliques pour toute la partie. 875 gemmes.', GG),
    skillItem('w1-gas', 'w1', 'Drones', 31, 'Avec le générateur niveau 16, assez de charbon pour toutes les améliorations de charbon.', W + 'Drones'),

    /* ----- Monde 1 : Construct ----- */
    h => veinItem({ id: 'w1c-stone', stage: 'w1c', group: 'Construct', title: 'Débloquer les Stone Veins', detail: 'Ouvre les onglets Statues et Monument du Construct.', link: W + 'Construct' }, h.veins, 0),
    h => ({ id: 'w1c-penguin', stage: 'w1c', group: 'Familiers', title: 'Débloquer le familier Penguin', detail: 'Premier levier pour vos revenus de barres.', status: st(h.pet(4), 1), link: W + 'Pets' }),
    h => Object.assign({ id: 'w1c-statues', stage: 'w1c', group: 'Construct', title: 'Construire les 9 statues du Monde 1', detail: 'Ordre conseillé : milieu, bas-gauche, bas-milieu, milieu-droite, haut-gauche. Alternez statue → filon → statue.', link: GG }, cnt(h.statues(1), 1, 9)),
    h => ({ id: 'w1c-39', stage: 'w1c', group: 'Défis', title: '39 défis réussis avant le monument', detail: 'Le guide conseille d’avoir les 9 statues et 39 défis avant de partir. L’export ne permet pas de compter vos défis.', status: 'unknown', link: PG + '#Construct_(World_1)' }),
    h => ({ id: 'w1c-mon', stage: 'w1c', group: 'Construct', title: 'Construire le monument du Monde 2', detail: '2 000 gemmes plus des filons. Rien ne presse : le Monde 2 est bien plus dur.', status: st(h.worlds, 2), link: W + 'Construct' }),

    /* ----- Monde 2 ----- */
    h => Object.assign({ id: 'w2-gild', stage: 'w2', group: 'Construct', title: 'Dorer les 9 statues du Monde 1', detail: 'Plus facile après le monument grâce aux contrats et améliorations du Monde 2. Aussi demandé par le défi extrême 6.', link: PG + '#Construct_(World_2),_Gilded_Statues' }, cnt(h.statues(1), 2, 9)),
    h => ({ id: 'w2-totem', stage: 'w2', group: 'Familiers', title: 'Débloquer le 8e familier (Totem)', detail: 'Objectif du guide pendant les dorures.', status: st(h.pet(7), 1), link: W + 'Pets' }),
    h => ({ id: 'w2-tg', stage: 'w2', group: 'Étoiles', title: 'Débloquer Taurus et Gemini', detail: 'Les deux premières étoiles qui augmentent vos gains d’étoiles. 1 250 gemmes.', status: all([h.star(1), h.star(2)], 1), link: W + 'Stargazing' }),
    skillItem('w2-ctrlf', 'w2', 'Étoiles', 38, 'Suit automatiquement les étoiles toutes les 30 min, même hors ligne. 15 000 gemmes.', GG),
    h => ({ id: 'w2-vs', stage: 'w2', group: 'Étoiles', title: 'Débloquer Virgo et Scorpio', detail: 'Avec Taurus et Gemini, les étoiles qui accélèrent le plus le stargazing.', status: all([h.star(5), h.star(7)], 1), link: W + 'Stargazing' }),
    h => ({ id: 'w2-pisces', stage: 'w2', group: 'Étoiles', title: 'Monter la 12e étoile (Pisces)', detail: 'L’objectif principal du stargazing : elle aide à débloquer le 10e familier.', status: st(h.star(11), 1), link: PG + '#Stargazing_(World_2)' }),
    h => ({ id: 'w2-lepre', stage: 'w2', group: 'Familiers', title: 'Débloquer le 10e familier (Leprechaun)', detail: '', status: st(h.pet(9), 1), link: W + 'Pets' }),
    h => ({ id: 'w2-ec9', stage: 'w2', group: 'Étoiles', title: 'Taurus et Gemini niveau 15', detail: 'Défi extrême 9.', status: all([h.star(1), h.star(2)], 15), link: W + 'Challenges' }),
    h => ({ id: 'w2-void', stage: 'w2', group: 'Drones', title: 'Costume Void niveau 15', detail: 'Exigé par la quête de l’idole Dionysus (gros bonus aux drones).', status: st(h.suit(7), 15), progress: h.suit(7) !== undefined ? `${h.suit(7)}/15` : undefined, link: PG + '#Archaeology_(World_2)' }),
    skillItem('w2-tigtaw', 'w2', 'Statues platinées', 41, 'Débloque les cartes polychromes. 5 000 gemmes.', GG),
    skillItem('w2-three', 'w2', 'Statues platinées', 40, 'Un drone de plus. 5 000 gemmes.', GG),
    skillItem('w2-poly', 'w2', 'Statues platinées', 39, '6 250 gemmes.', GG),
    h => Object.assign({ id: 'w2-plat', stage: 'w2', group: 'Statues platinées', title: 'Platiner les 9 statues du Monde 1', detail: 'Cartes de minerais et barres dorées jusqu’à l’étage 60, Void + Chain équipés et alimentés, Bomb of Plenty auto sur l’étage 60, drones en pause pour que les bombes touchent.', link: W + 'Guides/Platinize_Statues' }, cnt(h.statues(1), 3, 9)),
    h => ({ id: 'w2-fwf', stage: 'w2', group: 'Pêche', title: 'Compétence « Fishing with Friends » niveau 3', detail: 'Méthode « lente » de pêche (avec Poseidon maxé).', status: st(h.skill(42), 3), link: PG + '#Fishing_(World_2)' }),
    h => ({ id: 'w2-two', stage: 'w2', group: 'Pêche', title: 'Compétence « With This Fish I Summon Two More Fish » niveau 3', detail: 'Méthode « rapide mais chère ».', status: st(h.skill(45), 3), link: PG + '#Fishing_(World_2)' }),
    h => ({ id: 'w2-guppy', stage: 'w2', group: 'Pêche', title: 'Carte Guppy polychrome (quai Lake)', detail: 'Débloque le gros bonus de l’idole Poseidon (+166 % de puissance de pêche des drones).', status: st(g_at(h, 'fishing_regular_card_array', 0), 3), link: PG + '#Fishing_(World_2)' }),
    h => ({ id: 'w2-mon', stage: 'w2', group: 'Construct', title: 'Monument du Monde 3', detail: 'Pas de précipitation : le Monde 3 a −30 % de vitesse de jeu, mauvais pour l’idle.', status: st(h.worlds, 3), link: PG + '#World_3_Monument' }),

    /* ----- Monde 3 ----- */
    skillItem('w3-respec', 'w3', 'Dégâts', 48, 'Permet de redistribuer vos points de contrats (re-spec gratuit, en nombre limité).', PG + '#Construct_(World_3),_Base_Statues'),
    h => veinItem({ id: 'w3-veins', stage: 'w3', group: 'Construct', title: 'Rechercher tous les filons du Monde 3 (jusqu’à Neon)', detail: '', progress: h.veins !== undefined ? `${Math.max(0, Math.min(5, h.veins - 11))}/5` : undefined, link: W + 'Veins' }, h.veins, 15),
    h => Object.assign({ id: 'w3-statues', stage: 'w3', group: 'Construct', title: 'Construire les 9 statues du Monde 3', detail: 'Avant de toucher aux tributs de pêche (guide de dépense des gemmes).', link: GG }, cnt(h.statues(2), 1, 9)),
    h => ({ id: 'w3-nibbles', stage: 'w3', group: 'Familiers', title: 'Mr Nibbles et sa quête', detail: '', status: all([h.pet(12), h.petQ(12)], 1), link: PG + '#Fishing_(World_3,_part_1)' }),
    h => ({ id: 'w3-angler', stage: 'w3', group: 'Pêche', title: 'Costume Angler niveau 15', detail: 'Équipez l’Angler, maxez son amélioration et son grade.', status: st(h.suit(8), 15), progress: h.suit(8) !== undefined ? `${h.suit(8)}/15` : undefined, link: PG + '#Fishing_(World_3,_part_1)' }),
    h => ({ id: 'w3-debuff', stage: 'w3', group: 'Pêche', title: 'Notice « −30 % vitesse du Monde 3 » retirée', detail: 'À faire au plus tôt.', status: st(h.notice(14), 1), link: PG + '#Fishing_(World_3,_part_1)' }),
    h => ({ id: 'w3-leg', stage: 'w3', group: 'Pêche', title: 'Premiers légendaires des quais 1, 2 et 4', detail: 'Rainbow Trout (minerais, barres), Dune’s Eelworm (portails dorés), Megalodon (étoiles).', status: all([h.trib(0), h.trib(1), h.trib(3)], 1), link: W + 'Fishing' }),
    h => ({ id: 'w3-stars', stage: 'w3', group: 'Étoiles', title: 'Débloquer les étoiles du Monde 3', detail: 'Orion, Hercules, Draco, Cetus, Phoenix. Priorité à Hercules et Phoenix.', ...cnt([13, 14, 15, 16, 17].map(i => h.star(i)).some(v => v === undefined) ? undefined : [13, 14, 15, 16, 17].map(i => h.star(i)), 1, 5), link: PG + '#Stargazing_(World_3)' }),
    h => ({ id: 'w3-trib2', stage: 'w3', group: 'Pêche', title: 'Tributs 2 de Rainbow Trout et Dune’s Eelworm', detail: 'Le tribut 2 de l’Eelworm permet aux buffs Elixir de faire des critiques (charbon infini).', status: all([h.trib(0), h.trib(1)], 3), link: PG + '#The_4th_Drone' }),
    h => ({ id: 'w3-cthulhu', stage: 'w3', group: 'Pêche', title: 'Tribut 2 de Cthulhu → 4e drone', detail: 'À prioriser. Les 750 000 gemmes piquent, mais ça vaut le coup.', status: st(h.trib(5), 3), link: PG + '#The_4th_Drone' }),
    h => ({ id: 'w3-midas', stage: 'w3', group: 'Drones', title: 'Amélioration du drone Midas (notice de pêche)', detail: 'Ensuite, Elixir + Starburst + Midas pour farmer les étoiles.', status: st(h.notice(19), 1), link: PG + '#Black_Hole_and_oh,_my,_it\'s_full_of_stars' }),
    h => Object.assign({ id: 'w3-gild', stage: 'w3', group: 'Construct', title: 'Dorer les 9 statues du Monde 3', detail: 'Deux statues, puis autre chose, puis deux statues… Dino niveau 10 conseillé à ce stade.', link: GG }, cnt(h.statues(2), 2, 9)),
    h => ({ id: 'w3-bh', stage: 'w3', group: 'Étoiles', title: 'Débloquer le trou noir', detail: 'Entre la 8e statue dorée et la 3e platinée. Puis suivez ses paliers pour débloquer les Lootfrogs.', status: st(h.bh, 1), link: W + 'Stargazing#Black_Hole' }),
    h => Object.assign({ id: 'w3-plat', stage: 'w3', group: 'Construct', title: 'Platiner les 9 statues du Monde 3', detail: 'En parallèle des améliorations de notices tier 2 et des premiers tributs légendaires tier 2.', link: GG }, cnt(h.statues(2), 3, 9)),
    h => ({ id: 'w3-ob64', stage: 'w3', group: 'Dégâts', title: 'Passer l’Obélisque 64', detail: 'Mur d’armure de 62 à 66 : forcez jusqu’à 64 pour ses nœuds de compétences, gardez 65–66 pour plus tard.', status: st(h.ob, 64), link: PG + '#Obelisks_62_to_66,_the_armor_wall' }),
    skillItem('w3-flame', 'w3', 'Cartes infernales', 53, 'Cartes infernales de filons : nécessaires pour le monument du Monde 4 dans un délai raisonnable.', PG + '#Infernal_Cards'),
    skillItem('w3-astral', 'w3', 'Cartes infernales', 54, 'Cartes infernales d’étoiles : nécessaires pour les niveaux du trou noir.', PG + '#Infernal_Cards'),
    h => {
      const ids = [15, 26, 27, 28];
      const v = ids.map(i => h.relic(i));
      const n = v.some(x => x === undefined) ? undefined : v.reduce((a, b) => a + b, 0);
      return { id: 'w3-div', stage: 'w3', group: 'Reliques', title: '10 reliques divines, puis reroll pour la répartition', detail: 'Visez le plafond de Supernova Multipliers quand vous farmez les étoiles et Rainbow Floor Multi pour les minerais. Rainbow Floor Chance est le seul sans plafond.', status: st(n, 10), progress: n !== undefined ? `${n}/10` : undefined, link: PG + '#Divine_Chests_and_rerolling' };
    },
    h => ({ id: 'w3-geoduck', stage: 'w3', group: 'Archéologie', title: 'Tribut 1 de Glimmering Geoduck (quai Cave)', detail: 'Améliore le gain de fragments : gardez vos secondes d’archéologie pour après.', status: st(h.trib(6), 2), link: PG + '#Archaeology,_idols_and_Ascension_preparation' }),
    h => ({ id: 'w3-dino', stage: 'w3', group: 'Archéologie', title: 'Quête Dino niveau 8 à 10 avant l’Ascension', detail: 'Build fragments jusqu’à Aphrodite ~400, puis build quête Dino.', status: st(h.petQ(11), 8), progress: h.petQ(11) !== undefined ? `${h.petQ(11)}/8` : undefined, link: PG + '#Archaeology,_idols_and_Ascension_preparation' }),
    h => ({ id: 'w3-talos', stage: 'w3', group: 'Archéologie', title: 'Idole Talos vers 600', detail: 'Pour le plafond de carburant qui débloque les cartes infernales de drones (avec le générateur 30).', status: st(h.idol(21), 600), progress: h.idol(21) !== undefined ? `${h.idol(21)}/600` : undefined, link: PG + '#Archaeology,_idols_and_Ascension_preparation' }),
    h => ({ id: 'w3-gen30', stage: 'w3', group: 'Drones', title: 'Générateur de carburant niveau 30', detail: 'Environ 1,23 million de gemmes depuis le niveau 22. Pas d’urgence, mais à planifier. (Niveau absent de l’export.)', status: 'unknown', link: PG + '#Fuel_generator' }),
    h => ({ id: 'w3-bh12', stage: 'w3', group: 'Familiers', title: 'Trou noir niveau 12 (Mr Nibbles +2 niveaux)', detail: 'La voie conseillée pour atteindre les 310 niveaux de familiers.', status: st(h.bh, 12), progress: h.bh !== undefined ? `${h.bh}/12` : undefined, link: PG + '#Pets_and_Divine_Challenges' }),
    h => {
      const s = h.pets ? h.pets.slice(0, 14).reduce((a, b) => a + (b || 0), 0) : undefined;
      return { id: 'w3-butterfly', stage: 'w3', group: 'Familiers', title: 'Débloquer Butterfly', detail: 'Demande 310 niveaux de familiers au total.', status: st(h.pet(14), 1), progress: s !== undefined ? `${s}/310 niveaux` : undefined, link: PG + '#Pets_and_Divine_Challenges' };
    },
    h => ({ id: 'w3-dc8', stage: 'w3', group: 'Défis', title: 'Défis divins 4 et 8 (prestiges)', detail: 'DC4 : 12 prestiges après l’étage 102. DC8 : 33 prestiges au niveau 330+. Profitez-en pour monter Dwarf, Rabbit et Happy-Bot.', status: st(h.dcMin, 8), progress: h.dcMin !== undefined ? `≥ ${h.dcMin}/8` : undefined, link: W + 'Challenges' }),
    h => ({ id: 'w3-mon', stage: 'w3', group: 'Construct', title: 'Monument du Monde 4', detail: 'Le Monde 4 démarre à −80 % de vitesse : ne vous précipitez pas.', status: st(h.worlds, 4), link: PG + '#Speed_debuff' }),

    /* ----- Monde 4 ----- */
    h => {
      const v = [26, 27, 28, 29, 30].map(i => h.workshop(i));
      const known = v.every(x => x !== undefined);
      const n = known ? v.filter(x => x > 0).length : undefined;
      return { id: 'w4-ws', stage: 'w4', group: 'Dégâts', title: 'Atelier, onglet World 4 : Pickaxe & Bomb Damage et les 4 autres', detail: '+0,10x de dégâts de pioche et de bombes par niveau (max 52) : un vrai levier contre l’armure. Puis Starfruit, Bomb of Plenty Multi, Bomb Recharge, Lootfrog Loot. Coûts : voir l’Atelier.', status: known ? (n === 5 ? 'done' : 'todo') : 'unknown', progress: known ? `${n}/5 commencées` : undefined, link: W + 'Workshop' };
    },
    // Plafond 50 = base 10 + Dionysus 5 + Mnemosyne 5 + carte 10 + défi divin 5 + Statue of Semblance 10
    // + tribut 1 de Blackened Basker 5 (page Drones du wiki). L'export ne donne pas le plafond actuel :
    // sous 10 (plafond de base) c'est sûrement à faire, au-delà c'est à vérifier dans le jeu.
    h => ({ id: 'w4-prism', stage: 'w4', group: 'Drones', title: 'Grade du drone Prism à son plafond actuel', detail: 'Le guide : si le Prism est sous-niveau, vous n’êtes pas prêt ; retournez en W3 monter ses niveaux de grade (drone équipé et alimenté) avant de farmer les minerais du W4. Le plafond (50 au maximum) monte avec les idoles Dionysus et Mnemosyne, la carte du Prism, un défi divin, la Statue of Semblance et le tribut 1 de Blackened Basker : comparez votre grade au plafond affiché dans le menu Drones.', status: h.grade('prism') === undefined ? 'unknown' : h.grade('prism') < 10 ? 'todo' : 'unknown', progress: h.grade('prism') !== undefined ? `grade ${h.grade('prism')}` : undefined, link: W + 'Drones#Drone_Suit_Grade_Caps' }),
    h => veinItem({ id: 'w4-wonder', stage: 'w4', group: 'Filons', title: 'Rechercher les Wonderland Veins', detail: 'Quête 2. Rapide, sauf si les Neon Veins manquent : c’est elles qu’il faut farmer.', link: PG + '#The_World_Quests,_part_1' }, h.veins, 16),
    h => {
      const keys = ['chain', 'veinseeker', 'void', 'prism'];
      const v = keys.map(k => h.equipped(k));
      const known = v.every(x => typeof x === 'boolean');
      const n = known ? v.filter(Boolean).length : undefined;
      return { id: 'w4-drones', stage: 'w4', group: 'Drones', title: 'Drones de farm du W4 : Chain, Veinseeker, Void, Prism', detail: 'Le set conseillé pour les minerais et filons du Monde 4 (pour les gemmes, revenez en W3 avec Bear + Elixir + Frogger).', status: known ? (n === 4 ? 'done' : 'todo') : 'unknown', progress: known ? `${n}/4 équipés` : undefined, link: PG + '#General_Early_Advice' };
    },
    h => veinItem({ id: 'w4-w2x', stage: 'w4', group: 'Filons', title: '2x Wonderland Veins', detail: 'Pas obligatoire, mais utile pour les quêtes 4 et 5.', link: PG + '#The_World_Quests,_part_1' }, h.veins2x, 16),
    h => veinItem({ id: 'w4-pirate', stage: 'w4', group: 'Filons', title: 'Rechercher les Pirate Veins', detail: 'Au plus tôt (quête 10).', link: PG + '#The_World_Quests,_part_1' }, h.veins, 17),
    h => veinItem({ id: 'w4-p2x', stage: 'w4', group: 'Filons', title: '2x Pirate Veins', detail: 'Aide beaucoup pour les statues 5 et 6.', link: PG + '#The_first_wall:_WQ14_and_DC13' }, h.veins2x, 17),
    h => veinItem({ id: 'w4-arabian', stage: 'w4', group: 'Filons', title: 'Rechercher les Arabian Veins', detail: 'Quête 16. Ensuite l’étage 121 devient meilleur que 115.', link: PG + '#After_unlocking_Arabian_Veins' }, h.veins, 18),
    h => ({ id: 'w4-storm', stage: 'w4', group: 'Pêche', title: 'Tribut 2 de Storm Serpent (quai Sky)', detail: 'Cetus +10 niveaux de plafond. Le tribut 1 donne Crab +5 niveaux.', status: st(h.trib(8), 3), link: W + 'Fishing' }),
    h => ({ id: 'w4-cheese', stage: 'w4', group: 'Pêche', title: 'Tribut 1 de Melting Gibbous (quai Solaris)', detail: 'Ordre conseillé : Gibbous T1 → Basker T1 → Basker T2. Gibbous T2 est moyen.', status: st(h.trib(9), 2), link: PG + '#General_Early_Advice' }),
    h => ({ id: 'w4-basker1', stage: 'w4', group: 'Pêche', title: 'Tribut 1 de Blackened Basker (quai Galaxy)', detail: 'Nécessaire pour avancer le DC13.', status: st(h.trib(10), 2), link: PG + '#The_World_Quests,_part_3' }),
    h => ({ id: 'w4-basker2', stage: 'w4', group: 'Pêche', title: 'Tribut 2 de Blackened Basker → 5e drone', detail: 'Débloque aussi l’idole Hadès : gardez des secondes d’archéologie pour les cartes infernales juste après.', status: st(h.trib(10), 3), link: W + 'Drones' }),
    h => ({ id: 'w4-but20', stage: 'w4', group: 'Familiers', title: 'Butterfly niveau 20', detail: 'Requis pour Rhino. Gardez le Frogger actif (hors W4 de préférence) pour monter Butterfly et sa quête.', status: st(h.pet(14), 20), progress: h.pet(14) !== undefined ? `${h.pet(14)}/20` : undefined, link: PG + '#Speed_on_W4,_part_2' }),
    h => ({ id: 'w4-butq', stage: 'w4', group: 'Familiers', title: 'Quête Butterfly niveau 8', detail: 'Quasi obligatoire pour le DC15 et les quêtes 18 et 26.', status: st(h.petQ(14), 8), progress: h.petQ(14) !== undefined ? `${h.petQ(14)}/8` : undefined, link: PG + '#Speed_on_W4,_part_2' }),
    h => ({ id: 'w4-erid', stage: 'w4', group: 'Étoiles', title: 'Débloquer Eridanus', detail: 'Quête 5. Verrouillable sur l’étage 115 (Star Wish).', status: st(h.star(18), 1), link: PG + '#General_Early_Advice' }),
    h => ({ id: 'w4-erid14', stage: 'w4', group: 'Étoiles', title: 'Eridanus niveau 14 ou plus', detail: '+0,10 % de Super Stonks par niveau : clé du DC14. Au-delà de 17, le gain ne rembourse plus le temps.', status: st(h.star(18), 14), progress: h.star(18) !== undefined ? `${h.star(18)}/14` : undefined, link: PG + '#DC14' }),
    h => ({ id: 'w4-combat', stage: 'w4', group: 'Construct', title: 'Statue of Combat (Monde 4)', detail: '+2 % d’Ultra Stonks, base de la stratégie DC14 (avec le trou noir 17).', status: (() => { const s = h.statues(3); return s ? st(s[2], 1) : 'unknown'; })(), link: PG + '#DC14' }),
    h => ({ id: 'w4-bh18', stage: 'w4', group: 'Étoiles', title: 'Trou noir niveau 18 (idole Hyperion), puis 19 (Arcanist)', detail: 'Le trou noir 17 donne aussi +2 % d’Ultra Stonks.', status: st(h.bh, 18), progress: h.bh !== undefined ? `${h.bh}/18` : undefined, link: PG + '#Preparing_for_Arcanist' }),
    h => ({ id: 'w4-bear', stage: 'w4', group: 'Cartes infernales', title: 'Carte infernale du Bear Drone avant l’Obélisque 70', detail: 'Idéalement toutes les cartes de drones en infernal. (Cartes absentes de l’export.)', status: 'unknown', link: PG + '#Preparing_for_Arcanist' }),
    h => ({ id: 'w4-rhino', stage: 'w4', group: 'Familiers', title: 'Débloquer Rhino', detail: 'Butterfly au max + les +5 Dwarf du DC13 (ou +5 Butterfly de la quête 19).', status: st(h.pet(15), 1), link: PG + '#Preparing_for_Arcanist' }),
    h => ({ id: 'w4-dc13', stage: 'w4', group: 'Défis', title: 'Défi divin 13 (Eridanus radiants)', detail: 'Long : à faire en même temps que la quête 14. Requis pour Rhino.', status: st(h.dcMin, 13), progress: h.dcMin !== undefined ? `≥ ${h.dcMin}/13` : undefined, link: PG + '#The_first_wall:_WQ14_and_DC13' }),
    h => ({ id: 'w4-ob70', stage: 'w4', group: 'Dégâts', title: 'Obélisque 70 : Arcanist', detail: 'Pas besoin de dépasser l’étage 120 avant.', status: st(h.ob, 70), link: W + 'Arcanist' })
  ];

  function g_at(h, key, i) { return h._g.at(key, i); }

  const TIPS = {
    w1: ['Entrez tous les codes ; réclamez le Freebie Pack dès que possible.', 'Cartes à l’Obélisque 15 : dorez d’abord les cartes Freebie et Stonks.', 'Bloqué avant l’Obélisque 19 ? Pickaxe Damage au max dans le Store, Dwarf, armure −12 % (Prestige tier 3 et défis), Upgrades et Contrats.'],
    w1c: ['Construct = premier mur : remplissez les menus plutôt que de forcer les obélisques.', 'Dorez une carte de minerai ou de barre si vous l’attendez plus longtemps que des gemmes.'],
    w2: ['Gardez les Super Stars pour les Upgrades qui les demandent.', 'Achetez les buffs Lootbug 2x Speed et 10x Bomb Speed dès que possible.'],
    w3: ['Faites tout en parallèle : pêche, archéologie et étoiles.', 'Lootbugs : 10x Bomb Recharge (rentable en gemmes), coffres à reliques, ticks de pêche, secondes d’archéologie.', 'Pour les tributs légendaires : Starfruit et Ice Cream en farm, Cosmic Candy sur un crit 3x Super Stars.'],
    w4: ['Le Monde 4 démarre à −80 % de vitesse : ne farmez pas les gemmes en W4, retournez en W3.', 'Étages 115 et 121 : les meilleurs des pires. 115 d’abord ; 121 dès que vous le tuez en un coup.', 'Inutile de dépasser l’étage 120 avant l’Obélisque 70.', 'Gardez les Cosmic Candy jusqu’à leur version dorée (quête 20).']
  };

  function checklist(g) {
    const h = helpers(g); h._g = g;
    const out = [];
    for (const r of RULES) {
      try {
        const it = r(h);
        if (it.status === undefined) it.status = 'unknown';
        out.push(it);
      } catch (e) { /* une règle ne doit jamais casser la page */ }
    }
    return out;
  }

  // Étapes pertinentes : palier courant + rattrapage des paliers précédents ; jamais de paliers futurs
  function plan(g) {
    const s = stage(g);
    const items = checklist(g);
    const idx = ORDER.indexOf(s.key);
    const byStage = ORDER.map((k, i) => ({
      key: k, label: STAGES[k].label, link: STAGES[k].link, tips: TIPS[k], current: i === idx, past: i < idx,
      items: items.filter(it => it.stage === k)
    })).filter((x, i) => i <= idx);
    return { stage: s, stages: byStage };
  }

  /* ---------- Quêtes du Monde 4 ---------- */
  function worldQuests(g) {
    const h = helpers(g); h._g = g;
    if (stage(g).world < 4) return [];
    const done = h.wq;
    const w4 = h.statues(3);
    const built = w4 ? w4.filter(x => x >= 1).length : undefined;
    const gilded = w4 ? w4.filter(x => x >= 2).length : undefined;
    const ge = (v, t) => v === undefined ? undefined : v >= t;
    const met = {
      2: veinMet(h.veins, 16), 5: ge(h.star(18), 1), 6: ge(built, 1), 8: ge(built, 2), 10: veinMet(h.veins, 17),
      11: ge(h.pet(14), 5), 13: ge(h.grade('prism'), 10), 14: ge(built, 4), 15: ge(h.pet(14), 10), 16: veinMet(h.veins, 18),
      // 4 : 25 oc de barres Pishalvite (absent de l'export) → non évalué
      19: ge(built, 6), 21: ge(built, 9), 23: ge(h.star(19), 1), 24: ge(h.star(20), 1), 25: ge(h.pet(15), 3),
      26: ge(h.petQ(14), 8), 27: ge(gilded, 2), 28: ge(gilded, 5), 29: ge(h.pet(15), 10), 30: ge(gilded, 9)
    };
    return D.WORLD_QUESTS.map(q => {
      let status;
      if (done !== undefined && q.n <= done) status = 'done';
      else if (done !== undefined && q.n === done + 1) status = met[q.n] ? 'ready' : 'next';
      else status = met[q.n] ? 'met' : 'todo';
      return Object.assign({}, q, { status, met: met[q.n] });
    });
  }

  /* ---------- Obélisque ---------- */
  function obeliskArmor(level) {
    if (level <= 1) return 5;
    if (level <= 60) return Math.round(10 * Math.pow(2.8, level - 1));
    return 6.42e28 * Math.pow(9.5, level - 61);
  }
  function obeliskHp(level) {
    if (level <= 60) return 100000 * Math.pow(2.8, level - 1);
    return 2.026e33 * Math.pow(30, level - 61);
  }
  function obelisk(g) {
    const ob = obLevel(g);
    if (ob === undefined) return null;
    const next = Math.round(ob) + 1;
    const red = g.num('obelisk_armor_reduction');
    const armor = obeliskArmor(next);
    const effArmor = armor * (1 - (red || 0));
    const prevArmor = ob >= 1 ? obeliskArmor(Math.round(ob)) : undefined;
    const dmg = g.num('pickaxe_damage');
    const reward = D.OB_REWARDS.find(r => r.level === next) || null;
    const unlock = D.OB_UNLOCKS[next] || null;
    const upcoming = [];
    for (let l = next; l <= next + 5; l++) if (D.OB_UNLOCKS[l]) upcoming.push({ level: l, text: D.OB_UNLOCKS[l] });
    return {
      level: ob, next, armor, effArmor, prevArmor, step: prevArmor ? armor / prevArmor : undefined, reduction: red, hp: obeliskHp(next), dmg,
      ratio: dmg !== undefined ? dmg / armor : undefined, reward, unlock, upcoming, known: next <= 75
    };
  }

  /* ---------- Systèmes ---------- */
  function systems(g) {
    const h = helpers(g); h._g = g;
    const statueSets = [1, 2, 3].map(set => ({
      world: D.STATUE_WORLD[set], values: h.statues(set),
      names: D.STATUES[set]
    }));
    const pets = D.PETS.map((name, i) => ({ name, level: h.pet(i), quest: h.petQ(i) }));
    const drones = D.DRONES.map((d, i) => ({
      name: d.name, owned: h.suitOwned(i), suit: h.suit(i), grade: h.grade(d.key), equipped: h.equipped(d.key),
      fueled: g(`is_drone_${d.key}_equipped_and_fueled`)
    }));
    const docks = D.DOCKS.map((d, i) => {
      const cards = g.arr('fishing_regular_card_array');
      return { dock: d.dock, legend: d.legend, tribute: h.trib(i), card: h.lcard(i), fish: cards ? cards.slice(i * 4, i * 4 + 4) : undefined };
    });
    const stars = D.STARS.map((s, i) => ({ name: s.name, max: s.max, level: h.star(i) }));
    const skillsArr = h.skills;
    const skills = skillsArr ? {
      have: skillsArr.filter(x => x > 0).length, total: skillsArr.length,
      missing: skillsArr.map((v, i) => ({ i, v })).filter(x => !(x.v > 0)).map(x => ({ i: x.i, name: (D.SKILLS[x.i] || [`Nœud n°${x.i}`])[0], ob: (D.SKILLS[x.i] || [])[1] }))
    } : undefined;
    let chal;
    if (h.chal) {
      const R = D.CHALLENGE_REWARDS;
      const reg = R.regular.map(([n, m], i) => ({ name: n, max: m, v: h.chal[i] }));
      const ext = R.extreme.map(([n, m], i) => ({ name: n, max: m, v: h.chal[18 + i] }));
      const div = R.divine.map((n, i) => ({ name: n, max: 1, v: h.chal[27 + i] }));
      chal = { reg, ext, div, dcMin: h.dcMin, nextDc: h.dcMin !== undefined && h.dcMin < 25 ? { n: h.dcMin + 1, text: D.DIVINE_CHALLENGES[h.dcMin] } : null };
    }
    const edges = v => {
      if (v === undefined) return {};
      const n = Math.max(0, Math.min(21, Math.floor(v)));
      return { last: n > 0 ? D.VEINS[n - 1] : null, next: n <= 20 ? D.VEINS[n] : null };
    };
    const veins = h.veins !== undefined ? Object.assign({ researched: h.veins, x2: h.veins2x, x2edges: edges(h.veins2x) }, edges(h.veins)) : undefined;
    const idols = (g.arr('idols_array') || []).map((v, i) => ({ name: D.IDOLS[i] || `Idole n°${i}`, v })).filter(x => x.v > 0);
    const relics = (g.arr('relics_array') || []).slice(0, D.RELICS.length).map((v, i) => ({ tier: D.RELICS[i][0], name: D.RELICS[i][1], v }));
    const inc = g.num('bomb_workshop_cap_increase');
    const workshop = (g.arr('workshop_array') || []).slice(0, D.WORKSHOP.length).map((v, i) => {
      const w = D.WORKSHOP[i];
      const cap = w.max > 1 && inc !== undefined ? Math.max(1, w.max - 22 + inc) : w.max;
      return { name: w.name, world: w.world, v, max: w.max, cap, ob: w.ob, locked: h.ob !== undefined && w.ob > h.ob };
    });
    const timers = (key, names) => (g.arr(key) || []).map((v, i) => ({ name: names[i], seconds: v })).filter(x => x.name && x.seconds > 0);
    const buffs = timers('lootbug_and_elixir_uptime_array', D.BUFFS);
    const items = timers('item_uptime_array', D.ITEMS);
    return { statueSets, pets, drones, docks, stars, skills, chal, veins, idols, relics, workshop, buffs, items, droneCount: h.droneCount };
  }

  /* ---------- Comparaison ---------- */
  const DIFF_KEYS = [
    ['obelisk_level', 'Niveau d’obélisque'], ['world_4_quest_progress', 'Quêtes du Monde 4'], ['black_hole_level', 'Trou noir'],
    ['pickaxe_damage', 'Dégâts de pioche'], ['bomb_damage', 'Dégâts de bombe'], ['game_speed_multi', 'Vitesse de jeu'],
    ['ore_sell_price_multi', 'Prix de vente des minerais'], ['bar_output_multi', 'Production de barres'],
    ['vein_income_multi', 'Revenu des filons'], ['all_star_multi', 'Multiplicateur d’étoiles'],
    ['star_supernova_multi', 'Supernova multi'], ['fishing_income_multi', 'Revenu de pêche'], ['fishing_rod_power', 'Puissance de canne'],
    ['golden_floor_multi', 'Golden floor multi'], ['rainbow_floor_multi', 'Rainbow floor multi'], ['galactic_floor_multi', 'Galactic floor multi'],
    ['prestige_point_multi', 'Points de prestige'], ['experience_multi', 'Expérience'], ['bomb_capacity', 'Capacité de bombes'],
    ['freebie_gems_bonus', 'Gemmes par Freebie (bonus)'], ['stonks_chance', 'Chance de Stonks'], ['super_stonks_chance', 'Chance de Super Stonks'],
    ['ultra_stonks_chance', 'Chance d’Ultra Stonks'], ['lootfrogs_caught', 'Lootfrogs attrapées'], ['drone_count', 'Drones']
  ];
  function diff(oldStats, newStats) {
    const a = getter(oldStats), b = getter(newStats);
    const out = [];
    for (const [k, label] of DIFF_KEYS) {
      const x = a.num(k), y = b.num(k);
      if (x === undefined || y === undefined || x === y) continue;
      out.push({ key: k, label, before: x, after: y, ratio: x > 0 ? y / x : undefined });
    }
    return out;
  }

  export { parseExport, getter, fmt, fmtDuration, excelDate, cmpVersion, stage, checklist, plan, worldQuests, obelisk, obeliskArmor, obeliskHp, systems, diff, STAGES, ORDER };
