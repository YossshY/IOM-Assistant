/* ============================================================
   view.js — Rendu de la page Guide (HTML). La logique est dans guide.js.
   ============================================================ */
import { guideFor, menuBadges, statsOf, MENUS, excelDate, cmpVersion, LATEST_KNOWN_VERSION } from './guide.js';
import { describeNeed } from './economy.js';
import { loadInputs, guideInputs } from './inputs.js';

const MANUAL_KEY = 'iom-guide-manual';
const WIKI = 'https://shminer.miraheze.org/wiki/';

/** Après un nouvel export : on oublie les cases manuelles des étapes que l'export sait lire
    (il fait foi), on garde celles qu'il ne voit pas (« à vérifier »). */
export function pruneManual(stats) {
  const m = loadManual();
  if (!Object.keys(m).length || !stats) return;
  const G = guideFor(statsOf({ stats }) || {}, {});
  for (const it of G.stages.flatMap(s => s.items)) if (m[it.id] && it.status !== 'unknown') delete m[it.id];
  saveManual(m);
}

export function loadManual() {
  try { return JSON.parse(localStorage.getItem(MANUAL_KEY) || '{}') || {}; } catch { return {}; }
}
function saveManual(m) {
  try { localStorage.setItem(MANUAL_KEY, JSON.stringify(m)); return true; } catch { return false; }
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Nombres à la façon du jeu (abréviations du modèle ShortNum du wiki). */
const SUF = ['', 'k', 'm', 'b', 't', 'q', 'qi', 'sx', 'sp', 'oc', 'no', 'dc', 'udc', 'ddc', 'tdc', 'qadc', 'qidc', 'sxdc'];
export function gameNum(x) {
  if (x === undefined || x === null || !isFinite(x)) return '?';
  const a = Math.abs(x);
  if (a < 1000) return x.toLocaleString('fr-FR', { maximumFractionDigits: a < 10 ? 2 : 0 });
  const k = Math.min(SUF.length - 1, Math.floor(Math.log10(a) / 3));
  const m = x / Math.pow(10, 3 * k);
  return `${m.toLocaleString('fr-FR', { maximumFractionDigits: m < 10 ? 2 : m < 100 ? 1 : 0 })} ${SUF[k]}`;
}
const sci = x => { const e = Math.floor(Math.log10(Math.abs(x))); return `${(x / 10 ** e).toFixed(2).replace('.', ',')}e${e}`; };

const STATUS = {
  done: { mark: '✓', cls: 'done', label: 'Fait' },
  todo: { mark: '', cls: 'todo', label: 'À faire' },
  unknown: { mark: '?', cls: 'unknown', label: 'À vérifier dans le jeu' },
};

function img(src, cls = '') { return src ? `<img class="${cls}" src="${esc(src)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : ''; }

function whereChip(it) { return it.where ? `<span class="g-where">📍 ${esc(it.where)}</span>` : ''; }
function progChip(it) { return it.progress ? `<span class="g-prog">${esc(it.progress)}</span>` : ''; }

function actionCard(it, n) {
  const menu = it.menu && MENUS[it.menu];
  const tags = [it.quest && it.kind !== 'quest' ? `<span class="g-tag q">Quête ${it.quest}</span>` : '', it.catchUp ? '<span class="g-tag c">Rattrapage</span>' : ''].join('');
  return `<article class="g-act" data-id="${esc(it.id)}">
    <div class="g-act-ic"><span class="g-num">${n}</span>${img(it.icon)}</div>
    <div class="g-act-bd">
      <h3>${tags}${esc(it.title)}</h3>
      <div class="g-meta">${whereChip(it)}${progChip(it)}</div>
      ${it.detail ? `<p class="g-txt">${esc(it.detail)}</p>` : ''}
      ${it.cost ? `<p class="g-cost"><b>Coût</b> ${esc(it.cost)}</p>` : ''}
      ${describeNeed(it.need) ? `<p class="g-need"><b>Vos réserves</b> ${esc(describeNeed(it.need))}</p>` : ''}
      <div class="g-btns">
        ${menu ? `<button class="pixbtn ghost" data-g-go="${esc(it.menu)}">Voir ${esc(menu.label)}</button>` : ''}
        ${it.link ? `<a class="pixbtn ghost" href="${esc(it.link)}" target="_blank" rel="noopener">Wiki ↗</a>` : ''}
        ${it.kind === 'quest' ? '' : `<button class="pixbtn gold" data-g-tick="${esc(it.id)}">C’est fait</button>`}
      </div>
    </div>
  </article>`;
}

function stepRow(it) {
  const s = STATUS[it.status] || STATUS.unknown;
  const src = it.status === 'done' ? (it.manual ? 'coché à la main' : 'lu dans l’export') : s.label;
  const canTick = it.status !== 'done' || it.manual;
  return `<li class="g-step ${s.cls}">
    <details>
      <summary>
        <button class="g-box ${s.cls}${it.manual ? ' manual' : ''}" ${canTick ? `data-g-tick="${esc(it.id)}"` : 'disabled'} title="${esc(src)}" aria-label="${esc(src)}">${s.mark}</button>
        ${img(it.icon, 'g-step-ic')}
        <span class="g-step-tt">${esc(it.title)}</span>
        ${progChip(it)}
      </summary>
      <div class="g-step-bd">
        <div class="g-meta">${whereChip(it)}<span class="g-src">${esc(src)}</span></div>
        ${it.detail ? `<p class="g-txt">${esc(it.detail)}</p>` : ''}
        ${it.cost ? `<p class="g-cost"><b>Coût</b> ${esc(it.cost)}</p>` : ''}
        <div class="g-btns">
          ${it.menu && MENUS[it.menu] ? `<button class="pixbtn ghost" data-g-go="${esc(it.menu)}">Voir ${esc(MENUS[it.menu].label)}</button>` : ''}
          ${it.link ? `<a class="pixbtn ghost" href="${esc(it.link)}" target="_blank" rel="noopener">Wiki ↗</a>` : ''}
        </div>
      </div>
    </details>
  </li>`;
}

function progressBar(done, total) {
  const p = total ? Math.round(100 * done / total) : 0;
  return `<div class="g-bar" role="img" aria-label="${done} étapes faites sur ${total}"><i style="width:${p}%"></i><span>${done}/${total}</span></div>`;
}

function hero(G, meta) {
  const s = G.stage, ob = G.obelisk;
  const date = Number.isFinite(meta.time) ? excelDate(meta.time) : null;
  const dateTxt = date ? date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'date inconnue';
  const newer = meta.version && /^v?\d/.test(meta.version) && cmpVersion(meta.version, LATEST_KNOWN_VERSION) > 0;
  const tiles = [
    ['Phase', s.label + (s.guessed ? ' (estimée)' : '')],
    ['Obélisque', s.ob !== undefined ? `${s.ob} battus · prochain : ${s.ob + 1}` : 'inconnu'],
  ];
  if (s.world >= 4) tiles.push(['Quêtes du Monde 4', `${s.wq ?? 0}/30`], ['Vitesse en W4', `${G.malus} %`]);
  else if (ob && ob.dmg !== undefined) tiles.push(['Dégâts de pioche', gameNum(ob.dmg)]);
  tiles.push(['Export', `${dateTxt} · ${meta.version || '?'}`]);
  return `<div class="panel g-hero">
    <h2>Où vous en êtes</h2>
    <div class="g-tiles">${tiles.map(([k, v]) => `<div class="g-tile"><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('')}</div>
    ${newer ? `<p class="g-warn">Export du jeu en ${esc(meta.version)}, plus récent que la version relue sur le wiki (${esc(LATEST_KNOWN_VERSION)}) : de nouvelles stats peuvent être ignorées.</p>` : ''}
    ${date && (Date.now() - date.getTime()) > 7 * 86400000 ? `<p class="g-warn">Cet export date du ${esc(dateTxt)}. Réimportez-en un récent pour un guide à jour ; en attendant, cochez ce que vous avez fait depuis.</p>` : ''}
  </div>`;
}

function nowPanel(G) {
  if (!G.now.length) return `<div class="panel"><h2>Maintenant</h2><p class="g-txt">Rien d’urgent dans l’export pour cette phase. Voyez la routine de farm et ce qui vient ensuite.</p></div>`;
  return `<div class="panel g-now"><h2>Maintenant</h2>
    <p class="g-lead">Dans cet ordre. La quête du Monde 4 en cours passe d’abord ; viennent ensuite les étapes de la phase, puis le rattrapage.</p>
    ${G.now.map((it, i) => actionCard(it, i + 1)).join('')}
  </div>`;
}

function pathPanel(G) {
  const cur = G.stages.find(s => s.current);
  const past = G.stages.filter(s => s.past);
  const left = st => st.items.filter(i => i.status !== 'done').length;
  const done = cur ? cur.items.filter(i => i.status === 'done').length : 0;
  return `<div class="panel g-path"><h2>Parcours</h2>
    ${cur ? `<h3 class="g-h3"><a href="${esc(cur.link)}" target="_blank" rel="noopener">${esc(cur.label)} ↗</a></h3>
      ${progressBar(done, cur.items.length)}
      <p class="g-lead">Cochez une étape faite depuis l’export. Au prochain import, l’export fait foi pour ce qu’il sait lire ; vos cases restent pour le reste. Touchez une étape pour le détail.</p>
      <ol class="g-steps">${cur.items.map(stepRow).join('')}</ol>` : ''}
    ${past.map(st => `<details class="g-past"><summary>${esc(st.label)} · ${left(st) ? `${left(st)} à finir` : 'terminé'}</summary>
      <ol class="g-steps">${st.items.map(stepRow).join('')}</ol></details>`).join('')}
    ${G.preview.length ? `<h3 class="g-h3">Ensuite</h3><ul class="g-next">${G.preview.map(p => `<li><b>${esc(p.title)}</b> ${esc(p.text)}</li>`).join('')}</ul>` : ''}
  </div>`;
}

function routinePanel(G) {
  if (!G.routine || !G.routine.length) return '';
  return `<div class="panel g-routine"><h2>Routine de farm</h2>
    <ul class="g-rt">${G.routine.map(r => `<li>${r.icon ? img(r.icon, 'g-rt-ic') : '<span class="g-rt-ic">⛏</span>'}<div>${r.title ? `<b>${esc(r.title)}</b>` : ''}<p class="g-txt">${esc(r.text)}</p></div></li>`).join('')}</ul>
  </div>`;
}

function obeliskPanel(G) {
  const o = G.obelisk;
  if (!o) return '';
  const rows = [
    [`Armure de l’Obélisque ${o.next}`, `${gameNum(o.armor)} <small>(${sci(o.armor)})</small>`],
    o.step ? [`Par rapport à l’Obélisque ${o.level}, déjà battu`, `×${o.step.toFixed(1).replace('.', ',')}`] : null,
    [`Points de vie`, `${gameNum(o.hp)} <small>(${sci(o.hp)})</small>`],
    // Pas de « vos dégâts » ici : pickaxe_damage de l'export (1,19e32 pour un joueur qui a battu
    // l'Ob 66 à 4,97e33 d'armure) ne compte pas tout ce qui joue en combat. Seul le saut relatif est sûr.
  ].filter(Boolean);
  return `<div class="panel g-ob"><h2>Mur de l’obélisque</h2>
    <div class="g-obgrid">${rows.map(([k, v]) => `<div class="g-tile"><small>${esc(k)}</small><b>${v}</b></div>`).join('')}</div>
    <p class="g-txt">Chaque obélisque a environ ${o.next > 61 ? '9,5' : '2,8'} fois plus d’armure que le précédent. Comptez au plus ce facteur de dégâts en plus (objets de combat compris) par rapport au jour où vous avez battu l’Obélisque ${o.level} ; moins si vos dégâts ont monté depuis. ${o.reduction ? `Votre réduction d’armure (${Math.round(o.reduction * 100)} %) n’est pas appliquée ici : le wiki ne dit pas comment ses sources se cumulent.` : ''}</p>
    ${o.unlock ? `<p class="g-txt"><b>À l’Obélisque ${o.next}</b> : ${esc(o.unlock)}</p>` : ''}
    <p class="g-src"><a href="${WIKI}Obelisk" target="_blank" rel="noopener">Formules : page Obelisk du wiki ↗</a></p>
  </div>`;
}

function questsPanel(G) {
  if (!G.quests.length) return '';
  const lbl = { done: 'faite', ready: 'prête à valider', next: 'en cours', met: 'condition déjà remplie', todo: 'à venir' };
  const open = G.quests.filter(q => q.status !== 'done').slice(0, 4);
  return `<div class="panel g-wq"><h2>Quêtes du Monde 4</h2>
    <div class="g-wqgrid">${G.quests.map(q => `<span class="g-wqt ${q.status}" title="${esc(`Quête ${q.n} (${lbl[q.status]}) : ${q.quest} → ${q.reward}`)}">${q.n}</span>`).join('')}</div>
    <p class="g-legend"><span class="g-wqt done">✓</span> faite <span class="g-wqt ready">!</span> prête <span class="g-wqt next">›</span> en cours <span class="g-wqt met">·</span> condition remplie</p>
    <ol class="g-wqlist">${open.map(q => `<li class="${q.status}"><b>Quête ${q.n}</b> <span class="g-tag">${lbl[q.status]}</span><p class="g-txt">${esc(q.quest)}. <i>Récompense : ${esc(q.reward)}.</i>${q.tip ? ` ${esc(q.tip)}` : ''}</p></li>`).join('')}</ol>
  </div>`;
}

function welcome() {
  return `<div class="panel g-hero"><h2>Guide de progression</h2>
    <p class="g-txt">Importez l’export de vos stats : le guide vous dit alors quoi faire maintenant, dans quel ordre et dans quel menu du jeu, d’après les guides du wiki.</p>
    <p class="g-txt">L’export se copie depuis le jeu ; la marche à suivre est sur le <a href="${WIKI}Guides/Working_With_ExportStats" target="_blank" rel="noopener">wiki ↗</a>.</p>
    <div class="g-btns"><button class="pixbtn gold" data-g-go="export">Importer mon export</button></div>
  </div>`;
}

const FOOT = `<p class="g-foot">Guide non officiel, tiré du <a href="${WIKI}Obelisk_Miner_Wiki" target="_blank" rel="noopener">wiki Idle Obelisk Miner</a> (images et textes sous licence CC BY-NC-SA). Idle Obelisk Miner appartient à Checkbox Entertainment.</p>`;

/**
 * renderGuide(root, export|null, { go, onChange }) — dessine la page et renvoie les badges de menus.
 * export : { stats, time, version }.
 */
export function renderGuide(root, exp, opts = {}) {
  if (!root) return {};
  if (!exp || !exp.stats) {
    root.innerHTML = welcome() + FOOT;
    wire(root, null, opts);
    return {};
  }
  const manual = loadManual();
  // Les vieux exports rangent les stats en liste d'objets : on les remet à plat.
  const G = guideFor(statsOf({ stats: exp.stats }) || {}, manual, guideInputs(loadInputs()));
  root.innerHTML = hero(G, exp) + nowPanel(G) + pathPanel(G) + routinePanel(G) + obeliskPanel(G) + questsPanel(G) + FOOT;
  wire(root, exp, opts);
  return menuBadges(G);
}

function wire(root, exp, opts) {
  root.querySelectorAll('[data-g-go]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); opts.go && opts.go(b.dataset.gGo); }));
  root.querySelectorAll('[data-g-tick]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    const m = loadManual(), id = b.dataset.gTick;
    if (m[id]) delete m[id]; else m[id] = true;
    if (!saveManual(m)) { b.title = 'Impossible d’enregistrer (stockage du navigateur indisponible)'; return; }
    // Les étapes ne changent pas de place quand on coche : on rouvre les mêmes volets.
    const open = [...root.querySelectorAll('details')].map(d => d.open);
    const y = window.scrollY;
    const badges = renderGuide(root, exp, opts);
    root.querySelectorAll('details').forEach((d, i) => { if (open[i]) d.open = true; });
    window.scrollTo({ top: y });
    opts.onChange && opts.onChange(badges);
  }));
}
