# Page « Gemmes et bombes » — conception courte

Date : 19/12/2026. Approuvée par l'utilisateur (« Yes, build it ») après la proposition en 4 parties.

## Intention

L'utilisateur veut savoir comment gagner plus de gemmes et comment monter sa capacité de bombes (« combien je peux en stocker »), et pouvoir saisir les ressources que l'export ne contient pas (stock de gemmes) pour que le site dise quoi faire.

Constat qui oriente la page : à 500 961 de capacité, il a dépassé de loin le seuil (~100 000) au-delà duquel le guide Cherry Bomb du wiki conseille de ne plus nourrir la Battery Bomb. La page le dit, au lieu de pousser à monter encore la capacité.

## Contenu (une page, menu « Gemmes » dans la section Guide)

1. **Vos ressources hors export** : stock de gemmes (même valeur que le champ « Gems » de la page Stats), historique daté des relevés pour mesurer le gain par jour, gain par jour saisi à la main (prioritaire), plafond de grade actuel du Prism (rend l'étape Prism du guide exacte).
2. **Où vont vos gemmes** : les 17 achats en gemmes de la première partie du Monde 4, dans l'ordre du parcours (2x filons, 9 statues, 5 tributs), coûts du wiki (pages Construct et Fishing), statut lu dans l'export, total cumulé ; avec le stock : payable maintenant ou manque X, et jours au rythme connu.
3. **D'où elles viennent** : charges Cherry, Golden Gem Bomb (tribut 2 de Geoduck), farm en W3 avec Bear + Elixir + Frogger, vitesse de recharge, Freebies (estimation de `playerMath.estimateFreebieGemEv`).
4. **Capacité de bombes** : capacité = base × multiplicateur (export) ; part de la Battery Bomb ; sources du multiplicateur avec leur état (Crab, Statue of Appetite ; carte Crab, skins et pack payant non lisibles) ; cible des charges Cherry : Battery sous 100 000, Gem Bomb au-delà, D20 après Idle Obelisk Mincer + Statue of Nature + améliorations Workshop (ces dernières à vérifier) ; contrôle en jeu par l'option « temps jusqu'au plafond ».

La routine de farm du guide gagne une ligne « Bombes » (cible des charges Cherry).

## Règles

- Rythme de gemmes : saisi > mesuré (deux relevés à au moins 6 h d'écart, stock en hausse) > Freebies seules (présenté comme un plancher).
- Aucun coût inventé : seuls les coûts relevés sur le wiki ; les autres dépenses (générateur, lootbugs, améliorations à gemmes) sont citées sans chiffre.
- Statues : leur ordre de construction est aléatoire dans le jeu ; on compte les statues construites, pas lesquelles.

## Fichiers

- `src/guide/economy.js` : `gemPlan`, `gemRate`, `bombCapacity`, `cherryTarget` (fonctions pures) ; tests `src/guide/economy.test.mjs`.
- `src/guide/inputs.js` : stockage local `iom-guide-inputs` (historique de gemmes, gain/jour, plafond Prism).
- `src/guide/gems-view.js` : rendu de la page ; `index.html` (section, bouton, CSS) ; `src/app.js` (branchement, synchro du stock avec la page Stats).

## Décisions prises pendant la réalisation

- **Ressources du Monde 4 saisies** : l'utilisateur a envoyé ses captures du menu Currencies pendant la réalisation. La page propose donc un champ par ressource des coûts (filons, barres, étoiles, poissons) : d'abord celles des 4 prochains achats, les autres dans un volet. Format du jeu accepté (334sx, 4.20q, 1,25 q). Chaque achat dit ce qui le bloque le plus (« Le plus loin : Hattium Bars, ×23 611 à gagner ») ; la carte du guide aussi (« Vos réserves »).
- **Recherches de filons dans la liste** : Wonderland, Pirate et Arabian Veins (sans gemmes) sont placées avant les achats qu'elles débloquent ; la liste a 20 lignes, dont 17 en gemmes (21,08 M).
- **Délais** : avec les Freebies seules (pas encore deux relevés à 6 h d'écart), aucun délai n'est affiché (il serait de plusieurs milliers de jours, sans rapport avec le vrai gain) ; le texte donne le repère du guide de progression (~1,2 M par semaine en fin de Monde 3) et demande un second relevé.
- **Synchronisation** : le stock de gemmes saisi ici remplit aussi le champ « Gems » de la page Stats, et inversement.
- **Sous le Monde 4** : la page reste visible, avec un avertissement (le plan montre ce qui attend le joueur).
