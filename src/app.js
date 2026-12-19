/* ============================================================
   app.js — Orchestration UI (logique de jeu dans src/game/*)
   ============================================================ */
import { parseExportStats, deriveProfile } from './game/statsParser.js';
import { detectMissingInformation } from './game/missingInfo.js';
import { generateRecommendations, CONFIDENCE } from './game/recommendationEngine.js';
import { loadHistory, saveImport, diffExports, fmtNum, fmtStat } from './game/history.js';
import { CARD_STATES, CARD_SETS } from './game/cards.js';
import { visibleCards } from './game/cardsData.js';
import { STARS_FULL, STAR_UPGRADES, SUPER_STAR_UPGRADES, BLACK_HOLE_BLESSINGS } from './game/starsData.js';
// icônes misc réelles : mapping id → fichier téléchargé depuis le wiki
const MISC_ICONS={superstar:'Misc_Super_Star.png',novagiant:'Misc_Novagiant_Combo.png',minername:'Misc_Miner_Name.png',lootbug:'Misc_Lootbug.png',goldbug:'Misc_Golden_Lootbug.png',prestige:'Misc_Prestige.png',freebie:'Misc_Freebie.png',stonks:'Misc_Stonks.png',superstonks:'Misc_Super_Stonks.png',ultrastonks:'Misc_Ultra_Stonks.png',contract:'Misc_Contract.png',void:'Misc_Void.png',goldvoid:'Misc_Golden_Void.png',rainbowvoid:'Misc_Rainbow_Void.png',galacvoid:'Misc_Galactic_Void_Portal.png',world1:'Misc_World_1.png',world2:'Misc_World_2.png',world3:'Misc_World_3.png',world4:'Misc_World_4.png',alex:'Misc_Alex.png',bluecow:'Misc_Blue_Cow.png',goldore:'Misc_Golden_Ore.png',sushi:'Misc_Sushi.png',archabil:'Misc_Arch_Ability.png',goldvein:'Misc_Golden_Vein.png',rainbowvein:'Misc_Rainbow_Vein.png',gleamvein:'Misc_Gleaming_Vein.png',fuel:'Misc_Fuel.png',rod:'Misc_Fishing_Rod.png',code:'Misc_Code.png',frozenara:'Misc_FrozenAra.png',celio:'Misc_Celios_Hat.png',vydn:'Misc_Vydn.png',lute:'Misc_Lute.png',julk:'Misc_Julk.png',pizza:'Misc_Yummy_Pizza.png',lootfrog:'Lootfrogs_Caught.png',goldfrog:'Golden_Lootfrogs_Caught.png',bigfrog:'Misc_Big_Lootfrog.png',massfrog:'Misc_Massive_Lootfrog.png',floor73:'Misc_Floor_73.png',relic:'Misc_Relic.png',bone:'Misc_Bone.png',store:'Misc_Store.png',cookie:'Misc_Cookie_Clicker.png'};
import { estimateFreebieGemEv, estimateLootbug2xWorth, estimatePickaxeGap } from './game/playerMath.js';
import { ARTIFACTS, SKILLS, artifactEffectiveMax, EXTERNAL_TOOLS, STATS_CATALOG } from './game/knowledgeBase.js';
import { WORKSHOP_UPGRADES, workshopEffectiveMax, formatWorkshopBonus } from './game/workshopData.js';
import { skillMaxLevels, SKILL_TREE_ROWS } from './game/skillsData.js';
import { DRONE_CORE_UPGRADES, DRONE_SUITS, DRONE_FUEL, coreLevelFromExport, suitCapFromExport } from './game/dronesData.js';
import { CHALLENGES, CHALLENGE_SHOP } from './game/challengesData.js';
import {
  FISHING_DOCKS, NOTICE_UPGRADES_T1, NOTICE_UPGRADES_T2,
  ENHANCE_T1, ENHANCE_T2, LEGENDARY_FISH, FISHING_EXPORT_KEYS,
  FISH_UPGRADES_T1, FISH_UPGRADES_T2,
} from './game/fishingData.js';
import { ARCH_UPGRADES, ARCH_IDOLS, idolMax } from './game/archaeologyData.js';
import { RESEARCH_VEINS, MONUMENTS } from './game/constructData.js';
import * as C from './game/collections.js';
import {
  computeCapSnapshot, liveCaps, petEffectiveMax, petHardMax, petCapInfo,
  starCapInfo, noticeT1Max, noticeT1Hard, noticeT1Pack,
} from './game/capsEngine.js';
import {
  STORE_PERKS, STORE_GEM_UNLOCKS, STORE_GEM_UPGRADES,
  STORE_SPECIAL, STORE_VALUE_PACKS, STORE_EXPORT_NOTE,
} from './game/storeData.js';
import { exportSiteData, importSiteData, resetSiteData } from './game/siteBackup.js';
import { applyExportArrays, listUnmappedSkillNodes } from './game/exportArrays.js';
import { DASHBOARD_GOALS, DEFAULT_PROGRESS_GOAL, progressSnapshot, progressOverview } from './game/progress/dashboard.js';
import { ACTIONABLE_NOW } from './game/progress/phrases.js';
import { MANUAL_STOCKS } from './game/progress/stocks.js';
import { renderGuide, pruneManual } from './guide/view.js';
import { excelDate } from './guide/guide.js';
import { renderGems } from './guide/gems-view.js';
import { loadInputs, saveInputs, addGemReading } from './guide/inputs.js';

/** Date de l'export : raw.time est une date Excel (jours depuis le 30/12/1899), pas une durée de run. */
function fmtExportDate(serial){
  if(serial==null||!isFinite(serial)) return 'inconnue';
  return excelDate(serial).toLocaleString('fr-FR',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'});
}
function fmtSource(src){
  if(!src) return '—';
  if(/^https?:\/\//i.test(src)) return `<a href="${src}" target="_blank" rel="noopener">lien ↗</a>`;
  return String(src);
}

/** Max affiché : table wiki déjà +7, on ajoute seulement l'écart vs cap live. */
function statsNow(){ return state.parsed?.stats || {}; }
function capsNow(){ return liveCaps(state.col, statsNow()); }
function snapNow(){ return computeCapSnapshot(state.col, statsNow()); }
function artifactMax(a){
  return artifactEffectiveMax(a, statsNow(), capsNow());
}
function artifactHardMax(a){
  const s = snapNow();
  const caps = { artifact:s.artifact.potential, artifactT4:s.artifactT4.potential };
  return artifactEffectiveMax(a, statsNow(), caps);
}
function workshopMax(u){
  return workshopEffectiveMax(u, capsNow());
}
function workshopHardMax(u){
  return workshopEffectiveMax(u, { workshop: snapNow().workshop.potential });
}
function escAttr(s){
  return String(s??'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
}
function capCell(lv, current, hard, tip){
  const showHard = hard != null && Number.isFinite(+hard);
  const extra = showHard ? `<span class="hard">Max ${hard}</span>` : '';
  return `<div class="art-stats has-tip" title="${escAttr(tip||'')}">`+
    `<span class="lv">${lv}/${current}</span>${extra}</div>`;
}
function applyDelta(cur, d, max){
  if(d==='max') return max;
  return Math.min(max, Math.max(0, (cur|0)+(+d||0)));
}
/** Plafond affiché : le niveau importé peut dépasser le max formule. */
function levelCeiling(formula, stored){
  return Math.max(formula|0, stored|0);
}
function applyStoredDelta(cur, d, formula){
  return applyDelta(cur, d, levelCeiling(formula, cur));
}
function lvActionsHtml(dataAttr, id, maxed){
  return `<div class="art-actions">
    <button type="button" class="pixbtn ghost" data-${dataAttr}="${id}" data-d="-1">−</button>
    <div class="art-actions-rest">
      ${maxed
        ? `<span class="btn-maxed">Maxed</span>`
        : `<button type="button" class="pixbtn" data-${dataAttr}="${id}" data-d="1">+</button>
           <button type="button" class="pixbtn gold" data-${dataAttr}="${id}" data-d="max">Max</button>`}
    </div>
  </div>`;
}
function blockHead(title, secId){
  return `<div class="tier-head">
    <div class="th-l">${title}</div>
    <div class="th-r">
      <button type="button" class="btn-max-tier" data-secmax="${secId}">TOUT MAXER</button>
      <button type="button" class="btn-max-tier ghost" data-seczero="${secId}">TOUT À 0</button>
    </div>
  </div>`;
}
function touchCaps(){
  renderArtifacts();renderWorkshop();renderPets();renderStore();renderDashCaps();
  renderStars();renderFishing();renderChallenges();
}
/** Somme des états statues (plat=3) — pour bonus « per statue owned ». */
function statuePower(){
  let n=0;
  for(let i=1;i<=27;i++) n+=C.getStatueState(state.col,i)||0;
  return n;
}
function formatArtBonus(a, lv){
  const sp=a.perStatue?statuePower():1;
  const per=a.perLevel*(a.perStatue?sp:1);
  const tot=per*lv;
  const fmt=v=>{
    if(a.unit===' Bars') return (v>=0?'+':'')+v+' Bars';
    if(a.unit==='') return (v>=0?'+':'')+Math.round(v);
    const d=Math.abs(a.perLevel)%1!==0?2: (Math.abs(tot)%1!==0?2:0);
    return (v>=0?'+':'')+Number(v.toFixed(d))+a.unit;
  };
  let desc=`${a.name} ${a.perLevel>=0?'+':''}${a.perLevel}${a.unit}`;
  if(a.perStatue) desc=`${a.name} +${a.perLevel}% Per Statue Owned (${per}%)`;
  return { desc, total: fmt(tot), perLabel: desc };
}

const $ = s => document.querySelector(s);
let state = { parsed:null, profile:{}, history:[], col:C.loadCollections() };
let selectedProgressGoal = DEFAULT_PROGRESS_GOAL;
let recoMode = 'graph';
try { if (localStorage.getItem('iom-reco-mode') === 'hints') recoMode = 'hints'; } catch {}

function esc(s){
  return String(s??'').replace(/[&<>"']/g,c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

/* ---------- navigation : menu principal + onglets ---------- */
function show(page){
  document.querySelectorAll('.page').forEach(p=>p.classList.add('hidden'));
  const el=$('#page-'+page);
  if(el) el.classList.remove('hidden');
  document.querySelectorAll('.menu-btn[data-go]').forEach(b=>{
    b.classList.toggle('on', b.dataset.go===page && !b.classList.contains('dim'));
  });
  window.scrollTo({top:0});
}
document.querySelectorAll('.menu-btn').forEach(b=>b.addEventListener('click',()=>{
  if(b.classList.contains('dim')) return;
  setMenuOpen(false);
  show(b.dataset.go);
}));
/* Téléphone : menu en tiroir */
function setMenuOpen(open){
  document.body.classList.toggle('menu-open', open);
  $('#menuToggle')?.setAttribute('aria-expanded', open?'true':'false');
}
$('#menuToggle')?.addEventListener('click',()=>setMenuOpen(!document.body.classList.contains('menu-open')));
document.addEventListener('click',e=>{
  if(document.body.classList.contains('menu-open') && !e.target.closest('#mainMenu,#menuToggle')) setMenuOpen(false);
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape') setMenuOpen(false); });

/* ---------- import ---------- */
$('#btnImport').addEventListener('click',()=>doImport($('#statsText').value));
$('#btnFile').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;
  const r=new FileReader();r.onload=()=>{$('#statsText').value=r.result;doImport(r.result)};r.readAsText(f);});

function siteMsg(text, ok){
  const el=$('#siteDataMsg'); if(!el) return;
  el.textContent=text; el.className=ok?'msg ok':'msg err';
}
$('#btnSiteExport')?.addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify(exportSiteData(),null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=`iom-assistant-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  siteMsg('Backup téléchargé.', true);
});
$('#btnSiteImport')?.addEventListener('change',e=>{
  const f=e.target.files[0]; if(!f) return;
  const r=new FileReader();
  r.onload=()=>{
    try{
      importSiteData(JSON.parse(r.result));
      location.reload();
    }catch(err){ siteMsg('⚠ '+(err.message||err), false); }
  };
  r.readAsText(f);
});
$('#btnSiteReset')?.addEventListener('click',()=>{
  if(!confirm('Effacer toutes les données locales du site (collections, historique, store) ? L’exportstats du jeu n’est pas concerné tant que tu ne réimportes pas.')) return;
  resetSiteData();
  location.reload();
});

function doImport(text){
  const parsed=parseExportStats(text), el=$('#importMsg');
  if(!parsed.ok){el.textContent='⚠ '+parsed.error;el.className='msg err';return;}
  state.parsed=parsed;
  state.profile={...deriveProfile(parsed),answers:state.profile.answers||{}};
  state.col=C.applyExportProgress(state.col,state.profile);
  state.col=C.applyExportCaps(state.col,parsed.stats);
  applyDronesFromExport(parsed.stats);
  C.applyExportFishing(state.col, parsed.stats);
  applyExportArrays(state.col, parsed.stats);
  C.saveCollections(state.col);
  state.history=saveImport(parsed);
  try{ pruneManual(parsed.stats); }catch(err){ console.error(err); }
  const menus=parsed.stats.skill_tree_nodes_array?' · menus importés':'';
  el.innerHTML=`✅ ${parsed.version} — ${parsed.statCount} stats`+(parsed.unknownKeys.length?` · <span class="warn">${parsed.unknownKeys.length} inconnues</span>`:'')+menus+` · OB ${state.profile.obeliskLevel??'?'} · W${state.profile.maxWorld??'?'}`;
  el.className='msg ok';
  renderAll();
  show('guide');
}

/* ---------- guide (accueil) ---------- */
function currentExport(){
  if(state.parsed?.stats) return { stats:state.parsed.stats, time:state.parsed.time, version:state.parsed.version };
  const last=loadHistory()[0];
  return last?.stats ? { stats:last.stats, time:last.time, version:last.version } : null;
}
function setMenuBadges(b){
  document.querySelectorAll('.menu-btn[data-go]').forEach(btn=>{
    const el=btn.querySelector('.badge'); if(!el) return;
    const n=(b||{})[btn.dataset.go]||0;
    el.textContent=n?String(n):'';
    btn.title=n?`${n} étape${n>1?'s':''} du guide à faire ici`:(btn.classList.contains('dim')?btn.title:'');
  });
  const total=Object.values(b||{}).reduce((a,n)=>a+n,0);
  const tb=$('#menuToggle .badge'); if(tb) tb.textContent=total?String(total):'';
}
function renderGuidePage(){
  let badges={};
  try{ badges=renderGuide($('#guideRoot'), currentExport(), { go:show, onChange:setMenuBadges }); }
  catch(err){ console.error(err); $('#guideRoot').innerHTML='<div class="panel"><h2>Guide</h2><p class="msg err">Le guide n’a pas pu lire cet export : '+esc(err.message||err)+'</p></div>'; }
  setMenuBadges(badges);
}

/* Page Gemmes et bombes : ses saisies changent aussi le guide (Prism, réserves) et le stock de gemmes de la page Stats. */
function onGemsChange({ kind, value }){
  if(kind==='gems' && value>0){
    C.setStock(state.col,'gems',value); C.saveCollections(state.col);
    renderStocks(); renderProgress(); renderRoadmap();
  }
  renderGuidePage();
}
function renderGemsPage(){
  try{ renderGems($('#gemsRoot'), currentExport(), { go:show, onChange:onGemsChange }); }
  catch(err){ console.error(err); $('#gemsRoot').innerHTML='<div class="panel"><h2>Gemmes et bombes</h2><p class="msg err">La page n’a pas pu lire cet export : '+esc(err.message||err)+'</p></div>'; }
}

function renderAll(){
  renderGuidePage();renderGemsPage();renderTop();renderDash();renderRoadmap();renderAllStats();renderFishing();renderArchaeology();
  renderCards();renderPets();renderArtifacts();renderWorkshop();
  renderSkills();renderDrones();renderChallenges();renderStore();
  renderConstruct();renderStars();renderHistory();
}

function applyDronesFromExport(stats){
  C.applyExportDrones(state.col, stats);
  for(const u of DRONE_CORE_UPGRADES){
    C.setDroneCore(state.col, u.id, coreLevelFromExport(u, stats));
  }
  for(const f of DRONE_FUEL){
    C.setDroneFuel(state.col, f.id, Math.min(f.maxGrade, +(stats[f.gradeKey]||0)|0));
  }
}

function renderTop(){
  if(!state.parsed){
    const last=loadHistory()[0];
    if(last?.stats){
      const ob=last.stats.obelisk_level, w=last.stats.worlds_unlocked;
      $('#topVersion').textContent=[last.version, ob!=null?`OB ${ob}`:'', w!=null?`Monde ${w}`:'', last.time!=null?`export du ${fmtExportDate(last.time)}`:''].filter(Boolean).join(' · ');
    }
    return;
  }
  const known=state.parsed.versionKnown?'':' · ⚠ version inconnue de la base';
  const red=state.profile.armorReduction!=null?` · Armure −${(state.profile.armorReduction*100).toFixed(0)}%`:'';
  $('#topVersion').textContent=`${state.parsed.version}${known} · OB ${state.profile.obeliskLevel??'?'} · Monde ${state.profile.maxWorld??'?'}${red}`;
}

/* ---------- dashboard ---------- */
function renderDash(){
  const g=$('#dashProfile');
  if(!state.parsed){g.innerHTML='<p class="muted">Aucun import.</p>';renderDashTools();renderDashMath();renderDashCaps();renderStocks();renderProgress();return;}
  const p=state.profile;
  const nextA=p.nextObeliskArmor;
  g.innerHTML=[
    ['Version',p.version],['Obelisk Level',p.obeliskLevel??'?'],['Cap XP',p.xpLevelCap??'?'],
    ['Monde max',p.maxWorld??'?'],
    ['Étage',p.currentFloor??'—'],
    ['Black Hole',p.blackHoleLevel??'—'],
    ['Quêtes W4',p.w4QuestProgress??'—'],
    ['Date de l\'export',fmtExportDate(state.parsed.time)],
    ['Pickaxe Damage',fmtNum(p.pickaxeDamage)],
    ['Armure OB+1',nextA!=null?fmtNum(nextA):'—'],
    ['Saut vs OB battu',p.obeliskStep!=null?'×'+p.obeliskStep.toFixed(1):'—'],
    ['Multi PP','×'+fmtNum(p.ppMulti??1)],
    ['Cards possédées',C.cardCounts(state.col).owned],
    ['Pets débloqués',Object.values(state.col.pets||{}).filter(v=>v>0).length],
  ].map(c=>`<div class="cell"><span>${c[0]}</span><b>${c[1]}</b></div>`).join('');
  renderDashTools();
  renderDashMath();
  renderDashCaps();
  renderStocks();
  renderProgress();
}
function renderDashCaps(){
  const box=$('#dashCaps'); if(!box) return;
  const s=snapNow();
  const rows=[
    ['Artefacts', s.artifact],
    ['Artefacts T4', s.artifactT4],
    ['Workshop', s.workshop],
    ['Gem Upgrades', s.gemUpgrade],
    ['Contrats', s.contract],
    ['Pet levels', s.petLevel],
  ];
  box.innerHTML=`<div class="cap-grid">${rows.map(([name,p])=>`
    <div class="cap-card" title="${escAttr(p.tooltip)}">
      <b>+${p.current} / +${p.potential}</b>
      <span>${name}</span>
      <small>${p.exportKey?`${p.exportKey} export +${p.exportVal}`:'pas dans l\'export'}</small>
    </div>`).join('')}</div>`;
}
/** Estimateurs wiki/export — guider sans réécrire tout ObeliskFarm. */
function renderDashMath(){
  const box=$('#dashMath');
  if(!box)return;
  if(!state.parsed){box.innerHTML='<p class="muted">Importe un exportstats pour les estimateurs.</p>';return;}
  const s=state.parsed.stats;
  const freebie=estimateFreebieGemEv(s);
  const loot=estimateLootbug2xWorth(s, freebie);
  const gap=estimatePickaxeGap(s, state.profile);
  let h=`<div class="math-grid">
    <div class="math-card"><b>~${freebie.gemsPerHour} gems/h</b><span>Freebies (approx.)</span>
      <small>${freebie.claimsPerHour}/h · refresh ×${freebie.refreshMulti} · ${freebie.gemsPerClaim} gems/claim · 🟡</small></div>
    <div class="math-card"><b>Lootbug 2× ${loot.worth?'OUI':'non'}</b><span>+${loot.extraGems} gems vs coût ${loot.cost}</span>
      <small>${loot.note} · 🟡</small></div>`;
  if(gap){
    h+=`<div class="math-card"><b>≤ ×${(+gap.needMulti).toFixed(1)} dégâts</b><span>OB${gap.obNext} vs OB${gap.obNext-1} battu</span>
      <small>${gap.note}</small></div>`;
  }
  h+=`</div><p class="muted" style="margin-top:8px">Estimateurs maison (wiki + export). Détail bombs/Founder → <a href="${EXTERNAL_TOOLS.obeliskFarm.url}" target="_blank" rel="noopener">ObeliskFarm</a>.</p>`;
  box.innerHTML=h;
}
function renderDashTools(){
  const box=$('#dashTools');
  if(!box)return;
  const tools=[
    EXTERNAL_TOOLS.obeliskFarm,
    EXTERNAL_TOOLS.obeliskFarmGemEv,
    EXTERNAL_TOOLS.obeliskFarmFishing,
    EXTERNAL_TOOLS.obeliskFarmArch,
    EXTERNAL_TOOLS.obeliskFarmStars,
    EXTERNAL_TOOLS.obeliskFarmOvernight,
    EXTERNAL_TOOLS.pickaxeDamage,
    EXTERNAL_TOOLS.fishingGems,
    EXTERNAL_TOOLS.obeliskFight,
    EXTERNAL_TOOLS.starOb60,
  ];
  box.innerHTML=tools.map(t=>{
    const sub=t.module?` · ouvre puis choisis « ${t.module} »`:(t.note?` — ${t.note}`:'');
    return `<a class="tool-link" href="${t.url}" target="_blank" rel="noopener">${t.name}${sub?`<small>${sub}</small>`:''}</a>`;
  }).join('');
}

function renderStocks(){
  const box=$('#stockFields');
  if(!box)return;
  if(!box.dataset.ready){
    box.innerHTML=MANUAL_STOCKS.map(s=>`<label class="stock-field">${esc(s.label)}
      <small>${esc(s.hint)}</small>
      <input type="number" min="0" step="any" inputmode="decimal" placeholder="0" data-stock="${esc(s.id)}">
    </label>`).join('');
    box.dataset.ready='1';
  }
  box.querySelectorAll('[data-stock]').forEach(el=>{
    if(document.activeElement===el) return;
    const n=C.getStock(state.col, el.dataset.stock);
    el.value=n>0?String(n):'';
  });
}

document.addEventListener('change',e=>{
  const inp=e.target.closest('[data-stock]');
  if(!inp) return;
  C.setStock(state.col, inp.dataset.stock, inp.value);
  C.saveCollections(state.col);
  if(inp.dataset.stock==='gems' && +inp.value>0){
    const v=loadInputs(); addGemReading(v,+inp.value); saveInputs(v);
    renderGemsPage(); renderGuidePage();
  }
  renderProgress();
  renderRoadmap();
});

function fillProgressGoalSelect(){
  const sel=$('#progressGoal');
  if(!sel)return;
  if(!sel.options.length){
    sel.innerHTML=DASHBOARD_GOALS.map(g=>`<option value="${esc(g.id)}">${esc(g.label)}</option>`).join('');
  }
  if(!DASHBOARD_GOALS.some(g=>g.id===selectedProgressGoal)) selectedProgressGoal=DEFAULT_PROGRESS_GOAL;
  sel.value=selectedProgressGoal;
}

function planTreeHtml(steps){
  if(!steps?.length) return '';
  const item=s=>{
    const cls=['plan-step', s.actionable?'actionable':''].filter(Boolean).join(' ');
    const now=s.actionable?` · ${esc(ACTIONABLE_NOW)}`:'';
    const why=s.reason?` <code>${esc(s.reason)}</code>`:'';
    let h=`<li class="${cls}"><b>${esc(s.step)}</b> ${esc(s.caption)}${now}${why}`;
    if(s.children?.length) h+=`<ul>${s.children.map(item).join('')}</ul>`;
    return h+'</li>';
  };
  return `<ul class="plan-tree">${steps.map(item).join('')}</ul>`;
}

function renderProgress(){
  const box=$('#progressOut');
  if(!box)return;
  fillProgressGoalSelect();
  if(!state.parsed){
    box.innerHTML='<p class="muted">Importe un exportstats pour évaluer le graphe.</p>';
    if(recoMode==='graph') renderGraphOverview();
    return;
  }
  const snap=progressSnapshot({
    parsed:state.parsed,
    profile:state.profile,
    collections:state.col,
    goalId:selectedProgressGoal,
  });
  const ev=snap.evaluation;
  const stCls='st-'+ev.status;
  box.innerHTML=`<div class="plan-eval">
    <span class="st ${stCls}">${esc(ev.status)} · ${esc(ev.confidenceLabel)}</span>
    <p>${esc(ev.phrase)}</p>
    ${ev.nowPhrase?`<p class="now">${esc(ev.nowPhrase)}</p>`:''}
  </div>${planTreeHtml(snap.steps)}`;
  if(recoMode==='graph') renderGraphOverview();
}

$('#progressGoal')?.addEventListener('change',e=>{
  selectedProgressGoal=e.target.value;
  renderProgress();
  if(recoMode==='graph') renderGraphOverview();
});

function renderGraphOverview(){
  const box=$('#graphOverview');
  if(!box)return;
  if(!state.parsed){box.innerHTML='<p class="muted">Importe un exportstats.</p>';return;}
  const rows=progressOverview({ parsed:state.parsed, profile:state.profile, collections:state.col });
  box.innerHTML=rows.map((r,i)=>{
    const ev=r.evaluation;
    const doCap=r.actionable[0]?esc(r.actionable[0].caption):'';
    const now=ev.nowPhrase?`<p class="now">${esc(ev.nowPhrase)}${doCap?` · ${doCap}`:''}</p>`:'';
    const on=r.goal.id===selectedProgressGoal?' on':'';
    return `<div class="rec ov-row${on}" data-ovgoal="${esc(r.goal.id)}">
      <div class="rank">${i+1}</div>
      <div><strong>${esc(r.goal.label)}</strong>
      <span class="conf st-${esc(ev.status)}">${esc(ev.status)} · ${esc(ev.confidenceLabel)}</span>
      <p>${esc(ev.phrase)}</p>${now}</div></div>`;
  }).join('');
}

function renderHintList(){
  const box=$('#roadList');
  if(!box)return;
  if(!state.parsed){box.innerHTML='<p class="muted">Après l\'import.</p>';return;}
  const recs=generateRecommendations(state.parsed.stats,state.profile,state.col);
  let h='',i=1;
  for(const r of recs.filter(r=>r.priority>0)){
    const cf=CONFIDENCE[r.confidence];
    h+=`<div class="rec"><div class="rank">${i++}</div><div><strong>${r.title}</strong>
      <span class="conf" title="${cf.hint}">${cf.icon} ${cf.label}</span>
      <p>${r.reason}</p>
      ${r.progress!=null?`<div class="bar"><i style="width:${Math.min(100,r.progress*100)}%"></i></div>`:''}
      <p style="opacity:.6">Source : ${fmtSource(r.source)}</p></div></div>`;
  }
  for(const r of recs.filter(r=>r.priority===0))
    h+=`<p class="blocked">${CONFIDENCE.insufficient.icon} ${r.title} — ${r.reason}</p>`;
  const gaps=detectMissingInformation(state.parsed,state.profile);
  if(gaps.length)
    h+=`<p class="warn" style="margin-top:10px">À compléter : ${gaps.map(g=>g.label).join(' · ')}</p>`;
  box.innerHTML=h||'<p class="muted">Rien à signaler.</p>';
}

/* ---------- roadmap ---------- */
function renderRoadmap(){
  document.querySelectorAll('[data-recomode]').forEach(b=>{
    const on=b.dataset.recomode===recoMode;
    b.classList.toggle('on', on);
    b.classList.toggle('ghost', !on);
  });
  const ov=$('#graphOverview'), road=$('#roadList');
  const hintLeg=$('#recoHintLegend'), graphLeg=$('#recoGraphLegend');
  if(ov) ov.hidden=recoMode!=='graph';
  if(road) road.hidden=recoMode!=='hints';
  if(graphLeg) graphLeg.hidden=recoMode!=='graph';
  if(hintLeg) hintLeg.hidden=recoMode!=='hints';
  if(recoMode==='graph') renderGraphOverview();
  else renderHintList();
}

document.addEventListener('click',e=>{
  const mode=e.target.closest('[data-recomode]');
  if(mode){
    recoMode=mode.dataset.recomode==='hints'?'hints':'graph';
    try{ localStorage.setItem('iom-reco-mode', recoMode); }catch{}
    renderRoadmap();
    return;
  }
  const row=e.target.closest('[data-ovgoal]');
  if(row){
    selectedProgressGoal=row.dataset.ovgoal;
    renderProgress();
    renderGraphOverview();
  }
});

/* ---------- toutes les stats ---------- */
function renderAllStats(){
  const box=$('#allStats');
  if(!state.parsed){box.innerHTML='<p class="muted">—</p>';return;}
  const s=state.parsed.stats;
  box.innerHTML=Object.entries(s).map(([k,v])=>
    `<div class="statline"><span>${k}</span><b>${fmtStat(v)}</b></div>`).join('');
}

/* ================= FISHING ================= */
let fishTab='stats';
/** Emoji ou chemin assets/ → HTML pour .art-ico */
function artIco(icon, fallback='🔧'){
  if(icon&&String(icon).startsWith('assets/'))
    return `<img src="${icon}" alt="" loading="lazy" onerror="this.replaceWith(document.createTextNode('${fallback}'))">`;
  return icon||fallback;
}
function lvRow(icon, title, sub, lv, max, dataAttr, id, extra={}){
  const hard=extra.hardMax;
  const maxed=lv>=max && max>0;
  return `<div class="art-row">
    <div class="art-ico">${artIco(icon)}</div>
    <div class="art-desc"><b>${title}</b>${sub?` — ${sub}`:''}</div>
    ${capCell(lv, max, hard, extra.tip)}
    ${lvActionsHtml(dataAttr, id, maxed)}
  </div>`;
}
function renderFishing(){
  const box=$('#fishingStats'); if(!box) return;
  renderProgress();
  document.querySelectorAll('[data-fishtab]').forEach(b=>{
    b.classList.toggle('on', b.dataset.fishtab===fishTab);
    b.classList.toggle('ghost', b.dataset.fishtab!==fishTab);
  });
  const hint=$('#fishHint');
  if(fishTab==='stats'){
    if(hint) hint.textContent='Stats fishing de l\'export. Notices, upgrades et enhance sont remplis à l\'import v2.2.20+.';
    const s=state.parsed?.stats;
    if(!s){ box.innerHTML='<p class="muted">Importe un exportstats pour voir rod power, ticks, shiny…</p>'; return; }
    const labels=STATS_CATALOG.fishing||{};
    box.innerHTML='<div class="prestige-list">'+FISHING_EXPORT_KEYS.map(k=>{
      const v=s[k];
      const shown=v==null?'—':(typeof v==='number'?fmtNum(v):String(v));
      return `<div class="statline"><span>${labels[k]||k}</span><b>${shown}</b></div>`;
    }).join('')+'</div>';
    return;
  }
  if(fishTab==='notices'){
    const n1=noticeT1Pack(state.col);
    if(hint) hint.textContent=`Notice upgrades T1 + T2 (tokens) · T1 cap +${n1.current} (max +${n1.potential})`;
    if(hint) hint.title=n1.tooltip;
    box.innerHTML='<div class="tier-block t1">'+blockHead('Tier 1 Notices','fish_n1')
      +NOTICE_UPGRADES_T1.map(u=>{
        const stored=C.getFishLv(state.col,'notice',u.id);
        return lvRow('📋',u.name,u.per,stored,levelCeiling(noticeT1Max(u,state.col),stored),'fn1',u.id,{hardMax:noticeT1Hard(u,state.col),tip:n1.tooltip});
      }).join('')
      +'</div><div class="tier-block t2" style="margin-top:12px">'+blockHead('Tier 2 Notices','fish_n2')
      +NOTICE_UPGRADES_T2.map(u=>{
        const stored=C.getFishLv(state.col,'notice',u.id);
        return lvRow('📋',u.name,u.per,stored,levelCeiling(u.max,stored),'fn2',u.id);
      }).join('')      +'</div>';
    return;
  }
  if(fishTab==='upgrades'){
    if(hint) hint.textContent='Fishing Upgrades (fish) + docks';
    let html='<div class="tier-block t1">'+blockHead('Tier 1 Upgrades','fish_u1')
      +FISH_UPGRADES_T1.map(u=>lvRow('🐟',u.name,u.per,C.getFishLv(state.col,'upgrades',u.id),u.max,'fu1',u.id)).join('')
      +'</div><div class="tier-block t2" style="margin-top:12px">'+blockHead('Tier 2 Upgrades','fish_u2')
      +FISH_UPGRADES_T2.map(u=>lvRow('🐟',u.name,u.per,C.getFishLv(state.col,'upgrades',u.id),u.max,'fu2',u.id)).join('')
      +'</div><div class="tier-block t3" style="margin-top:12px">'+blockHead('Docks','fish_docks');
    html+=FISHING_DOCKS.map(d=>{
      const on=C.isDockUnlocked(state.col,d.id) || (d.tier===1 && d.id==='lake');
      return `<div class="art-row"><div class="art-ico">🎣</div><div class="art-desc"><b>${d.name}</b> — ${d.ticks} ticks · T${d.tier}</div>
        <div class="art-actions art-toggle"><button class="pixbtn ${on?'on':''}" data-dock="${d.id}">${on?'UNLOCK':'—'}</button></div></div>`;
    }).join('')+'</div>';
    box.innerHTML=html;
    return;
  }
  if(fishTab==='enhance'){
    if(hint) hint.textContent='Enhance gem sink T1/T2';
    box.innerHTML='<div class="tier-block t3">'+blockHead('Tier 1 Enhance','fish_e1')
      +ENHANCE_T1.map(u=>lvRow('💎',u.name,u.per,C.getFishLv(state.col,'enhance',u.id),u.max,'fe1',u.id)).join('')
      +'</div><div class="tier-block t4" style="margin-top:12px">'+blockHead('Tier 2 Enhance','fish_e2')
      +ENHANCE_T2.map(u=>lvRow('💎',u.name,u.per,C.getFishLv(state.col,'enhance',u.id),u.max,'fe2',u.id)).join('')
      +'</div>';
    return;
  }
  if(hint) hint.textContent='Legendary fish — tribute ranks 0–2';
  box.innerHTML='<div class="tier-block t2">'+blockHead('Legendary Fish','fish_leg')+LEGENDARY_FISH.map(f=>{
    const lv=Math.min(2, C.getFishLv(state.col,'legendary',f.id));
    return lvRow(f.icon||'🐟',f.name,`${f.dock} · ${f.card}`,lv,2,'fleg',f.id);
  }).join('')+'</div>';}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-fishtab]');
  if(t){ fishTab=t.dataset.fishtab; renderFishing(); return; }
  const d=e.target.closest('[data-dock]');
  if(d){ C.setDockUnlocked(state.col,d.dataset.dock,!C.isDockUnlocked(state.col,d.dataset.dock)); C.saveCollections(state.col); renderFishing(); return; }
  const n1=e.target.closest('[data-fn1]');
  if(n1){ const u=NOTICE_UPGRADES_T1.find(x=>x.id===n1.dataset.fn1); const cur=C.getFishLv(state.col,'notice',u.id); C.setFishLv(state.col,'notice',u.id,applyStoredDelta(cur,n1.dataset.d,noticeT1Max(u,state.col))); C.saveCollections(state.col); renderFishing(); return; }
  const n2=e.target.closest('[data-fn2]');
  if(n2){ const u=NOTICE_UPGRADES_T2.find(x=>x.id===n2.dataset.fn2); const cur=C.getFishLv(state.col,'notice',u.id); C.setFishLv(state.col,'notice',u.id,applyStoredDelta(cur,n2.dataset.d,u.max)); C.saveCollections(state.col); renderFishing(); return; }
  const u1=e.target.closest('[data-fu1]');
  if(u1){ const u=FISH_UPGRADES_T1.find(x=>x.id===u1.dataset.fu1); const cur=C.getFishLv(state.col,'upgrades',u.id); C.setFishLv(state.col,'upgrades',u.id,applyStoredDelta(cur,u1.dataset.d,u.max)); C.saveCollections(state.col); renderFishing(); return; }
  const u2=e.target.closest('[data-fu2]');
  if(u2){ const u=FISH_UPGRADES_T2.find(x=>x.id===u2.dataset.fu2); const cur=C.getFishLv(state.col,'upgrades',u.id); C.setFishLv(state.col,'upgrades',u.id,applyStoredDelta(cur,u2.dataset.d,u.max)); C.saveCollections(state.col); renderFishing(); return; }
  const e1=e.target.closest('[data-fe1]');
  if(e1){ const u=ENHANCE_T1.find(x=>x.id===e1.dataset.fe1); const cur=C.getFishLv(state.col,'enhance',u.id); C.setFishLv(state.col,'enhance',u.id,applyStoredDelta(cur,e1.dataset.d,u.max)); C.saveCollections(state.col); renderFishing(); return; }
  const e2=e.target.closest('[data-fe2]');
  if(e2){ const u=ENHANCE_T2.find(x=>x.id===e2.dataset.fe2); const cur=C.getFishLv(state.col,'enhance',u.id); C.setFishLv(state.col,'enhance',u.id,applyStoredDelta(cur,e2.dataset.d,u.max)); C.saveCollections(state.col); renderFishing(); return; }
  const lg=e.target.closest('[data-fleg]');
  if(lg){ C.setFishLv(state.col,'legendary',lg.dataset.fleg,applyDelta(C.getFishLv(state.col,'legendary',lg.dataset.fleg),lg.dataset.d,2)); C.saveCollections(state.col); renderFishing(); touchCaps(); }
});
$('#btnFishMaxTab')?.addEventListener('click',()=>{
  if(fishTab==='notices'){ for(const u of NOTICE_UPGRADES_T1) C.setFishLv(state.col,'notice',u.id,noticeT1Max(u,state.col)); for(const u of NOTICE_UPGRADES_T2) C.setFishLv(state.col,'notice',u.id,u.max); }
  else if(fishTab==='stats'){ /* export read-only */ }  else if(fishTab==='upgrades'){ for(const u of FISH_UPGRADES_T1) C.setFishLv(state.col,'upgrades',u.id,u.max); for(const u of FISH_UPGRADES_T2) C.setFishLv(state.col,'upgrades',u.id,u.max); for(const d of FISHING_DOCKS) C.setDockUnlocked(state.col,d.id,true); }
  else if(fishTab==='enhance'){ for(const u of ENHANCE_T1) C.setFishLv(state.col,'enhance',u.id,u.max); for(const u of ENHANCE_T2) C.setFishLv(state.col,'enhance',u.id,u.max); }
  else if(fishTab==='legendary') for(const f of LEGENDARY_FISH) C.setFishLv(state.col,'legendary',f.id,2);
  C.saveCollections(state.col);renderFishing();touchCaps();
});
$('#btnFishClearTab')?.addEventListener('click',()=>{
  if(fishTab==='notices'){ for(const u of [...NOTICE_UPGRADES_T1,...NOTICE_UPGRADES_T2]) C.setFishLv(state.col,'notice',u.id,0); }
  else if(fishTab==='upgrades'){ for(const u of [...FISH_UPGRADES_T1,...FISH_UPGRADES_T2]) C.setFishLv(state.col,'upgrades',u.id,0); for(const d of FISHING_DOCKS) C.setDockUnlocked(state.col,d.id,false); }
  else if(fishTab==='enhance'){ for(const u of [...ENHANCE_T1,...ENHANCE_T2]) C.setFishLv(state.col,'enhance',u.id,0); }
  else if(fishTab==='legendary') for(const f of LEGENDARY_FISH) C.setFishLv(state.col,'legendary',f.id,0);
  C.saveCollections(state.col);renderFishing();touchCaps();
});

/* ================= ARCHAEOLOGY ================= */
let archTab='upgrades';
function renderArchaeology(){
  const box=$('#archGrid'); if(!box) return;
  document.querySelectorAll('[data-archtab]').forEach(b=>{
    b.classList.toggle('on', b.dataset.archtab===archTab);
    b.classList.toggle('ghost', b.dataset.archtab!==archTab);
  });
  const hint=$('#archHint');
  if(archTab==='upgrades'){
    if(hint) hint.textContent='Ascension 0 upgrades';
    box.innerHTML='<div class="tier-block t1">'+blockHead('Archaeology Upgrades','arch_upg')
      +ARCH_UPGRADES.map(u=>lvRow('🦴',u.name,u.per,C.getArchLv(state.col,'upgrades',u.id),u.max,'aupg',u.id)).join('')
      +'</div>';
    return;
  }
  if(hint) hint.textContent=`${ARCH_IDOLS.length} idols · lues dans idols_array · le niveau importé peut dépasser le max wiki`;
  box.innerHTML='<div class="tier-block t3">'+blockHead('Idols','arch_idols')+ARCH_IDOLS.map(idol=>{
    const stored=C.getArchLv(state.col,'idols',idol.id);
    const mx=levelCeiling(idolMax(idol), stored);
    const icon=`assets/cards/${idol.name}_Idol.png`;
    const snap=snapNow();
    const tip=idol.id==='minos'?snap.gemUpgrade.tooltip
      :(idol.id==='hera'||idol.id==='hermes')?snap.contract.tooltip:'';
    return lvRow(icon,idol.name,idol.note||'',stored,mx,'aidol',idol.id,{ tip });  }).join('')+'</div>';
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-archtab]');
  if(t){ archTab=t.dataset.archtab; renderArchaeology(); return; }
  const up=e.target.closest('[data-aupg]');
  if(up){ const u=ARCH_UPGRADES.find(x=>x.id===up.dataset.aupg); C.setArchLv(state.col,'upgrades',u.id,applyDelta(C.getArchLv(state.col,'upgrades',u.id),up.dataset.d,u.max)); C.saveCollections(state.col); renderArchaeology(); return; }
  const id=e.target.closest('[data-aidol]');
  if(id){
    const idol=ARCH_IDOLS.find(x=>x.id===id.dataset.aidol);
    const cur=C.getArchLv(state.col,'idols',id.dataset.aidol);
    C.setArchLv(state.col,'idols',id.dataset.aidol,applyStoredDelta(cur,id.dataset.d,idolMax(idol)));
    C.saveCollections(state.col); renderArchaeology(); touchCaps();
  }});
$('#btnArchMaxTab')?.addEventListener('click',()=>{
  if(archTab==='upgrades') for(const u of ARCH_UPGRADES) C.setArchLv(state.col,'upgrades',u.id,u.max);
  else if(archTab==='idols') for(const i of ARCH_IDOLS) C.setArchLv(state.col,'idols',i.id,idolMax(i));
  C.saveCollections(state.col);renderArchaeology();touchCaps();
});
$('#btnArchClearTab')?.addEventListener('click',()=>{
  if(archTab==='upgrades') for(const u of ARCH_UPGRADES) C.setArchLv(state.col,'upgrades',u.id,0);
  else if(archTab==='idols') for(const i of ARCH_IDOLS) C.setArchLv(state.col,'idols',i.id,0);
  C.saveCollections(state.col);renderArchaeology();touchCaps();
});

/* ================= CARDS =================
   Toutes les cartes individuelles, groupées par catégorie.
   Masquage progressif : une carte liée au monde N n'apparaît que si le
   joueur a débloqué ce monde (monuments cochés dans Construct ou OB requis). */
function maxWorldUnlocked(){
  const mons=state.col.monuments||{};
  if(mons[4]||state.profile.w4Open)return 4;
  if(mons[3])return 3;
  if(mons[2])return 2;
  if(state.profile.maxWorld)return state.profile.maxWorld;
  const ob=state.profile.obeliskLevel;
  if(ob!=null){ if(ob>=64)return 3; if(ob>=42)return 2; }
  return 1;
}
function renderCards(){
  const box=$('#cardSets');
  const maxW=maxWorldUnlocked();
  const cards=visibleCards(maxW);
  let h=`<p class="muted">Monde max détecté : <b>${maxW}</b> — les cartes des mondes supérieurs sont masquées (coche tes Monuments dans Construct ou importe un exportstats pour les révéler). Ordre = <a href="https://shminer.miraheze.org/wiki/Cards/Card_Effects" target="_blank" rel="noopener">wiki Card Effects</a>.</p>`;

  for(const set of CARD_SETS){
    const setCards=cards.filter(c=>c.cat===set.id);
    if(!setCards.length)continue;
    h+=`<h3 style="display:flex;align-items:center;gap:10px">${set.icon} ${set.name} <span class="muted">(${setCards.length})</span>
      <span style="display:inline-flex;gap:6px;margin-left:auto">
        <button class="pixbtn gold" data-bulkset="${set.id}" data-v="2" style="font-size:7px;padding:5px 8px">Tout Gilded</button>
        <button class="pixbtn poly" data-bulkset="${set.id}" data-v="3" style="font-size:7px;padding:5px 8px">Tout Poly</button>
        <button class="pixbtn inf"  data-bulkset="${set.id}" data-v="4" style="font-size:7px;padding:5px 8px">Tout Infernal</button>
      </span></h3><div class="cardgrid">`;
    for(const c of setCards){
      const st=C.getCardState(state.col,c.id);
      h+=cardTile(c.id,cardIconSrc(c),c.name,st,c.effect,c.world?`W${c.world}`:null,c.mod,st>0);
    }
    h+='</div>';
  }
  box.innerHTML=h;
  const cc=C.cardCounts(state.col), total=cards.length;
  $('#cardCounts').textContent=`${cc.owned}/${total} possédées · ${cc.gilded} gilded · ${cc.poly} poly · ${cc.infernal} infernal`;
}
/** Résout l'icône : path assets, ou MISC_ICONS (id misc_xxx → xxx). */
function cardIconSrc(c){
  if(c.icon&&String(c.icon).startsWith('assets/')) return c.icon;
  const miscKey=(c.id||'').replace(/^misc_/,'');
  if(MISC_ICONS[miscKey]) return 'assets/cards/'+MISC_ICONS[miscKey];
  if(MISC_ICONS[c.id]) return 'assets/cards/'+MISC_ICONS[c.id];
  if(c.name){
    const slug=String(c.name).replace(/['']/g,'').replace(/[^a-zA-Z0-9]+/g,'_').replace(/^_|_$/g,'');
    return 'assets/cards/'+slug+'.png';
  }
  return c.icon||'🃏';
}
function cardTile(id,img,name,st,effect,worldTag,mod,unlocked=true){
  const backings=['Card_Backing_Standard','Card_Backing_Standard','Card_Backing_Gilded','Card_Backing_Polychrome','Card_Backing_Infernal'];
  const bg=`assets/backings/${backings[st]}.png`;
  const eff=effect?effect[Math.min(Math.max(st-1,0),effect.length-1)]:'';
  const icon=(img&&String(img).startsWith('assets/'))
    ? `<img class="em" src="${img}" alt="" loading="lazy" onerror="this.style.display='none'">`
    : `<span class="em">${img||'🃏'}</span>`;
  return `<div class="ctile ${unlocked?'':'locked'}" data-card="${id}"
    title="${name}${mod?' — '+mod:''}${worldTag?' ['+worldTag+']':''}\n${CARD_STATES[st].name}${eff&&st>0?' : '+eff:''}\nClic gauche : +1 · Clic droit : −1">
    <div class="card" style="background-image:url('${bg}')"><div class="card-art">${icon}</div></div>
    <div class="card-foot">
      <span class="nm">${name}</span>
      ${(st>0&&eff)||worldTag?`<span class="meta">${st>0&&eff?`<span class="eff">${eff}</span>`:''}${worldTag?`<span class="wtag">${worldTag}</span>`:''}</span>`:''}
    </div></div>`;
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-card]');
  if(t){C.adjustCard(state.col,t.dataset.card,1);C.saveCollections(state.col);renderCards();renderDash();touchCaps();}
  const b=e.target.closest('[data-bulk]');
  if(b){C.setAllVisible(state.col,+b.dataset.bulk,visibleCards(maxWorldUnlocked()).map(c=>c.id));C.saveCollections(state.col);renderCards();renderDash();}
  const bs=e.target.closest('[data-bulkset]');
  if(bs){
    const set=bs.dataset.bulkset;
    const ids=visibleCards(maxWorldUnlocked()).filter(c=>c.cat===set).map(c=>c.id);
    C.setAllVisible(state.col,+bs.dataset.v,ids);C.saveCollections(state.col);renderCards();renderDash();
  }
});
document.addEventListener('contextmenu',e=>{
  const t=e.target.closest('[data-card]');
  if(t){e.preventDefault();C.adjustCard(state.col,t.dataset.card,-1);C.saveCollections(state.col);renderCards();renderDash();touchCaps();}
});

/* ================= PETS =================
   16 pets avec skins (lvl 5) et quêtes (lvl 10) — wiki Pets v2.2.6.
   Clic sur les icônes skin/quest pour marquer débloqué. */
import { PETS_FULL } from './game/petsData.js';

function totalPetLevels(){ return Object.values(state.col.pets||{}).reduce((a,b)=>a+(b||0),0); }

function renderPets(){
  const box=$('#petList');
  const total=totalPetLevels();
  const owned=(state.col.petUnlocks)||{};
  box.innerHTML=PETS_FULL.map(p=>{
    const lv=C.getPetLevel(state.col,p.id);
    const max=levelCeiling(petEffectiveMax(p, state.col, statsNow()), lv);    const hard=petHardMax(p, state.col, statsNow());
    const locked = p.unlockTotal>0 && total<p.unlockTotal && lv===0;
    const skinOn=owned['skin_'+p.id];
    const qRank=C.getPetQuestRank(state.col,p.id);
    const questOn=qRank>0 || owned['quest_'+p.id];
    const cap=petCapInfo(p, state.col, statsNow());
    const petTip=cap.tooltip;    return `<div class="petrow ${locked?'locked':''}">
      <img class="pet-em" src="${p.iconDefault}" alt="" loading="lazy"
        onerror="this.style.display='none'">
      <div class="pet-info">
        <b>${p.name}</b> <span class="muted">· unlock ${p.unlockTotal} · ${p.price} 💎</span>
        <p>${p.levelBy} — ${p.bonus}</p>
        <div class="pet-unlocks">
          <button class="petchip ${skinOn?'on':''}" data-petunlock="skin_${p.id}" title="${p.skin?`${p.skin.name} : ${p.skin.bonus}`:''}">
            🎨 ${p.skin?p.skin.name:'Skin'} ${p.skin?'('+p.skin.price+'💎)':''}
          </button>
          <span class="petchip ${questOn?'on':''}" title="${p.quest?`${p.quest.name} — ${p.quest.rankUp} — ${p.quest.bonus}`:''}">
            🏆 ${p.quest?p.quest.name:'Quête'}
            <button class="pixbtn ghost" data-qrank="${p.id}" data-d="-1" style="min-width:28px;height:26px;padding:0">−</button>
            <b>${qRank}/10</b>
            <button class="pixbtn" data-qrank="${p.id}" data-d="1" style="min-width:28px;height:26px;padding:0">+</button>
          </span>
        </div>
      </div>
      <div class="pet-levels">
        ${capCell(lv, max, hard, petTip)}
        ${lvActionsHtml('pet', p.id, lv>=max && max>0)}
      </div></div>`;
  }).join('')+`<p class="muted" style="margin-top:10px">Total niveaux : ${total} · Quest ranks 0–10 (screens Crab/Dwarf/Duck 10/10). Skins = bonus même non équipé.</p>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-pet]');if(!b)return;
  const pet=PETS_FULL.find(p=>p.id===b.dataset.pet);
  const cur=C.getPetLevel(state.col,b.dataset.pet);
  const formula=petEffectiveMax(pet, state.col, statsNow());
  C.setPetLevel(state.col,b.dataset.pet,applyStoredDelta(cur,b.dataset.d,formula));
  C.saveCollections(state.col);renderPets();renderDash();touchCaps();});
document.addEventListener('click',e=>{
  const c=e.target.closest('[data-petunlock]');if(!c)return;
  state.col.petUnlocks=state.col.petUnlocks||{};
  state.col.petUnlocks[c.dataset.petunlock]=!state.col.petUnlocks[c.dataset.petunlock];
  C.saveCollections(state.col);renderPets();touchCaps();
});
document.addEventListener('click',e=>{
  const q=e.target.closest('[data-qrank]');if(!q)return;
  C.setPetQuestRank(state.col,q.dataset.qrank, C.getPetQuestRank(state.col,q.dataset.qrank)+ +q.dataset.d);
  C.saveCollections(state.col);renderPets();touchCaps();
});

/* ================= PRESTIGE / ARTEFACTS (layout jeu) ================= */
function renderArtifacts(){
  const box=$('#artGrid');
  const snap=snapNow();
  const hint=$('#artCapHint');
  if(hint){
    const t1=artifactMax(ARTIFACTS.find(a=>a.id==='pick_t1'));
    const t1h=artifactHardMax(ARTIFACTS.find(a=>a.id==='pick_t1'));
    const t4a=artifactMax(ARTIFACTS.find(a=>a.id==='statue_dmg'));
    const t4b=artifactMax(ARTIFACTS.find(a=>a.id==='omega_crit'));
    hint.textContent=`Caps : artefacts +${snap.artifact.current} (max +${snap.artifact.potential}) · T4 +${snap.artifactT4.current} (max +${snap.artifactT4.potential}) → T1 ${t1}${t1h>t1?`/${t1h}`:''} · T4 ${t4a}/${t4b}`;    hint.title=snap.artifact.tooltip+'\n\n'+snap.artifactT4.tooltip;
  }

  let html='';
  for(const tier of [1,2,3,4]){
    const list=ARTIFACTS.filter(a=>a.tier===tier);
    const maxes=list.map(a=>artifactMax(a));
    const lvs=list.map(a=>Math.min(artifactMax(a), C.getArtifactLevel(state.col,a.id)));
    const owned=lvs.filter(v=>v>0).length;
    const sumLv=lvs.reduce((a,b)=>a+b,0);
    const sumMax=maxes.reduce((a,b)=>a+b,0);
    html+=`<div class="tier-block t${tier}">
      ${blockHead(`Tier ${tier} Artifacts: ${owned}/${list.length}<br>Tier ${tier} Levels: ${sumLv}/${sumMax}`, `art_${tier}`)}`;
    for(const a of list){
      const max=artifactMax(a);
      const hard=artifactHardMax(a);
      const lv=Math.min(max, C.getArtifactLevel(state.col,a.id));
      const {desc,total}=formatArtBonus(a,lv);
      const maxed=lv>=max;
      const tip=a.tier===4 ? snap.artifact.tooltip+'\n\n'+snap.artifactT4.tooltip : snap.artifact.tooltip;
      html+=`<div class="art-row">
        <div class="art-ico">${artIco(a.icon,'🏺')}</div>
        <div class="art-desc">${desc}</div>
        ${capCell(lv, max, hard, tip)}
        <span class="tot" style="color:#9fefb0;font-size:7px">${total}</span>
        ${lvActionsHtml('art', a.id, maxed)}
      </div>`;
    }
    html+='</div>';
  }
  box.innerHTML=html;
}
function setArtLevel(id,lv){
  const a=ARTIFACTS.find(x=>x.id===id); if(!a)return;
  C.setArtifactLevel(state.col,id,Math.min(artifactMax(a),Math.max(0,lv|0)));
  C.saveCollections(state.col);renderArtifacts();renderRoadmap();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-art]');
  if(b){
    const a=ARTIFACTS.find(x=>x.id===b.dataset.art);
    setArtLevel(a.id, applyDelta(C.getArtifactLevel(state.col,a.id), b.dataset.d, artifactMax(a)));
    return;
  }
});
$('#btnArtMaxAll')?.addEventListener('click',()=>{
  for(const a of ARTIFACTS) C.setArtifactLevel(state.col,a.id,artifactMax(a));
  C.saveCollections(state.col);renderArtifacts();renderRoadmap();
});
$('#btnArtClear')?.addEventListener('click',()=>{
  for(const a of ARTIFACTS) C.setArtifactLevel(state.col,a.id,0);
  C.saveCollections(state.col);renderArtifacts();renderRoadmap();
});

/* ================= WORKSHOP ================= */
function renderWorkshop(){
  const box=$('#wsGrid'); if(!box) return;
  const snap=snapNow();
  const hint=$('#wsCapHint');
  if(hint){
    hint.textContent=`Workshop cap +${snap.workshop.current} (max +${snap.workshop.potential}) · export ${snap.workshop.exportVal}`;    hint.title=snap.workshop.tooltip;
  }

  let html='<div class="tier-block t1">'+blockHead('Workshop Upgrades','ws');
  for(const u of WORKSHOP_UPGRADES){
    const stored=C.getWorkshopLevel(state.col,u.id);
    const max=levelCeiling(workshopMax(u), stored);
    const hard=workshopHardMax(u);
    const lv=stored;    const bonus=formatWorkshopBonus(u,lv);
    const maxed=lv>=max;
    const lock=u.world4?' <span class="muted">(W4)</span>':'';
    html+=`<div class="art-row">
      <div class="art-ico">${artIco(u.icon,'🔧')}</div>
      <div class="art-desc">${u.name}${lock}${bonus!=='—'&&!u.unlock?` — ${bonus}`:u.unlock&&lv?` — Unlocked`:''}</div>
      ${capCell(lv, max, u.unlock?null:hard, u.unlock?'Unlock':snap.workshop.tooltip)}
      ${lvActionsHtml('ws', u.id, maxed)}
    </div>`;
  }
  html+='</div>';
  box.innerHTML=html;
}
function setWsLevel(id,lv){
  const u=WORKSHOP_UPGRADES.find(x=>x.id===id); if(!u)return;
  C.setWorkshopLevel(state.col,id,Math.max(0,lv|0));
  C.saveCollections(state.col);renderWorkshop();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-ws]');
  if(b){
    const u=WORKSHOP_UPGRADES.find(x=>x.id===b.dataset.ws);
    const cur=C.getWorkshopLevel(state.col,u.id);
    setWsLevel(u.id, applyStoredDelta(cur, b.dataset.d, workshopMax(u)));
  }});
$('#btnWsMaxAll')?.addEventListener('click',()=>{
  for(const u of WORKSHOP_UPGRADES) C.setWorkshopLevel(state.col,u.id,workshopMax(u));
  C.saveCollections(state.col);renderWorkshop();
});
$('#btnWsClear')?.addEventListener('click',()=>{
  for(const u of WORKSHOP_UPGRADES) C.setWorkshopLevel(state.col,u.id,0);
  C.saveCollections(state.col);renderWorkshop();
});

/* ================= SKILLS (layout wiki #Skills) ================= */
let selectedSkill=null;
function skillCardHtml(id){
  const s=SKILLS.find(x=>x.id===id); if(!s) return '';
  const max=skillMaxLevels(s);
  const lv=Math.min(max, C.getSkillLevel(state.col,s.id));
  const maxed=lv>=max && lv>0;
  const cost=Array.isArray(s.cost)?s.cost.join('/') : s.cost;
  const sel=selectedSkill===s.id?' sel':'';
  const st=s.sTier?' stier':'';
  const owned=lv>0?' owned':'';
  return `<div class="sk-node${sel}${st}${owned}${maxed?' maxed':''}" data-skill="${s.id}" title="Clic : +1 · Clic droit : −1">
    <div class="sk-name">${s.name}${s.sTier?' <span class="tag">prio</span>':''}</div>
    <div class="sk-fx">${s.effect||''}</div>
    <div class="sk-meta">
      <span>Cost: ${cost} SP${s.unlockOb?` · OB${s.unlockOb}`:''}</span>
      <span class="sk-lv">${lv}/${max}${maxed?' · Maxed':''}</span>
    </div>
  </div>`;
}
function renderSkills(){
  const box=$('#skillList'); if(!box) return;
  const owned=SKILLS.filter(s=>C.getSkillLevel(state.col,s.id)>0).length;
  const hint=$('#skillHint');
  const extra=listUnmappedSkillNodes(state.parsed?.stats||{});
  const extraTxt=extra.length?` · hors arbre : ${extra.map(e=>`${e.name} ${e.level}`).join(', ')}`:'';
  if(hint) hint.textContent=`${owned}/${SKILLS.length} · layout wiki Skill-Tree#Skills${extraTxt}`;
  box.innerHTML=`<div class="skill-tree">${SKILL_TREE_ROWS.map(row=>{
    const filled=row.filter(Boolean).length;
    if(filled===1){
      const id=row.find(Boolean);
      return `<div class="sk-row one"><div class="sk-spacer"></div>${skillCardHtml(id)}<div class="sk-spacer"></div></div>`;
    }
    if(filled===2 && !row[0] && !row[3]){
      return `<div class="sk-row two">${skillCardHtml(row[1])}${skillCardHtml(row[2])}</div>`;
    }
    if(filled===3 && row[0] && row[1] && row[2] && !row[3]){
      return `<div class="sk-row three">${skillCardHtml(row[0])}${skillCardHtml(row[1])}${skillCardHtml(row[2])}</div>`;
    }
    return `<div class="sk-row four">${row.map(id=>id?skillCardHtml(id):'<div class="sk-empty"></div>').join('')}</div>`;
  }).join('')}</div>`;
  const d=$('#skillDetail');
  const sk=SKILLS.find(x=>x.id===selectedSkill)||SKILLS[0];
  if(d&&sk){
    const cost=Array.isArray(sk.cost)?sk.cost.join(' / '):sk.cost;
    d.innerHTML=`<b style="color:var(--amber)">${sk.name}</b><br>${sk.effect||''}<br><span class="muted">Cost: ${cost} SP · Level ${C.getSkillLevel(state.col,sk.id)}/${skillMaxLevels(sk)} · clic gauche +1 · clic droit −1</span>
      <a class="muted" href="https://shminer.miraheze.org/wiki/Skill-Tree#Skills" target="_blank" rel="noopener">wiki ↗</a>`;
  }
  renderProgress();
}
function setSkillLv(id,lv){
  const s=SKILLS.find(x=>x.id===id); if(!s)return;
  C.setSkillLevel(state.col,id,Math.min(skillMaxLevels(s),Math.max(0,lv|0)));
  C.saveCollections(state.col);renderSkills();renderRoadmap();touchCaps();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('#skillList [data-skill]');
  if(!b) return;
  selectedSkill=b.dataset.skill;
  setSkillLv(b.dataset.skill, C.getSkillLevel(state.col,b.dataset.skill)+1);
});
document.addEventListener('contextmenu',e=>{
  const b=e.target.closest('#skillList [data-skill]');
  if(!b) return;
  e.preventDefault();
  selectedSkill=b.dataset.skill;
  setSkillLv(b.dataset.skill, C.getSkillLevel(state.col,b.dataset.skill)-1);
});
$('#btnSkillMaxS')?.addEventListener('click',()=>{
  for(const s of SKILLS.filter(x=>x.sTier)) C.setSkillLevel(state.col,s.id,skillMaxLevels(s));
  C.saveCollections(state.col);renderSkills();renderRoadmap();touchCaps();
});
$('#btnSkillClear')?.addEventListener('click',()=>{
  for(const s of SKILLS) C.setSkillLevel(state.col,s.id,0);
  C.saveCollections(state.col);renderSkills();renderRoadmap();touchCaps();
});

/* ================= DRONES ================= */
let droneTab='upgrades';
function renderDrones(){
  const box=$('#droneGrid'); if(!box) return;
  const stats=state.parsed?.stats||{};
  const cap=suitCapFromExport(stats, C.getCaps(state.col));
  const hint=$('#droneHint');
  document.querySelectorAll('[data-dronetab]').forEach(b=>{
    b.classList.toggle('on', b.dataset.dronetab===droneTab);
    b.classList.toggle('ghost', b.dataset.dronetab!==droneTab);
  });
  if(droneTab==='upgrades'){
    if(hint) hint.textContent=`drone_count ${stats.drone_count??'—'} · suit cap ${cap}`;
    let html='<div class="tier-block t1">'+blockHead('Core Upgrades','drone_core');
    html+=DRONE_CORE_UPGRADES.map(u=>{
      const max=u.maxBase;
      const lv=Math.min(max, C.getDroneCore(state.col,u.id));
      const tot=u.unlock?(lv?'Unlocked':'—'):`${u.perLevel*lv}${u.unit}`;
      const maxed=lv>=max;
      return `<div class="art-row">
        <div class="art-ico">${artIco(u.icon,'🛸')}</div>
        <div class="art-desc">${u.name}${tot&&!u.unlock?` — ${tot.startsWith('-')?tot:'+'+tot}`:u.unlock&&lv?' — Unlocked':''}</div>
        ${capCell(lv, max)}
        ${lvActionsHtml('dcore', u.id, maxed)}
      </div>`;
    }).join('');
    html+='</div><div class="tier-block t2" style="margin-top:12px">'+blockHead('Suit Upgrades','drone_suit');
    html+=DRONE_SUITS.map(s=>{
      const stored=C.getDroneSuitLv(state.col,s.id);
      const max=levelCeiling(cap, stored);
      const lv=stored;
      const maxed=lv>=max;
      const bonus=s.perLevel*lv;
      const tot=s.unit==='s'?`${bonus}s`:`${bonus>=0?'+':''}${bonus}${s.unit}`;
      return `<div class="art-row">
        <div class="art-ico">${artIco(s.icon,'🤖')}</div>
        <div class="art-desc"><b>${s.name}</b> — ${s.ability}<br><span class="muted">${s.upgrade} → ${tot}</span></div>
        ${capCell(lv, max)}        ${lvActionsHtml('dsuit', s.id, maxed)}
      </div>`;
    }).join('')+'</div>';
    box.innerHTML=html;
  } else {
    if(hint) hint.textContent='Drone Level = fuel grades (*_fuel_grade export)';
    box.innerHTML='<div class="tier-block t3">'+blockHead('Drone Level','drone_fuel')+DRONE_FUEL.map(f=>{
      const lv=Math.min(f.maxGrade, C.getDroneFuel(state.col,f.id));
      const maxed=lv>=f.maxGrade;
      return `<div class="art-row">
        <div class="art-ico">${artIco(f.icon,'⛽')}</div>
        <div class="art-desc"><b>${f.name}</b> — ${f.buff}</div>
        ${capCell(lv, f.maxGrade)}
        ${lvActionsHtml('dfuel', f.id, maxed)}
      </div>`;
    }).join('')+'</div>';
  }
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-dronetab]');
  if(t){ droneTab=t.dataset.dronetab; renderDrones(); return; }
  const c=e.target.closest('[data-dcore]');
  if(c){
    const u=DRONE_CORE_UPGRADES.find(x=>x.id===c.dataset.dcore);
    C.setDroneCore(state.col,u.id,applyDelta(C.getDroneCore(state.col,u.id),c.dataset.d,u.maxBase));
    C.saveCollections(state.col);renderDrones(); return;
  }
  const s=e.target.closest('[data-dsuit]');
  if(s){
    const cur=C.getDroneSuitLv(state.col,s.dataset.dsuit);
    const cap=suitCapFromExport(state.parsed?.stats||{}, C.getCaps(state.col));
    C.setDroneSuitLv(state.col,s.dataset.dsuit,applyStoredDelta(cur,s.dataset.d,cap));    C.saveCollections(state.col);renderDrones(); return;
  }
  const f=e.target.closest('[data-dfuel]');
  if(f){
    const row=DRONE_FUEL.find(x=>x.id===f.dataset.dfuel);
    C.setDroneFuel(state.col,row.id,applyDelta(C.getDroneFuel(state.col,row.id),f.dataset.d,row.maxGrade));
    C.saveCollections(state.col);renderDrones();
  }
});

/* ================= CHALLENGES (+ Shop coins) ================= */
let chalTab='regular';
function overlayChallenge(){
  const ov=C.getChallengeOverlay(state.col);
  const ch=CHALLENGES.divine.find(c=>c.id===(ov?.id||'div_7')) || CHALLENGES.divine.find(c=>c.n===7);
  if(!ch) return null;
  const goal=ov?.goal ?? ch.goal ?? null;
  let progress=ov?.progress;
  if((progress==null || (progress===0 && !ov?.manual)) && ch.exportKey){
    const n=Number(statsNow()[ch.exportKey]);
    if(Number.isFinite(n)) progress=n;
  }
  if(progress==null) progress=0;
  return { ch, progress, goal };
}
function renderShopHtml(){
  let html='';
  const petTip=snapNow().petLevel.tooltip;
  for(const tier of ['regular','extreme','divine']){
    const label=tier[0].toUpperCase()+tier.slice(1);
    html+=`<div class="tier-block t${tier==='regular'?1:tier==='extreme'?2:4}">${blockHead(`${label} Shop`, `shop_${tier}`)}`;
    for(const u of CHALLENGE_SHOP[tier]){
      const lv=Math.min(u.max, C.getChallengeShop(state.col,u.id));
      const maxed=lv>=u.max;
      const tip=u.id==='e_pet_cap'?petTip:'';
      html+=`<div class="art-row">
        <div class="art-ico">🏅</div>
        <div class="art-desc">${u.name} — ${u.per}</div>
        ${capCell(lv, u.max, null, tip)}
        ${lvActionsHtml('cshop', u.id, maxed)}
      </div>`;
    }
    html+='</div>';
  }
  return html;
}
function renderChallenges(){
  const box=$('#chalGrid'); if(!box) return;
  document.querySelectorAll('[data-chaltab]').forEach(b=>{
    b.classList.toggle('on', b.dataset.chaltab===chalTab);
    b.classList.toggle('ghost', b.dataset.chaltab!==chalTab);
  });
  const overlay=$('#chalOverlay');
  const btnAll=$('#btnChalAllDone');
  const btnClr=$('#btnChalClear');
  if(chalTab==='shop'){
    if(overlay) overlay.innerHTML='';
    if(btnAll) btnAll.textContent='TOUT MAXER';
    if(btnClr) btnClr.textContent='TOUT À 0';
    const hint=$('#chalHint');
    if(hint) hint.textContent='Shop coins Regular / Extreme / Divine — pas dans l\'export';
    box.innerHTML=renderShopHtml();
    return;
  }
  if(btnAll) btnAll.textContent='TOUT FAIT (onglet)';
  if(btnClr) btnClr.textContent='RESET ONGLET';
  const ov=overlayChallenge();
  if(overlay&&ov&&chalTab==='divine'){
    const src=ov.ch.exportKey && statsNow()[ov.ch.exportKey]!=null
      ? ` · export ${ov.ch.exportKey}` : '';
    overlay.innerHTML=`<div class="chal-card">
      <b>Overlay — Divine Challenge ${ov.ch.n}</b>
      ${ov.ch.text}<br>
      <div style="display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap">
        <span>Progress</span>
        <button class="pixbtn ghost" data-ovp="-1">−</button>
        <span class="lvval" style="min-width:64px">${ov.progress}/${ov.goal??'?'}</span>
        <button class="pixbtn" data-ovp="1">+</button>
        <span class="muted">Reward: 10 Divine Coins${src}</span>
      </div>
    </div>`;
  } else if(overlay) overlay.innerHTML='';
  const hint=$('#chalHint');
  const list=CHALLENGES[chalTab]||[];
  const done=list.filter(c=>C.isChallengeDone(state.col,c.id)).length;
  if(hint) hint.textContent=`${done}/${list.length} done · +10 coins each`;
  box.innerHTML=list.map(c=>{
    const ok=C.isChallengeDone(state.col,c.id);
    return `<div class="art-row">
      <div class="art-ico">${ok?'✅':'⬜'}</div>
      <div class="art-desc"><b>#${c.n}</b> ${c.text}</div>
      <div class="art-actions art-toggle">
        <button class="pixbtn ${ok?'on':''}" data-chal="${c.id}">${ok?'FAIT':'TODO'}</button>
        ${c.n===7&&chalTab==='divine'?`<button class="pixbtn ghost" data-ovset="${c.id}">Overlay</button>`:''}
      </div>
    </div>`;
  }).join('');
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-chaltab]');
  if(t){ chalTab=t.dataset.chaltab; renderChallenges(); return; }
  const c=e.target.closest('[data-chal]');
  if(c){
    C.setChallengeDone(state.col,c.dataset.chal,!C.isChallengeDone(state.col,c.dataset.chal));
    C.saveCollections(state.col);renderChallenges(); return;
  }
  const op=e.target.closest('[data-ovp]');
  if(op){
    const cur=overlayChallenge();
    const goal=cur?.goal ?? 15;
    const ch=cur?.ch || CHALLENGES.divine.find(x=>x.id==='div_7');
    const progress=Math.max(0, Math.min(goal, (cur?.progress||0)+ +op.dataset.ovp));
    C.setChallengeOverlay(state.col, { id:ch.id, progress, goal, manual:true });
    C.saveCollections(state.col);renderChallenges(); return;
  }
  const os=e.target.closest('[data-ovset]');
  if(os){
    const ch=CHALLENGES.divine.find(x=>x.id===os.dataset.ovset);
    const prev=C.getChallengeOverlay(state.col);
    const data={ id:ch.id, goal:ch.goal??null };
    if(prev?.id===ch.id && prev.manual && prev.progress!=null) data.progress=prev.progress, data.manual=true;
    C.setChallengeOverlay(state.col, data);
    C.saveCollections(state.col);renderChallenges();
  }
});
$('#btnChalAllDone')?.addEventListener('click',()=>{
  if(chalTab==='shop'){
    for(const tier of Object.values(CHALLENGE_SHOP)) for(const u of tier) C.setChallengeShop(state.col,u.id,u.max);
    C.saveCollections(state.col);renderChallenges();touchCaps(); return;
  }
  for(const c of (CHALLENGES[chalTab]||[])) C.setChallengeDone(state.col,c.id,true);
  C.saveCollections(state.col);renderChallenges();
});
$('#btnChalClear')?.addEventListener('click',()=>{
  if(chalTab==='shop'){
    for(const tier of Object.values(CHALLENGE_SHOP)) for(const u of tier) C.setChallengeShop(state.col,u.id,0);
    C.saveCollections(state.col);renderChallenges();touchCaps(); return;
  }
  for(const c of (CHALLENGES[chalTab]||[])) C.setChallengeDone(state.col,c.id,false);
  C.saveCollections(state.col);renderChallenges();
});
document.addEventListener('click',e=>{
  const s=e.target.closest('[data-cshop]');
  if(s){
    const all=[...CHALLENGE_SHOP.regular,...CHALLENGE_SHOP.extreme,...CHALLENGE_SHOP.divine];
    const u=all.find(x=>x.id===s.dataset.cshop);
    C.setChallengeShop(state.col,u.id,applyDelta(C.getChallengeShop(state.col,u.id),s.dataset.d,u.max));
    C.saveCollections(state.col);renderChallenges();touchCaps();  }
});

/* ================= STORE ================= */
let storeTab='special';
function renderStore(){
  const box=$('#storeGrid'); if(!box) return;
  document.querySelectorAll('[data-storetab]').forEach(b=>{
    b.classList.toggle('on', b.dataset.storetab===storeTab);
    b.classList.toggle('ghost', b.dataset.storetab!==storeTab);
  });
  const hint=$('#storeHint');
  const snap=snapNow();
  const gemExp=statsNow().gem_upgrade_cap_increase;
  if(hint){
    hint.textContent=STORE_EXPORT_NOTE+(gemExp!=null?` · gem_upgrade_cap_increase +${gemExp}`:'');
    hint.title=snap.gemUpgrade.tooltip;
  }
  if(storeTab==='special'){
    let html='<div class="tier-block t4">'+blockHead('Founders','store_founders');
    for(const s of STORE_SPECIAL){
      const on=C.getStoreFlag(state.col,'special',s.id);
      html+=`<div class="store-check"><input type="checkbox" data-sflag="special:${s.id}" ${on?'checked':''}>
        <label><b>${s.name}</b><br><span class="muted">${s.effect}</span></label></div>`;
    }
    html+='</div><div class="tier-block t2">'+blockHead('Value Packs','store_packs');
    for(const p of STORE_VALUE_PACKS){
      const on=C.getStoreFlag(state.col,'packs',p.id);
      html+=`<div class="store-check"><input type="checkbox" data-sflag="packs:${p.id}" ${on?'checked':''}>
        <label><b>${p.name}</b> <span class="muted">· ${p.unlock}</span></label></div>`;
    }
    html+='</div>';
    box.innerHTML=html; return;
  }
  if(storeTab==='perk'){
    let html='<div class="tier-block t1">'+blockHead('Perks','store_perks');
    for(const p of STORE_PERKS){
      const on=C.getStoreFlag(state.col,'perks',p.id);
      html+=`<div class="store-check"><input type="checkbox" data-sflag="perks:${p.id}" ${on?'checked':''}>
        <label><b>${p.name}</b> — ${p.effect}</label></div>`;
    }
    html+='</div>';
    box.innerHTML=html; return;
  }
  if(storeTab==='unlocks'){
    let html='<div class="tier-block t2">'+blockHead('Gem Unlocks','store_unlocks');
    for(const u of STORE_GEM_UNLOCKS){
      const on=C.getStoreFlag(state.col,'unlocks',u.id);
      html+=`<div class="store-check"><input type="checkbox" data-sflag="unlocks:${u.id}" ${on?'checked':''}>
        <label><b>${u.name}</b> — ${u.cost} 💎 · ${u.effect}</label></div>`;
    }
    html+='</div>';
    box.innerHTML=html; return;
  }
  const gemCur=snap.gemUpgrade.current;
  const gemPot=snap.gemUpgrade.potential;
  let html='<div class="tier-block t4">'+blockHead('Gem Upgrades','store_gems');
  for(const u of STORE_GEM_UPGRADES){
    const current=u.baseMax+gemCur;
    const hard=u.baseMax+gemPot;
    const lv=Math.min(current, C.getStoreUpgrade(state.col,u.id));
    const maxed=lv>=current;
    html+=`<div class="art-row">
      <div class="art-ico">💎</div>
      <div class="art-desc"><b>${u.name}</b> — ${u.effect} · ${u.cost} 💎</div>
      ${capCell(lv, current, hard, snap.gemUpgrade.tooltip)}
      ${lvActionsHtml('sgup', u.id, maxed)}
    </div>`;
  }
  html+='</div>';
  box.innerHTML=html;
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-storetab]');
  if(t){ storeTab=t.dataset.storetab; renderStore(); return; }
  const g=e.target.closest('[data-sgup]');
  if(g){
    const u=STORE_GEM_UPGRADES.find(x=>x.id===g.dataset.sgup);
    const max=u.baseMax+capsNow().gemUpgrade;
    C.setStoreUpgrade(state.col,u.id,applyDelta(C.getStoreUpgrade(state.col,u.id),g.dataset.d,max));
    C.saveCollections(state.col);renderStore();
  }
});
document.addEventListener('change',e=>{
  const f=e.target.closest('[data-sflag]');
  if(!f) return;
  const [bucket,id]=f.dataset.sflag.split(':');
  C.setStoreFlag(state.col, bucket, id, f.checked);
  C.saveCollections(state.col);renderStore();
});

/* ================= STATUES / RESEARCH / MONUMENTS ================= */
import { STATUES, STATUE_STATES, visibleStatues, gatingInfo } from './game/statuesData.js';

let constructTab='statues';
function renderConstructStatuesHtml(){
  const maxW=maxWorldUnlocked();
  let h='';
  for(const w of [1,3,4]){
    if(w>maxW){ h+=`<h3>Monde ${w} <span class="muted">— verrouillé (Monument requis)</span></h3>`; continue; }
    const list=visibleStatues(maxW).filter(s=>s.world===w);
    h+=`<h3>Statues Monde ${w} <span class="muted">(${list.length})</span></h3>
      <div class="statue-board"><div class="statue-grid">`;
    for(const s of list){
      const st=C.getStatueState(state.col,s.num);
      const stDef=STATUE_STATES[st];
      const icon=st>=3?s.iconPlatinum:st===2?s.iconGilded:s.iconNormal;
      const rawBonus=st>=3?(s.platinumBonus||s.gildedBonus||s.bonus):st===2?(s.gildedBonus||s.bonus):s.bonus;
      const bonusHtml=rawBonus.split(' · ').map(b=>`<span class="bl">${b}</span>`).join('');
      h+=`<div class="statue-slot ${stDef.cls}" data-statue="${s.num}" title="${s.name} (${s.author})\n${rawBonus}\nClic : +1 · Clic droit : −1">
        <div class="statue-frame"><img src="${icon}" alt="${s.name}" loading="lazy"></div>
        <div class="statue-plate">${s.name}</div>
        <div class="statue-bonus"><span class="st-label">${stDef.name}${s.author?` · ${s.author}`:''}</span>${bonusHtml}</div>
      </div>`;
    }
    h+='</div></div>';
    const arr=list.map(s=>C.getStatueState(state.col,s.num));
    const g=gatingInfo({['W'+w]:arr})['W'+w];
    const built=arr.filter(v=>v>=1).length, gld=arr.filter(v=>v>=2).length;
    h+=`<p class="statue-meta">${built}/${list.length} construites · ${gld}/${list.length} gildées · `+
       (g.canPlatinize?'✓ platinisation possible':g.canGild?'⚠ toutes construites avant de gilder':'⚠ continue à construire')+'</p>';
  }
  return h;
}
function renderConstruct(){
  const body=$('#constructBody'); if(!body) return;
  renderProgress();
  document.querySelectorAll('[data-constructtab]').forEach(b=>{
    b.classList.toggle('on', b.dataset.constructtab===constructTab);
    b.classList.toggle('ghost', b.dataset.constructtab!==constructTab);
  });
  const hint=$('#constructHint');
  if(constructTab==='statues'){
    if(hint) hint.textContent='Statues depuis export — clic pour corriger';
    body.innerHTML=renderConstructStatuesHtml();
    return;
  }
  if(constructTab==='research'){
    if(hint) hint.textContent='Vein unlocks + Spawn Rate 2×';
    let html='<div class="tier-block t1">'+blockHead('Vein Unlocks','res_unlock');
    html+=RESEARCH_VEINS.map(v=>{
      const on=C.hasResearchUnlock(state.col,v.id);
      return `<div class="art-row"><div class="art-ico">${artIco(v.icon,'⛏')}</div><div class="art-desc"><b>${v.name}</b></div>
        <div class="art-actions art-toggle"><button class="pixbtn ${on?'on':''}" data-resu="${v.id}">${on?'UNLOCK':'—'}</button></div></div>`;
    }).join('')+'</div>';
    html+='<div class="tier-block t2" style="margin-top:12px">'+blockHead('Vein Spawn Rate 2×','res_spawn');
    html+=RESEARCH_VEINS.map(v=>{
      const on=C.hasResearchSpawn(state.col,v.id);
      return `<div class="art-row"><div class="art-ico">${artIco(v.icon,'⛏')}</div><div class="art-desc"><b>${v.name} Spawn</b></div>
        <div class="art-actions art-toggle"><button class="pixbtn ${on?'on':''}" data-ress="${v.id}">${on?'2×':'—'}</button></div></div>`;
    }).join('')+'</div>';
    body.innerHTML=html;
    return;
  }
  if(hint) hint.textContent='Monuments débloquent W2 / W3 / W4';
  body.innerHTML=`<div class="prestige-list">${MONUMENTS.map(m=>{
    const on=((state.col.monuments||{})[m.world]);
    return `<div class="art-row"><div class="art-ico">🏛</div><div class="art-desc"><b>Monument Monde ${m.world}</b> — ${m.cost}</div>
      <div class="art-actions art-toggle"><button class="pixbtn ${on?'on':''}" data-mon="${m.world}">${on?'CONSTRUIT':'À CONSTRUIRE'}</button></div></div>`;
  }).join('')}</div>`;
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-constructtab]');
  if(t){ constructTab=t.dataset.constructtab; renderConstruct(); return; }
  const s=e.target.closest('[data-statue]');
  if(s){
    C.cycleStatue(state.col,+s.dataset.statue);
    C.saveCollections(state.col);renderConstruct();renderRoadmap();touchCaps();
  }
  const m=e.target.closest('[data-mon]');
  if(m){state.col.monuments||={};state.col.monuments[m.dataset.mon]=!state.col.monuments[m.dataset.mon];C.saveCollections(state.col);renderConstruct();renderCards();renderRoadmap();}
  const ru=e.target.closest('[data-resu]');
  if(ru){ C.setResearchUnlock(state.col,ru.dataset.resu,!C.hasResearchUnlock(state.col,ru.dataset.resu)); C.saveCollections(state.col); renderConstruct(); return; }
  const rs=e.target.closest('[data-ress]');
  if(rs){ C.setResearchSpawn(state.col,rs.dataset.ress,!C.hasResearchSpawn(state.col,rs.dataset.ress)); C.saveCollections(state.col); renderConstruct(); }
});
document.addEventListener('contextmenu',e=>{
  const s=e.target.closest('[data-statue]');
  if(s){e.preventDefault();C.setStatueState(state.col,+s.dataset.statue,Math.max(0,C.getStatueState(state.col,+s.dataset.statue)-1));C.saveCollections(state.col);renderConstruct();touchCaps();}
});

/* ================= STARS / STARGAZING ================= */
let starTab='stars';
function renderStars(){
  const box=$('#starList'); if(!box) return;
  document.querySelectorAll('[data-startab]').forEach(b=>{
    b.classList.toggle('on', b.dataset.startab===starTab);
    b.classList.toggle('ghost', b.dataset.startab!==starTab);
  });
  const hint=$('#starHint');
  if(starTab==='stars'){
    const owned=STARS_FULL.filter(s=>C.getStarLevel(state.col,s.id)>0).length;
    if(hint) hint.textContent=`${owned}/${STARS_FULL.length} unlocked · telescope ${C.getStarUpgrade(state.col,'telescope')}/21`;
    box.innerHTML='<div class="tier-block t1">'+blockHead('Stars','star_stars')+STARS_FULL.map(s=>{
      const cap=starCapInfo(s, state.col);
      const stored=C.getStarLevel(state.col,s.id);
      const max=levelCeiling(cap.current, stored);
      const hard=cap.hard;
      const lv=stored;      const maxed=lv>=max && lv>0;
      const icon=`assets/cards/${s.name}.png`;
      return `<div class="art-row">
        <div class="art-ico"><img src="${icon}" alt="" loading="lazy" style="width:28px;height:28px;image-rendering:pixelated" onerror="this.parentNode.textContent='⭐'"></div>
        <div class="art-desc"><b>${s.name}</b> — ${s.perk}</div>
        ${capCell(lv, max, hard, cap.tooltip)}
        ${lvActionsHtml('starlv', s.id, maxed)}
      </div>`;
    }).join('')+'</div>';
  } else if(starTab==='upgrades'){
    if(hint) hint.textContent='Stargazing Upgrades (wiki) · lus à l\'import';
    box.innerHTML='<div class="tier-block t1">'+blockHead('Stargazing Upgrades','star_upg')+STAR_UPGRADES.map(u=>{
      const stored=C.getStarUpgrade(state.col,u.id);
      const max=levelCeiling(u.max, stored);
      const lv=stored;
      const maxed=lv>=max && lv>0;
      return `<div class="art-row">
        <div class="art-ico">${artIco('assets/stargazing/Telescope.png','🔭')}</div>
        <div class="art-desc"><b>${u.name}</b> — ${u.per}${u.telescope?` <span class="muted">(tel ${u.telescope}+)</span>`:''}</div>
        ${capCell(lv, max)}        ${lvActionsHtml('supg', u.id, maxed)}
      </div>`;
    }).join('')+'</div>';
  } else if(starTab==='super'){
    if(hint) hint.textContent='Super Stars upgrades';
    box.innerHTML='<div class="tier-block t2">'+blockHead('Super Stars','star_super')+SUPER_STAR_UPGRADES.map(u=>{
    const stored=C.getSuperStarUpgrade(state.col,u.id);
    const max=levelCeiling(u.max, stored);
    const lv=stored;
    const maxed=lv>=max;
    return `<div class="art-row">
      <div class="art-ico">${artIco('assets/stargazing/Super_Star.png','✨')}</div>
      <div class="art-desc"><b>${u.name}</b> — ${u.per}${u.telescope?` <span class="muted">(tel ${u.telescope}+)</span>`:''}</div>
      ${capCell(lv, max)}
      ${lvActionsHtml('ssupg', u.id, maxed)}
      </div>`;
    }).join('')+'</div>';
  } else {
    const bhLv=state.profile?.blackHoleLevel;
    if(hint) hint.textContent=bhLv!=null?`Black Hole niveau ${bhLv} — l'export ne liste pas les blessings`:'Black Hole blessings (toggle)';
    box.innerHTML='<div class="tier-block t4">'+blockHead('Black Hole Blessings','star_bh')+BLACK_HOLE_BLESSINGS.map(b=>{      const on=C.hasBlackHoleBlessing(state.col,b.id);
      return `<div class="art-row">
        <div class="art-ico">${artIco('assets/stargazing/BlackHole.png','🕳️')}</div>
        <div class="art-desc">${b.name}</div>
        <div class="art-actions art-toggle">
          <button class="pixbtn ${on?'on':''}" data-bh="${b.id}">${on?'ACTIF':'—'}</button>
        </div>
      </div>`;
    }).join('')+'</div>';
  }
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-startab]');
  if(t){ starTab=t.dataset.startab; renderStars(); return; }
  const sl=e.target.closest('[data-starlv]');
  if(sl){
    const s=STARS_FULL.find(x=>x.id===sl.dataset.starlv);
    const cur=C.getStarLevel(state.col,s.id);
    const formula=starCapInfo(s, state.col).current;
    C.setStarLevel(state.col,s.id,applyStoredDelta(cur,sl.dataset.d,formula));
    C.saveCollections(state.col);renderStars();touchCaps(); return;  }
  const u=e.target.closest('[data-supg]');
  if(u){
    const row=STAR_UPGRADES.find(x=>x.id===u.dataset.supg);
    const cur=C.getStarUpgrade(state.col,row.id);
    C.setStarUpgrade(state.col,row.id,applyStoredDelta(cur,u.dataset.d,row.max));    C.saveCollections(state.col);renderStars(); return;
  }
  const ss=e.target.closest('[data-ssupg]');
  if(ss){
    const row=SUPER_STAR_UPGRADES.find(x=>x.id===ss.dataset.ssupg);
    const cur=C.getSuperStarUpgrade(state.col,row.id);
    C.setSuperStarUpgrade(state.col,row.id,applyStoredDelta(cur,ss.dataset.d,row.max));
    C.saveCollections(state.col);renderStars();touchCaps(); return;  }
  const bh=e.target.closest('[data-bh]');
  if(bh){ C.toggleBlackHoleBlessing(state.col,bh.dataset.bh); C.saveCollections(state.col); renderStars(); touchCaps(); }
});
$('#btnStarMaxTab')?.addEventListener('click',()=>{
  if(starTab==='stars') for(const s of STARS_FULL) C.setStarLevel(state.col,s.id,starCapInfo(s,state.col).current);
  else if(starTab==='upgrades') for(const u of STAR_UPGRADES) C.setStarUpgrade(state.col,u.id,u.max);
  else if(starTab==='super') for(const u of SUPER_STAR_UPGRADES) C.setSuperStarUpgrade(state.col,u.id,u.max);
  else for(const b of BLACK_HOLE_BLESSINGS){ state.col.blackHole||={}; state.col.blackHole[b.id]=true; }
  C.saveCollections(state.col);renderStars();touchCaps();
});
$('#btnStarClearTab')?.addEventListener('click',()=>{
  if(starTab==='stars') for(const s of STARS_FULL) C.setStarLevel(state.col,s.id,0);
  else if(starTab==='upgrades') for(const u of STAR_UPGRADES) C.setStarUpgrade(state.col,u.id,0);
  else if(starTab==='super') for(const u of SUPER_STAR_UPGRADES) C.setSuperStarUpgrade(state.col,u.id,0);
  else state.col.blackHole={};
  C.saveCollections(state.col);renderStars();touchCaps();
});

function applySection(secId, zero){
  const col=state.col;
  const mx=v=>zero?0:v;
  const on=!zero;
  switch(secId){
    case 'fish_n1':
      for(const u of NOTICE_UPGRADES_T1) C.setFishLv(col,'notice',u.id,mx(noticeT1Max(u,col)));
      C.saveCollections(col); renderFishing(); touchCaps(); return;
    case 'fish_n2':
      for(const u of NOTICE_UPGRADES_T2) C.setFishLv(col,'notice',u.id,mx(u.max));
      C.saveCollections(col); renderFishing(); return;
    case 'fish_u1':
      for(const u of FISH_UPGRADES_T1) C.setFishLv(col,'upgrades',u.id,mx(u.max));
      C.saveCollections(col); renderFishing(); return;
    case 'fish_u2':
      for(const u of FISH_UPGRADES_T2) C.setFishLv(col,'upgrades',u.id,mx(u.max));
      C.saveCollections(col); renderFishing(); return;
    case 'fish_docks':
      for(const d of FISHING_DOCKS) C.setDockUnlocked(col,d.id,on);
      C.saveCollections(col); renderFishing(); return;
    case 'fish_e1':
      for(const u of ENHANCE_T1) C.setFishLv(col,'enhance',u.id,mx(u.max));
      C.saveCollections(col); renderFishing(); return;
    case 'fish_e2':
      for(const u of ENHANCE_T2) C.setFishLv(col,'enhance',u.id,mx(u.max));
      C.saveCollections(col); renderFishing(); return;
    case 'fish_leg':
      for(const f of LEGENDARY_FISH) C.setFishLv(col,'legendary',f.id,mx(2));
      C.saveCollections(col); renderFishing(); touchCaps(); return;
    case 'arch_upg':
      for(const u of ARCH_UPGRADES) C.setArchLv(col,'upgrades',u.id,mx(u.max));
      C.saveCollections(col); renderArchaeology(); return;
    case 'arch_idols':
      for(const i of ARCH_IDOLS) C.setArchLv(col,'idols',i.id,mx(idolMax(i)));
      C.saveCollections(col); renderArchaeology(); touchCaps(); return;
    case 'drone_core':
      for(const u of DRONE_CORE_UPGRADES) C.setDroneCore(col,u.id,mx(u.maxBase));
      C.saveCollections(col); renderDrones(); return;
    case 'drone_suit': {
      const cap=suitCapFromExport(state.parsed?.stats||{}, C.getCaps(col));
      for(const s of DRONE_SUITS) C.setDroneSuitLv(col,s.id,mx(cap));
      C.saveCollections(col); renderDrones(); return;
    }
    case 'drone_fuel':
      for(const f of DRONE_FUEL) C.setDroneFuel(col,f.id,mx(f.maxGrade));
      C.saveCollections(col); renderDrones(); return;
    case 'shop_regular':
      for(const u of CHALLENGE_SHOP.regular) C.setChallengeShop(col,u.id,mx(u.max));
      C.saveCollections(col); renderChallenges(); touchCaps(); return;
    case 'shop_extreme':
      for(const u of CHALLENGE_SHOP.extreme) C.setChallengeShop(col,u.id,mx(u.max));
      C.saveCollections(col); renderChallenges(); touchCaps(); return;
    case 'shop_divine':
      for(const u of CHALLENGE_SHOP.divine) C.setChallengeShop(col,u.id,mx(u.max));
      C.saveCollections(col); renderChallenges(); touchCaps(); return;
    case 'store_founders':
      for(const s of STORE_SPECIAL) C.setStoreFlag(col,'special',s.id,on);
      C.saveCollections(col); renderStore(); return;
    case 'store_packs':
      for(const p of STORE_VALUE_PACKS) C.setStoreFlag(col,'packs',p.id,on);
      C.saveCollections(col); renderStore(); return;
    case 'store_perks':
      for(const p of STORE_PERKS) C.setStoreFlag(col,'perks',p.id,on);
      C.saveCollections(col); renderStore(); return;
    case 'store_unlocks':
      for(const u of STORE_GEM_UNLOCKS) C.setStoreFlag(col,'unlocks',u.id,on);
      C.saveCollections(col); renderStore(); return;
    case 'store_gems': {
      const gemCur=snapNow().gemUpgrade.current;
      for(const u of STORE_GEM_UPGRADES) C.setStoreUpgrade(col,u.id,mx(u.baseMax+gemCur));
      C.saveCollections(col); renderStore(); return;
    }
    case 'ws':
      for(const u of WORKSHOP_UPGRADES) C.setWorkshopLevel(col,u.id,mx(workshopMax(u)));
      C.saveCollections(col); renderWorkshop(); return;
    case 'art_1': case 'art_2': case 'art_3': case 'art_4': {
      const tier=+secId.slice(4);
      for(const a of ARTIFACTS.filter(x=>x.tier===tier)) C.setArtifactLevel(col,a.id,mx(artifactMax(a)));
      C.saveCollections(col); renderArtifacts(); renderRoadmap(); return;
    }
    case 'res_unlock':
      for(const v of RESEARCH_VEINS) C.setResearchUnlock(col,v.id,on);
      C.saveCollections(col); renderConstruct(); return;
    case 'res_spawn':
      for(const v of RESEARCH_VEINS) C.setResearchSpawn(col,v.id,on);
      C.saveCollections(col); renderConstruct(); return;
    case 'star_stars':
      for(const s of STARS_FULL) C.setStarLevel(col,s.id,mx(starCapInfo(s,col).current));
      C.saveCollections(col); renderStars(); touchCaps(); return;
    case 'star_upg':
      for(const u of STAR_UPGRADES) C.setStarUpgrade(col,u.id,mx(u.max));
      C.saveCollections(col); renderStars(); return;
    case 'star_super':
      for(const u of SUPER_STAR_UPGRADES) C.setSuperStarUpgrade(col,u.id,mx(u.max));
      C.saveCollections(col); renderStars(); touchCaps(); return;
    case 'star_bh':
      if(zero) col.blackHole={};
      else { col.blackHole||={}; for(const b of BLACK_HOLE_BLESSINGS) col.blackHole[b.id]=true; }
      C.saveCollections(col); renderStars(); touchCaps(); return;
    default: return;
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-secmax],[data-seczero]');
  if(!b) return;
  applySection(b.dataset.secmax||b.dataset.seczero, 'seczero' in b.dataset);
});

/* ================= HISTORIQUE ================= */
let histSelected = 0;
function renderHistory(){
  const h=loadHistory(),sel=$('#histSelect'),out=$('#histOut');
  if(!sel||!out) return;
  const keep=histSelected;
  sel.innerHTML=h.map((x,i)=>`<option value="${i}">${new Date(x.importedAt).toLocaleString('fr')} · ${x.version}</option>`).join('');
  if(h.length){
    histSelected=Math.min(Math.max(0,keep), h.length-1);
    sel.value=String(histSelected);
  }
  if(h.length<2){
    out.innerHTML='<p class="muted">Importe un 2e export pour comparer. Choisis un ancien snapshot pour le diff vs le plus récent.</p>';
    return;
  }
  const oldIdx=histSelected===0?1:histSelected;
  const d=diffExports(h[oldIdx],h[0]);
  let html=`<h3>Évolutions — ${new Date(h[oldIdx].importedAt).toLocaleString('fr')} → plus récent</h3>`;
  for(const c of d.changed.slice(0,30))html+=`<div class="statline"><span>${c.key}</span><b>${fmtStat(c.from)} → ${fmtStat(c.to)} ${c.dir==='up'?'📈':'📉'}</b></div>`;
  if(!d.changed.length) html+='<p class="muted">Aucune stat numérique n\'a changé.</p>';
  if(d.added.length)html+=`<h3 class="ok">Nouvelles stats (${d.added.length})</h3><p class="ok" style="font-size:8px">${d.added.map(a=>a.key).join(', ')}</p>`;
  out.innerHTML=html;
}
$('#histSelect')?.addEventListener('change',e=>{
  histSelected=+e.target.value;
  renderHistory();
});

/* ---------- init ---------- */
(function hydrateCapsFromHistory(){
  const caps=C.getCaps(state.col);
  const h=loadHistory();
  if(!(caps.artifactT4||caps.workshop) && h[0]?.stats){
    C.applyExportCaps(state.col,h[0].stats); C.saveCollections(state.col);
  }
  if(h[0]?.stats && !Object.keys(state.col.droneCore||{}).length){
    applyDronesFromExport(h[0].stats); C.saveCollections(state.col);
  }
  if(h[0]?.stats) C.applyExportFishing(state.col, h[0].stats);
  if(h[0]?.stats?.skill_tree_nodes_array && !Object.keys(state.col.skills||{}).length){
    applyExportArrays(state.col, h[0].stats); C.saveCollections(state.col);
  }
})();
renderCards();renderPets();renderArtifacts();renderWorkshop();renderSkills();renderDrones();renderChallenges();renderStore();renderConstruct();renderStars();renderFishing();renderArchaeology();renderHistory();renderDashTools();renderDashCaps();renderStocks();renderProgress();renderRoadmap();
renderGuidePage();renderGemsPage();renderTop();
show('guide');
