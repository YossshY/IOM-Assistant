# Guide de parcours — conception

Validée le 19/12/2026 (choix « le parcours dans l'ordre », sans arbitrages chiffrés).

## Intention

Transformer IOM-Assistant en guide qui dit **exactement quoi faire ensuite** dans Idle Obelisk Miner, d'après l'export du joueur et les guides du wiki, sans perdre le thème pixel qui rappelle le jeu.

Pourquoi : avancer plus vite sans relire les guides du wiki ni deviner où l'on en est. L'ancien moteur de graphe ne dit plus rien après le monument du Monde 4 (« Tu as déjà ça » partout pour un joueur à l'Ob 66).

## Objectifs

- **Page d'accueil « Guide »** (premier menu), avec :
  - un bandeau « Où vous en êtes » : monde, obélisque, quêtes du Monde 4 /30, phase ;
  - « Maintenant » : 3 à 5 actions, chacune avec une image du jeu, le menu concerné, la raison, comment savoir que c'est fait, et le lien wiki ;
  - « Parcours » : toute la phase en cours, dans l'ordre, cochée d'après l'export, avec cases manuelles. Phases passées repliées ; aperçu de la suite (Ob 70 Arcanist, Enchanted/Candyland) ;
  - « Routine de farm » : étage, drones, ce qu'on fait en attendant ;
  - mur de l'obélisque (corrigé) et les 30 quêtes du Monde 4.
- **Badges sur les icônes de menu** : nombre d'étapes à faire dans ce menu.
- **Corrections de lecture de l'export** :
  - `time` est une date (jours Excel depuis le 30/12/1899), pas une durée de prestige ;
  - `obelisk_level` est lu quand il existe ;
  - le compteur de filons est un **nombre** de filons. Preuve : le même joueur est resté à 16 et à la quête 1 du 6/10 au 18/12, alors que la quête 2 (Wonderland) est dite rapide ;
  - le mur d'armure compare d'abord à l'obélisque déjà battu (×9,5 au-delà de 61). La réduction `obelisk_armor_reduction` n'est pas appliquée (4 sources au wiki, cumul inconnu) ;
  - v2.2.64 ajoutée aux versions connues.

## Non-objectifs

- Pas d'arbitrage chiffré (« achetez X avant Y ») ni de saisie de stocks pour le guide.
- Pas de réécriture des menus existants ni du moteur de graphe : il reste dans le code et dans le menu Stats, mais n'est plus l'accueil.

## Contraintes

- Site statique, modules ES, sans build ni dépendance. Tests en `node` pur.
- Thème existant : Press Start 2P, panneaux bordeaux, cadres pixel.
- Images du wiki sous CC BY-NC-SA : attribution, pas d'usage commercial.
- Ne rien inventer : ce que l'export ne dit pas est « à vérifier », avec une case manuelle.

## Approches considérées

1. **Étendre le moteur de graphe** (Goal/Condition) jusqu'au Monde 4 et à l'Arcanist. Rigoureux, mais très coûteux : chaque arête doit être sourcée. C'est aussi lui qui s'est arrêté au monument W4.
2. **Règles par phase** (reprises du « Stratège » fait le 18/12, 83 règles testées sur 3 exports), enrichies de l'image, du menu et du « comment vérifier ». **Retenue** : rapide, fiable, chaque étape cite sa source.
3. Arbitrages chiffrés : écartés par le joueur (option 2).

## Décisions de l'implémenteur (à relire)

- Le grade du Prism est jugé « proche du max » à partir de 45/50 (plafond wiki 50).
- Le moteur de règles est porté en module ES `src/guide/`, ses tests en `node --test`.
- Le popup WIP est conservé, mais il ne s'ouvre plus quand un export est déjà chargé.

## Décisions prises pendant la réalisation (19/12/2026)

- **Police** : Press Start 2P reste pour les titres, étiquettes et boutons ; les textes longs du guide sont en VT323 (police pixel aux chiffres nets ; Pixelify Sans, essayée d'abord, confondait 5/S et 2/8 dans les coûts).
- **Prism** : le plafond de grade 50 cumule 7 sources (base 10, Dionysus, Mnemosyne, carte, défi divin, Statue of Semblance, tribut 1 de Basker). L'export ne donne pas le plafond actuel : l'étape est « à faire » sous le grade 10, « à vérifier » au-delà.
- **Obélisque des vieux exports** : sans `obelisk_level`, déduit du cap d'XP ((cap − 30) / 5), comme l'ancien site.
- **Cases manuelles** : au prochain import, l'export fait foi pour les étapes qu'il sait lire ; les cases des étapes « à vérifier » restent.
- **Téléphone** : sous 720 px, le menu de droite devient un tiroir ouvert par un bouton « MENU » (avec le total des badges). L'ancien menu fixe prenait la moitié de l'écran et coupait des icônes.
- **Obélisque** : plus de comparaison « pioche contre armure ». `pickaxe_damage` ne compte pas les objets de combat (1,19e32 a battu l'Ob 66 à 4,97e33 d'armure). Le repère est le saut d'armure depuis le dernier obélisque battu (×9,5 après l'Ob 61), dans le guide comme dans le tableau de bord.
- **Malus de vitesse du Monde 4** : −10 % aux quêtes 1, 4, 7, 12, 15 et 23 (lu dans la liste des quêtes).
- **Vieux exports** dont les stats sont une liste d'objets : remis à plat avant lecture par le guide.
- Les coûts affichés (filons, tributs) viennent des pages Construct et Fishing du wiki ; la quête 4 (25 oc de barres Pishalvite) n'est pas évaluée, l'export ne contient pas les stocks.
