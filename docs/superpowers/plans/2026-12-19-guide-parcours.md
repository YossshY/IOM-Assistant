# Guide de parcours — plan d'implémentation

> Exécution : en natif dans la session (même façon de faire que le « Stratège » du 18/12).

**Objectif :** une page d'accueil « Guide » qui dit quoi faire ensuite, dans l'ordre, d'après l'export et les guides du wiki.

**Architecture :** moteur de règles par phase en modules ES (`src/guide/`), branché dans `app.js` comme une page de plus (`#page-guide`). Les badges de menu sont calculés à partir du champ `menu` de chaque étape.

**Tech :** HTML/CSS/JS modules sans build ; tests `node --test`.

**Spec :** `docs/superpowers/specs/2026-12-19-guide-parcours-design.md`

## Contraintes globales

- Libellés en français ; noms du jeu en anglais.
- Aucune valeur inventée : statut `unknown` (« à vérifier ») quand l'export ne prouve rien.
- Thème : variables CSS existantes (`--panel`, `--line`, `--gold`…), police Press Start 2P, `.panel` / `.pixbtn`.
- Les images viennent de `assets/` (wiki, CC BY-NC-SA).

## Points de vigilance (testés)

1. Export de début de partie (Monde 1) : aucune étape du W3/W4, aucune quête W4.
2. Export sans `worlds_unlocked` : monde estimé, et quêtes W4 seulement si `world_4_quest_progress > 0`.
3. Première visite (aucun export en mémoire) : le Guide invite à importer et ne plante pas.
4. `localStorage` indisponible : cases manuelles inactives, guide toujours affiché.
5. Version plus récente que v2.2.64 : avertissement, guide affiché.

---

### Tâche 1 : moteur de parcours

**Fichiers :** créer `src/guide/data.js`, `src/guide/engine.js`, `src/guide/engine.test.mjs` ; ajouter `samples/exportstats-v2.2.64.json`.

**Interfaces produites :**
- `guideFor(stats) -> { stage, stages:[{key,label,link,current,past,items,tips,routine}], now:[item], quests:[q], obelisk, preview:[{level,text}] }`
- `item = { id, stage, group, menu, icon, title, detail, check, status:'done'|'todo'|'unknown', progress?, link }`
- `menuBadges(items, manual) -> { [menu]: n }`
- `veinsResearched(v) -> nombre`, `obeliskArmor(level)`, `excelDate(serial)`

**Tests :** palier du joueur (W4, Ob 66, quête 1) ; Wonderland `todo` (compteur 16) ; Prism `15/50` `todo` ; export W1 sans étape W3/W4 ; export sans `worlds_unlocked` ; `now` commence par la quête 2 ; badges `construct >= 1` ; date du 18/12/2026.

### Tâche 2 : page Guide et badges

**Fichiers :** `index.html` (section `#page-guide`, bouton de menu, CSS), `src/app.js` (`renderGuide`, démarrage depuis l'historique, cases manuelles `iom-guide-manual`).

**Vérification :** la page s'ouvre sur le Guide avec l'export en mémoire ; cocher une case la garde au rechargement ; un clic sur un badge ouvre le menu.

### Tâche 3 : lecture de l'export

**Fichiers :** `src/game/statsParser.js` (`time` = date, `obelisk_level`), `src/game/exportArrays.js` (filons = nombre), `src/game/playerMath.js` + `recommendationEngine.js` (armure sans réduction, repère Ob battu), `src/game/knowledgeBase.js` (v2.2.64), `src/app.js` (date d'export au lieu de « Temps du run »).

**Tests :** `node src/game/progress/run-tests.mjs` et `node check.mjs` restent verts.

### Tâche 4 : vérification et commit

Navigateur à ~1280 px et 400 px ; console sans erreur ; commit sur `guide-parcours`. Aucun push sans accord.
