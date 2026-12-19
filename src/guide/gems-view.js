/* ============================================================
   gems-view.js — Page « Gemmes et bombes » : ressources saisies, achats du Monde 4,
   d'où viennent les gemmes, capacité de bombes. Les calculs sont dans economy.js.
   ============================================================ */
import { statsOf } from './guide.js';
import { getter, stage } from './engine.js';
import { gemPlan, gemRate, bombCapacity, parseGameNum, gameNum, fmtFactor, describeNeed, nextResources,
  RESOURCES, RES_GROUPS, CHERRY_THRESHOLD } from './economy.js';
import { loadInputs, saveInputs, addGemReading, latestGems, setResource } from './inputs.js';

const WIKI = 'https://shminer.miraheze.org/wiki/';
const A = 'assets/';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fr = n => Math.round(n).toLocaleString('fr-FR');
const frNum = n => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
const img = (src, cls = '') => src ? `<img class="${cls}" src="${esc(src)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : '';
const when = t => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const days = d => d < 1 ? 'moins d’un jour' : `~${d < 10 ? d.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : fr(d)} jours`;
const WHERE_RES = { Filons: 'Currencies, 1er onglet', Barres: 'Currencies, onglet du monde (colonne de droite)', Étoiles: 'Currencies, onglet étoile', Poissons: 'menu Fishing' };
const CHERRY_ICON = { battery: 'Battery_Bomb', gem: 'Gem_Bomb', d20: 'D20_Bomb' };
const CHERRY_NAME = { battery: 'Battery Bomb', gem: 'Gem Bomb', d20: 'D20 Bomb' };

/** renderGems(root, export|null, { go, onChange }) — onChange({ kind, value }) après chaque saisie enregistrée. */
export function renderGems(root, exp, opts = {}) {
  if (!root) return;
  const inputs = loadInputs();
  if (!exp || !exp.stats) {
    root.innerHTML = `<div class="panel g-hero"><h2>Gemmes et bombes</h2>
      <p class="g-txt">Importez d’abord l’export de vos stats : la page lit votre progression, votre capacité de bombes et vos Freebies, puis vous saisissez ce que l’export ne contient pas (gemmes, barres, filons…).</p>
      <div class="g-btns"><button class="pixbtn gold" data-g-go="export">Importer mon export</button></div></div>`;
    wire(root, exp, opts);
    return;
  }
  const stats = statsOf({ stats: exp.stats }) || {};
  const last = latestGems(inputs);
  const rate = gemRate({ history: inputs.gems, manualPerDay: inputs.perDay, stats });
  const P = gemPlan(stats, { stock: last ? last.gems : null, perDay: rate.perDay, stocks: inputs.stocks || {} });
  const B = bombCapacity(stats);
  root.innerHTML = hero(P, rate, last, B) + inputsPanel(inputs, P, last, rate) + planPanel(P, rate, last, stage(getter(stats))) + sourcesPanel(stats, B, rate) + bombPanel(B) + FOOT;
  wire(root, exp, opts);
}

function hero(P, rate, last, B) {
  const next = P.items.find(i => i.status !== 'done' && i.gems > 0);
  const tiles = [
    ['Vos gemmes', last ? `${fr(last.gems)} <small>le ${esc(when(last.t))}</small>` : 'à saisir plus bas'],
    ['Gain par jour', rate.perDay ? `${rate.source === 'freebies' ? 'au moins ' : ''}${fr(rate.perDay)} <small>${esc(RATE_SRC[rate.source])}</small>` : 'inconnu'],
    next ? ['Prochain achat en gemmes', `${esc(next.title)} <small>${next.payable ? 'payable en gemmes' : next.missing !== null ? `manque ${fr(next.missing)}` : `${fr(next.gems)} gemmes`}</small>`] : null,
    B ? ['Capacité de bombes', `${fr(B.cap)} <small>charges Cherry : ${esc(CHERRY_NAME[B.cherry.target])}</small>`] : null,
  ].filter(Boolean);
  return `<div class="panel g-hero"><h2>Gemmes et bombes</h2>
    <div class="g-tiles">${tiles.map(([k, v]) => `<div class="g-tile"><small>${esc(k)}</small><b>${v}</b></div>`).join('')}</div>
    <p class="g-lead" style="margin:12px 0 0">Ce que l’export ne contient pas se saisit plus bas ; c’est gardé dans ce navigateur.</p>
  </div>`;
}
const RATE_SRC = { manual: 'saisi', measured: 'mesuré entre vos relevés', freebies: 'Freebies seules' };

function field(key, label, value, hint, ph, icon) {
  return `<label class="g-field">
    <span class="g-field-l">${icon ? img(icon, 'g-field-ic') : ''}${esc(label)}</span>
    <input type="text" inputmode="text" autocomplete="off" spellcheck="false" data-in="${esc(key)}" value="${esc(value)}" placeholder="${esc(ph)}">
    ${hint ? `<small>${esc(hint)}</small>` : ''}
    <em class="g-bad-msg" hidden>Format non reconnu : écrivez par exemple 334sx, 1,25 q ou 471444.</em>
  </label>`;
}
function resField(x, stocks) {
  const v = stocks && Number.isFinite(stocks[x.r]) ? gameNum(stocks[x.r]) : '';
  return field('res:' + x.r, x.r, v, WHERE_RES[x.group], '0 si absent', x.icon);
}

function inputsPanel(inputs, P, last, rate) {
  const stocks = inputs.stocks || {};
  const next = nextResources(P);
  const readings = Array.isArray(inputs.gems) ? inputs.gems.length : 0;
  const gemHint = !last ? 'Le nombre à côté du diamant, en haut de l’écran du jeu.'
    : rate.source === 'measured' ? `${readings} relevés : le gain par jour en est tiré.`
      : 'Ressaisissez-le dans quelques jours : le site en tirera votre gain par jour.';
  const others = RES_GROUPS.map(g => {
    const list = RESOURCES.filter(x => x.group === g && !next.includes(x));
    return list.length ? `<h4 class="g-h4">${esc(g)}</h4><div class="g-form">${list.map(x => resField(x, stocks)).join('')}</div>` : '';
  }).join('');
  return `<div class="panel g-inputs"><h2>Vos ressources hors export</h2>
    <div class="g-form">
      ${field('gems', 'Gemmes', last ? fr(last.gems) : '', gemHint, 'ex. 471444', A + 'cards/Gem_Bomb.png')}
      ${field('perDay', 'Gain par jour (facultatif)', Number.isFinite(inputs.perDay) ? fr(inputs.perDay) : '', 'Si vous le connaissez ; sinon il est mesuré.', 'ex. 150k', null)}
      ${field('prismCap', 'Plafond de grade du Prism', Number.isFinite(inputs.prismCap) ? String(inputs.prismCap) : '', 'Menu Drones, le grade maximum affiché (10 à 50). Rend l’étape Prism du guide exacte.', 'ex. 30', A + 'drones/Drone_Prism_Icon.png')}
    </div>
    ${next.length ? `<h3 class="g-h3">Pour vos prochains achats</h3>
      <p class="g-lead">Recopiez-les depuis le menu Currencies du jeu, comme il les affiche (334sx, 4.20q…). Mettez 0 pour une ressource qui n’y figure pas encore.</p>
      <div class="g-form">${next.map(x => resField(x, stocks)).join('')}</div>` : ''}
    <details class="g-past"><summary>Toutes les ressources du Monde 4</summary>${others}</details>
    ${inputs.stocksAt ? `<p class="g-src">Ressources saisies le ${esc(when(inputs.stocksAt))}.</p>` : ''}
  </div>`;
}

const ST = { done: ['✓', 'done', 'Fait'], todo: ['', 'todo', 'À faire'], unknown: ['?', 'unknown', 'À vérifier dans le jeu'] };
function buyRow(it, floor = false) {
  const [mark, cls, lbl] = ST[it.status] || ST.unknown;
  const gems = it.gems > 0
    ? `${fr(it.gems)} gemmes${it.status !== 'done' ? ` · cumul ${fr(it.cum)}` : ''}`
    : 'Sans gemmes';
  let chip = '';
  if (it.status !== 'done' && it.gems > 0 && it.payable !== null) {
    chip = it.payable ? '<span class="g-chip ok">payable en gemmes</span>'
      : `<span class="g-chip miss">manque ${fr(it.missing)}${it.days !== null && !floor ? ` · ${days(it.days)}` : ''}</span>`;
  }
  const need = it.status !== 'done' ? describeNeed(it.need) : null;
  return `<li class="g-buy ${cls}">
    <span class="g-box ${cls}" title="${esc(lbl)}" aria-label="${esc(lbl)}">${mark}</span>
    ${img(it.icon, 'g-step-ic')}
    <div class="g-buy-bd">
      <div class="g-buy-tt">${esc(it.title)}${it.note ? ` <i>${esc(it.note)}</i>` : ''}</div>
      <div class="g-meta"><span class="g-prog">${gems}</span>${chip}${it.status === 'unknown' ? '<span class="g-src">à vérifier dans le jeu</span>' : ''}</div>
      ${it.status !== 'done' ? `<p class="g-cost"><b>${it.gems > 0 ? 'Aussi' : 'Coût'}</b> ${esc(it.other)}</p>` : ''}
      ${need ? `<p class="g-need">${esc(need)}</p>` : ''}
    </div>
  </li>`;
}

function planPanel(P, rate, last, st) {
  const open = P.items.filter(i => i.status !== 'done');
  const done = P.items.filter(i => i.status === 'done');
  const floor = rate.source === 'freebies';
  const left = Math.max(0, P.remaining - (last ? last.gems : 0));
  const eta = !rate.perDay || !left ? ''
    : floor ? ` Votre gain réel n’est pas encore connu : ressaisissez vos gemmes dans quelques jours et le site le mesurera, délais compris. Repère du guide de progression : environ 1,2 M de gemmes par semaine en fin de Monde 3 ; les Freebies seules en donnent ${fr(rate.perDay)} par jour.`
      : ` Au rythme de ${fr(rate.perDay)} par jour : ${days(left / rate.perDay)}.`;
  return `<div class="panel g-plan"><h2>Où vont vos gemmes</h2>
    ${st && st.world < 4 ? '<p class="g-warn" style="margin:0 0 10px">Vous n’êtes pas encore au Monde 4 : ce plan montre ce qui vous y attend. D’ici là, suivez la page Guide.</p>' : ''}
    <p class="g-lead">La première partie du Monde 4, dans l’ordre du guide : recherches de filons, 2x filons, statues et tributs. Coûts du wiki. Le cumul additionne tout ce qui n’est pas encore fait, dans cet ordre.</p>
    <p class="g-txt"><b class="g-big">${fr(P.remaining)}</b> gemmes encore à dépenser sur ${fr(P.total)}${last ? `, dont ${fr(Math.min(last.gems, P.remaining))} déjà en poche` : ''}.${eta}</p>
    <ol class="g-buys">${open.map(it => buyRow(it, floor)).join('')}</ol>
    ${done.length ? `<details class="g-past"><summary>Déjà fait · ${done.length}</summary><ol class="g-buys">${done.map(it => buyRow(it)).join('')}</ol></details>` : ''}
    <p class="g-src">Statues : le jeu les tire au hasard, seul leur nombre compte. Autres dépenses sans chiffre ici : buffs des lootbugs, améliorations en gemmes du Store, et le générateur de fuel des drones (1,23 M de gemmes du niveau 22 au 30 selon le <a href="${WIKI}Guides/Progression_Guide" target="_blank" rel="noopener">guide de progression ↗</a>).</p>
  </div>`;
}

function sourcesPanel(stats, B, rate) {
  const g = getter(stats);
  const rows = [];
  if (B) rows.push({ icon: A + `cards/${CHERRY_ICON[B.cherry.target]}.png`, title: `Charges Cherry → ${CHERRY_NAME[B.cherry.target]}`, text: B.cherry.reason });
  if (B && B.goldenGemBomb !== undefined) rows.push({ icon: A + 'cards/Cave_Legendary_Fish_Head.png', title: 'Golden Gem Bomb', text: B.goldenGemBomb
    ? 'Débloquée (tribut 2 de Glimmering Geoduck) : chaque Gem Bomb a 1,25 fois plus de chances de donner une gemme (3 % de base).'
    : 'À débloquer : tribut 2 de Glimmering Geoduck (Fishing, quai Cave). Chaque Gem Bomb aura alors 1,25 fois plus de chances de donner une gemme.' });
  const rs = g.num('bomb_recharge_speed');
  rows.push({ icon: A + 'cards/Gem_Bomb.png', title: 'Recharge des bombes', text: `Plus les bombes se rechargent vite, plus la Gem Bomb tire souvent ; le wiki la donne devant les Freebies à mesure que la recharge monte.${rs !== undefined ? ` Valeur de l’export : ${rs.toLocaleString('fr-FR')}.` : ''} Sources : le buff 10x Bomb Recharge des lootbugs (rentable en gemmes), le drone Elixir, le drone Minotaur, le Chaos Totem, une relique épique.` });
  rows.push({ icon: A + 'drones/Drone_Bear_Icon.png', title: 'Farm des gemmes en W3', text: 'Si les gemmes vous limitent, retournez en W3 avec Bear + Elixir + Frogger. Ne farmez pas les gemmes en W4 (guide de progression).' });
  if (rate.freebiesPerDay) rows.push({ icon: A + 'cards/Misc_Freebie.png', title: 'Freebies', text: `Environ ${fr(rate.freebiesPerDay)} gemmes par jour d’après l’export (une toutes les ${frNum(g.num('freebie_cooldown_seconds'))} s, ${frNum(g.num('freebie_5x_chance') ?? 0)} % de 5x, ${frNum(g.num('freebie_refresh_chance') ?? 0)} % de refresh). Réclamez-les souvent.` });
  return `<div class="panel g-routine"><h2>D’où viennent vos gemmes</h2>
    <ul class="g-rt">${rows.map(r => `<li>${img(r.icon, 'g-rt-ic')}<div><b>${esc(r.title)}</b><p class="g-txt">${esc(r.text)}</p></div></li>`).join('')}</ul>
    <p class="g-src">Sources : <a href="${WIKI}Guides/Cherry_Bomb_Guide" target="_blank" rel="noopener">guide Cherry Bomb ↗</a> · <a href="${WIKI}Bombs" target="_blank" rel="noopener">Bombs ↗</a> · <a href="${WIKI}Guides/Progression_Guide" target="_blank" rel="noopener">guide de progression ↗</a></p>
  </div>`;
}

function bombPanel(B) {
  if (!B) return `<div class="panel"><h2>Capacité de bombes</h2><p class="g-txt">Cet export ne donne pas la capacité de bombes.</p></div>`;
  const multi = B.multi.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  const tiles = [
    ['Capacité', fr(B.cap)],
    ['Base × multiplicateur', `${fr(B.base)} × ${multi}`],
    B.battery !== undefined ? ['Gagnés par la Battery Bomb', `${fr(B.battery)} <small>${B.batteryShare !== null ? `${Math.round(100 * B.batteryShare)} % de la base` : ''}</small>`] : null,
  ].filter(Boolean);
  const verdict = B.cap >= CHERRY_THRESHOLD
    ? `Vous êtes à ${fmtFactor(B.cap / CHERRY_THRESHOLD)} fois le seuil d’environ 100 000 au-delà duquel le guide Cherry Bomb conseille d’arrêter de nourrir la Battery Bomb : une fois que les bombes ne se bloquent plus au maximum pendant vos absences, plus de capacité ne rapporte rien. Ce sont les gemmes qui comptent maintenant.`
    : 'Sous environ 100 000, la capacité compte le plus : charges Cherry sur la Battery Bomb, qui monte la capacité de base.';
  const ST2 = { done: ['✓', 'done'], todo: ['', 'todo'], unknown: ['?', 'unknown'] };
  return `<div class="panel g-bombs"><h2>Capacité de bombes</h2>
    <div class="g-tiles">${tiles.map(([k, v]) => `<div class="g-tile"><small>${esc(k)}</small><b>${v}</b></div>`).join('')}</div>
    <p class="g-txt">${esc(verdict)}</p>
    <h3 class="g-h3">Ce qui multiplie la capacité</h3>
    <ol class="g-buys">${B.sources.map(s => `<li class="g-buy ${ST2[s.status][1]}"><span class="g-box ${ST2[s.status][1]}">${ST2[s.status][0]}</span>${img(s.icon, 'g-step-ic')}
      <div class="g-buy-bd"><div class="g-buy-tt">${esc(s.label)}${s.progress ? ` <span class="g-prog">${esc(s.progress)}</span>` : ''}</div><p class="g-src">${esc(s.detail)}</p></div></li>`).join('')}</ol>
    <p class="g-src">Ce qui s’ajoute à la base, en petit face à la Battery Bomb : artefact T3, relique épique, pack Founders, amélioration du Store en gemmes (+10 par niveau), skills Arsenal Advancement et Chronokeeper (+10 chacun) et Flamboyant Bombs, récompenses de défis et des obélisques 7 et 17. <a href="${WIKI}Stats/Bombs" target="_blank" rel="noopener">Stats/Bombs ↗</a></p>
  </div>`;
}

const FOOT = `<p class="g-foot">Guide non officiel, tiré du <a href="${WIKI}Obelisk_Miner_Wiki" target="_blank" rel="noopener">wiki Idle Obelisk Miner</a> (images et textes sous licence CC BY-NC-SA). Idle Obelisk Miner appartient à Checkbox Entertainment.</p>`;

/* ---------- saisies ---------- */
function save(key, raw) {
  const inputs = loadInputs();
  const txt = String(raw || '').trim();
  const n = txt === '' ? null : parseGameNum(txt);
  if (txt !== '' && n === null) return { ok: false, reason: 'format' };
  if (key === 'gems') { if (n === null) return { ok: true, same: true }; addGemReading(inputs, n); }
  else if (key === 'perDay') { if (n === null) delete inputs.perDay; else inputs.perDay = n; }
  else if (key === 'prismCap') {
    if (n !== null && (n < 10 || n > 50 || !Number.isInteger(n))) return { ok: false, reason: 'range' };
    if (n === null) delete inputs.prismCap; else inputs.prismCap = n;
  } else if (key.startsWith('res:')) setResource(inputs, key.slice(4), n);
  return saveInputs(inputs) ? { ok: true, value: n } : { ok: false, reason: 'storage' };
}

const BAD = {
  format: 'Format non reconnu : écrivez par exemple 334sx, 1,25 q ou 471444.',
  range: 'Un nombre entier entre 10 et 50.',
  storage: 'Impossible d’enregistrer : le stockage du navigateur est indisponible.',
};

function wire(root, exp, opts) {
  root.querySelectorAll('[data-g-go]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); opts.go && opts.go(b.dataset.gGo); }));
  root.querySelectorAll('[data-in]').forEach(inp => inp.addEventListener('change', () => {
    const key = inp.dataset.in;
    const r = save(key, inp.value);
    const lab = inp.closest('.g-field');
    if (!r.ok) {
      inp.classList.add('g-bad'); inp.setAttribute('aria-invalid', 'true');
      const m = lab && lab.querySelector('.g-bad-msg');
      if (m) { m.hidden = false; m.textContent = BAD[r.reason]; }
      return;
    }
    inp.classList.remove('g-bad'); inp.removeAttribute('aria-invalid');
    if (r.same) return;
    // Après le changement de champ (Tab), on redessine et on rend le focus au champ suivant.
    setTimeout(() => {
      const focusKey = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.in : null;
      const open = [...root.querySelectorAll('details')].map(d => d.open);
      const y = window.scrollY;
      renderGems(root, exp, opts);
      root.querySelectorAll('details').forEach((d, i) => { if (open[i]) d.open = true; });
      window.scrollTo({ top: y });
      if (focusKey) { const el = [...root.querySelectorAll('[data-in]')].find(x => x.dataset.in === focusKey); if (el) el.focus(); }
      opts.onChange && opts.onChange({ kind: key, value: r.value });
    }, 0);
  }));
}
