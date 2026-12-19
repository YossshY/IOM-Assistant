/* ============================================================
   inputs.js — Ce que l'export ne contient pas, saisi à la main et gardé dans le navigateur :
   relevés du stock de gemmes, gain par jour, plafond de grade du Prism, ressources du Monde 4.
   ============================================================ */
const KEY = 'iom-guide-inputs';
const HOUR = 3600000;
const MAX_READINGS = 40;

export function loadInputs() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return {}; }
}
export function saveInputs(v) {
  try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; }
}

/** Ajoute un relevé de gemmes ; un relevé à moins d'une heure du précédent le remplace. */
export function addGemReading(inputs, gems, t = Date.now()) {
  const h = Array.isArray(inputs.gems) ? inputs.gems.slice() : [];
  const last = h[h.length - 1];
  if (last && t - last.t < HOUR) h.pop();
  h.push({ t, gems });
  inputs.gems = h.slice(-MAX_READINGS);
  return inputs;
}
export function latestGems(inputs) {
  const h = Array.isArray(inputs.gems) ? inputs.gems : [];
  return h.length ? h[h.length - 1] : null;
}

/** Ressource saisie (barres, filons, étoiles, poissons) ; null ou '' efface. */
export function setResource(inputs, name, value, t = Date.now()) {
  inputs.stocks = Object.assign({}, inputs.stocks);
  if (value === null || value === undefined || value === '') delete inputs.stocks[name];
  else inputs.stocks[name] = value;
  inputs.stocksAt = t;
  return inputs;
}

/** Ce que le guide utilise : { prismCap, stocks } (gemmes comprises, sous le nom « Gems »). */
export function guideInputs(inputs = loadInputs()) {
  const g = latestGems(inputs);
  const stocks = Object.assign({}, inputs.stocks);
  if (g) stocks.Gems = g.gems;
  return { prismCap: Number.isFinite(inputs.prismCap) ? inputs.prismCap : null, stocks: Object.keys(stocks).length ? stocks : null };
}
