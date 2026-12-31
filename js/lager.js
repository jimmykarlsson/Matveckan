// Sparar allt lokalt direkt och synkar med Supabase när det går. Varje sak är en egen rad,
// så att två personer kan bocka av samtidigt utan att skriva över varandra.
import { SUPABASE_URL, SUPABASE_NYCKEL } from './config.js';
const las = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const skriv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* fullt eller avstängt */ } };

let rader = las('mv.rader', {});
let ko = las('mv.ko', {});
let kod = new URLSearchParams(location.hash.slice(1)).get('kod') || las('mv.kod', '');
let nar = () => {};
let igang = false;
export const status = { lage: 'lokal' };
if (kod) skriv('mv.kod', kod);

export const konfig = !!(SUPABASE_URL && SUPABASE_NYCKEL);
export const hamtaKod = () => kod;
export const get = (k, d = null) => rader[k] ?? d;
export const nycklar = pre => Object.keys(rader).filter(k => k.startsWith(pre) && rader[k] !== null);
export const vidAndring = f => { nar = f; };

export function set(k, v) {
  rader[k] = v; ko[k] = v;
  skriv('mv.rader', rader); skriv('mv.ko', ko);
  nar(); synka();
}
export function bytKod(k) {
  kod = k.trim(); skriv('mv.kod', kod);
  history.replaceState(null, '', kod ? '#kod=' + encodeURIComponent(kod) : location.pathname);
  return synka();
}
async function rpc(namn, args) {
  const r = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/${namn}`, {
    method: 'POST', signal: AbortSignal.timeout(10000),
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_NYCKEL, Authorization: 'Bearer ' + SUPABASE_NYCKEL },
    body: JSON.stringify(args),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(t.includes('okänd kod') ? 'kod' : 'fel');
  return t ? JSON.parse(t) : null;
}
export async function synka() {
  if (!konfig) { status.lage = 'lokal'; return; }
  if (!kod) { status.lage = 'saknar'; return; }
  if (igang) return;
  igang = true;
  const fore = JSON.stringify(rader) + status.lage;
  try {
    for (const k of Object.keys(ko)) {
      const v = ko[k];
      await rpc('spara', { p_kod: kod, p_nyckel: k, p_varde: v });
      if (ko[k] === v) { delete ko[k]; skriv('mv.ko', ko); }
    }
    const ny = {};
    for (const { nyckel, varde } of await rpc('hamta', { p_kod: kod })) ny[nyckel] = varde;
    rader = { ...ny, ...ko };
    skriv('mv.rader', rader);
    status.lage = 'synkad';
  } catch (e) { status.lage = e.message === 'kod' ? 'felkod' : 'offline'; }
  igang = false;
  if (fore !== JSON.stringify(rader) + status.lage) nar();
}
