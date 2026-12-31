import { VAROR, RATTER, RATT, BUTIKER, AVD } from './data.js';
import { inkop, planera, rattKr } from './pris.js';
import * as L from './lager.js';
import { rattIkon } from './ikoner.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const START = '2027-01-04';
const DAGAR = ['Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag'];
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dat = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c, 12); };
const plus = (s, n) => { const d = dat(s); d.setDate(d.getDate() + n); return iso(d); };
const mandag = s => plus(s, -((dat(s).getDay() + 6) % 7));
const veckonr = s => { const t = dat(plus(mandag(s), 3)); return 1 + Math.round((t - dat(mandag(`${t.getFullYear()}-01-04`)) - 3 * 864e5) / (7 * 864e5)); };
const kort = s => dat(s).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' }).replace('.', '');
const kr = x => Math.round(x) + ' kr';
const idag = () => iso(new Date());
// På helgen visas nästa vecka, eftersom det är den ni ska planera.
const startVecka = () => { const i = idag(), m = dat(i).getDay() % 6 === 0 ? plus(mandag(i), 7) : mandag(i); return m < START ? START : m; };

let vecka = startVecka(), flik = 'vecka', erbjFil = {}, ark = null;
const IKON = { v: '<path d="M15 5l-7 7 7 7"/>', h: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', i: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>' };
const ikon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON[n]}</svg>`;

const inst = () => ({ port: 4, grans: 20, ...L.get('inst', {}) });
const plan = (v = vecka) => L.get('plan/' + v);
// Bara erbjudanden som hämtats under veckan som visas får räknas.
function erbj(v = vecka) {
  const ut = {};
  for (const [b, x] of Object.entries(erbjFil)) if (mandag(iso(new Date(x.hamtad))) === v) ut[b] = x.lista;
  return ut;
}
const dagKlass = r => RATT[r]?.typ || 'rester';
const dagNamn = r => RATT[r]?.n || (r === 'ute' ? 'Ingen matlagning' : 'Rester');
const mangdText = (id, x) => { const e = VAROR[id].e; x = Math.round(x * 10) / 10;
  return e === 'g' ? (x >= 1000 ? (x / 1000).toLocaleString('sv-SE') + ' kg' : x + ' g') : e === 'ml' ? (x / 100).toLocaleString('sv-SE') + ' dl' : x.toLocaleString('sv-SE') + ' st'; };

function nyPlan(fast) {
  const i = inst();
  L.set('plan/' + vecka, planera({ erbj: erbj(), port: i.port, grans: i.grans, fast, forra: [plan(plus(vecka, -7)) || [], plan(plus(vecka, -14)) || []] }));
}
function sattDag(d, r) { const p = [...plan()]; p[d] = r; L.set('plan/' + vecka, p); }

function erbjText() {
  const e = erbj(), har = Object.keys(e), saknas = Object.keys(BUTIKER).filter(b => !e[b]);
  if (!har.length) return idag() < vecka ? `Priserna är uppskattade. Veckans erbjudanden hämtas måndag morgon ${kort(vecka)}, så vänta gärna med att handla till dess.` : 'Priserna är uppskattade. Det finns inga hämtade erbjudanden för den här veckan.';
  return `Räknat med veckans erbjudanden från ${har.map(b => BUTIKER[b].kort).join(', ')}. Övriga priser är uppskattade${saknas.length ? `, och ${saknas.map(b => BUTIKER[b].kort).join(' och ')} gick inte att hämta` : ''}.`;
}
function butikText(k) {
  const extra = k.valda.filter(b => b !== 'ica');
  if (extra.length) return `Handla även på ${extra.map(b => BUTIKER[b].n).join(' och ')}. Det sparar ungefär ${kr(k.baraIca - k.summa)} jämfört med bara ICA.`;
  return Object.keys(erbj()).length ? 'Handla allt på ICA Kvantum. De andra butikerna är inte tillräckligt mycket billigare den här veckan.' : 'Handla på ICA Kvantum Färjestaden.';
}

function visaTopp() {
  const p = { vecka: `Vecka ${veckonr(vecka)}`, handla: 'Handla', ratter: 'Rätter' }[flik];
  $('#topp').innerHTML = `<h1>${p}<small>${flik === 'ratter' ? `${RATTER.length} rätter, högst fem ingredienser` : `${flik === 'handla' ? `Vecka ${veckonr(vecka)}, ` : ''}${kort(vecka)} till ${kort(plus(vecka, 4))}`}</small></h1>
  ${flik === 'ratter' ? '' : `<button class="rund" data-g="bak" aria-label="Förra veckan" ${vecka <= START ? 'disabled' : ''}>${ikon('v')}</button><button class="rund" data-g="fram" aria-label="Nästa vecka">${ikon('h')}</button>`}
  <button class="rund" data-g="inst" aria-label="Inställningar">${ikon('i')}</button>`;
  $('#flikar').innerHTML = [['vecka', 'Veckan'], ['handla', 'Handla'], ['ratter', 'Rätter']].map(([a, b]) => `<button data-flik="${a}" ${flik === a ? 'aria-current="page"' : ''}>${b}</button>`).join('');
}
const synkRuta = () => ({ felkod: '<div class="obs">Familjekoden stämmer inte, så listan delas inte. <br><button class="knapp ljus" data-g="inst">Ändra koden</button></div>',
  saknar: '<div class="obs">Skriv in familjekoden för att dela planen med varandra. <br><button class="knapp ljus" data-g="inst">Skriv in koden</button></div>',
  offline: '<p class="lugn">Ingen kontakt just nu. Ändringar sparas här och delas när nätet är tillbaka.</p>' })[L.status.lage] || '';

function visaVecka() {
  const p = plan(), i = inst(), e = erbj();
  if (!p) return `<div class="block">${synkRuta()}<h2>Ingen plan för veckan än</h2><p>Appen väljer fem middagar bland era rätter. Den blandar fisk, kyckling, färs och korv och tar hänsyn till erbjudanden.</p><button class="knapp" data-g="planera">Planera veckan</button></div>`;
  const k = inkop(p, i.port, e, i.grans);
  return p.map((r, d) => { const dag = plus(vecka, d);
    return `<button class="dag ${dagKlass(r)} ${dag === idag() ? 'idag' : dag < idag() ? 'forbi' : ''}" data-dag="${d}"><span class="d"><b>${dag === idag() ? 'I dag' : DAGAR[d].slice(0, 3)}</b>${kort(dag)}</span><span class="r">${dagNamn(r)}</span><span class="k">${rattIkon(r)}${RATT[r] ? RATT[r].tid + ' min' : ''}</span></button>`; }).join('') +
  `<div class="block">${synkRuta()}<p class="sum"><span>Att handla för</span><span>cirka ${kr(k.summa)}</span></p><p>${butikText(k)}</p><p class="lugn">${erbjText()}</p>
  <div class="rad"><button class="knapp" data-flik="handla">Visa inköpslistan</button><button class="knapp ljus" data-g="planera">Gör en ny plan</button></div></div>`;
}

// Texten som klistras in hos Claude. Bara det som handlas på ICA Kvantum och inte är avbockat.
function icaText(satt) {
  const i = inst(), k = inkop(plan(), i.port, erbj(), i.grans);
  const rader = k.rader.filter(r => r.butik === 'ica' && !L.get(`kryss/${vecka}/${r.id}`)).map(r => {
    const v = VAROR[r.id], o = r.erbj;
    return `- ${v.n}, ${v.pack ? mangdText(r.id, Math.ceil(r.mangd)) : r.st ? `${r.st} st à ${mangdText(r.id, r.storlek)}` : mangdText(r.id, r.mangd)}${o ? ` (erbjudande: ${o.antal > 1 ? o.antal + ' för ' : ''}${String(o.pris).replace('.', ',')} kr${o.per === 'kg' ? '/kg' : ''}, ${o.namn})` : ''}`;
  });
  for (const n of L.nycklar(`egen/${vecka}/`)) { const x = L.get(n); if (!x.k) rader.push(`- ${x.n}`); }
  if (!rader.length) return '';
  return (satt === 'sjalv'
    ? 'Lägg de här varorna i min inköpslista på ica.se, så att de syns i handscannern på ICA Kvantum Färjestaden. Rör inget annat i listan.'
    : 'Lägg de här varorna i min korg på ICA Handla Online, ICA Kvantum Färjestaden. Välj ett vanligt, prisvärt alternativ. Säg till om något saknas. Boka ingen tid och betala inte, det gör jag själv.')
    + `\n\nMatveckan, vecka ${veckonr(vecka)}:\n${rader.join('\n')}`;
}

function visaHandla() {
  const p = plan(), i = inst();
  if (!p) return `<div class="block"><h2>Listan är tom</h2><p>Planera veckan först, så fylls listan på.</p><button class="knapp" data-g="planera">Planera veckan</button></div>`;
  const k = inkop(p, i.port, erbj(), i.grans);
  const kv = id => L.get(`kryss/${vecka}/${id}`) ? 'checked' : '';
  let h = `<div class="block">${synkRuta()}<p class="sum"><span>Totalt</span><span>cirka ${kr(k.summa)}</span></p><p>${butikText(k)}</p><p class="lugn">${erbjText()}</p></div>`;
  for (const b of k.valda) {
    const rader = k.rader.filter(r => r.butik === b);
    if (!rader.length) continue;
    h += `<section class="butik"><h2>${BUTIKER[b].n}</h2>`;
    for (const a of AVD) {
      const av = rader.filter(r => VAROR[r.id].a === a);
      if (av.length) h += `<h3>${a}</h3>` + av.map(r => { const o = r.erbj;
        return `<label class="vara"><input type="checkbox" data-kryss="${r.id}" ${kv(r.id)}><span><b>${VAROR[r.id].n}</b><small>${VAROR[r.id].pack ? mangdText(r.id, Math.ceil(r.mangd)) : r.st ? `${r.st} st à ${mangdText(r.id, r.storlek)}, ${mangdText(r.id, r.mangd)} går åt` : mangdText(r.id, r.mangd)}</small>${o ? `<small class="e">${o.antal > 1 ? o.antal + ' för ' : ''}${String(o.pris).replace('.', ',')} kr${o.per === 'kg' ? '/kg' : ''}, ${esc(o.namn)}${o.medlem ? ' (medlemspris)' : ''}${/max \d/i.test(o.text) ? ', ' + esc(o.text.match(/max \d[^.]*/i)[0].toLowerCase()) : ''}</small>` : ''}</span><span class="p">${o ? '' : 'ca '}${kr(r.kr)}</span></label>`; }).join('');
    }
    h += '</section>';
  }
  const egna = L.nycklar(`egen/${vecka}/`);
  h += `<section class="butik"><h2>Annat ni behöver</h2>` + egna.map(n => { const x = L.get(n); return `<div class="vara"><input type="checkbox" id="${esc(n)}" data-egen="${esc(n)}" ${x.k ? 'checked' : ''}><label for="${esc(n)}"><b>${esc(x.n)}</b></label><button class="bort" data-bort="${esc(n)}">Ta bort</button></div>`; }).join('') +
  `<form class="egen" style="margin-top:14px"><input name="n" maxlength="60" placeholder="Frukt, yoghurt, blöjor" aria-label="Lägg till vara" autocomplete="off"><button class="knapp">Lägg till</button></form></section>`;
  h += `<section class="butik"><h2>Skicka till ICA</h2><p style="margin:8px 0 14px">Knapparna kopierar det som inte är avbockat. Klistra in texten hos Claude, som lägger in varorna åt er.</p><div class="rad"><button class="knapp" data-g="sjalv">Handla själv</button><button class="knapp ljus" data-g="online">Handla online</button></div><p class="lugn" style="margin:12px 0 20px">Handla själv: varorna hamnar i ICAs inköpslista, som syns i handscannern. Handla online: varorna läggs i korgen och ni betalar själva.</p></section>`;
  const bas = [...new Set(p.flatMap(r => RATT[r]?.bas || []))];
  if (bas.length) h += `<section class="butik"><h2>Kolla att ni har hemma</h2><p style="margin:8px 0 20px">${bas.join(', ')}.</p></section>`;
  return h;
}
const valrad = (r, attr, e, port) => `<button class="val ${r.typ}" ${attr}><i>${rattIkon(r.id)}</i><span><b>${r.n}</b><small>${r.tid} minuter</small></span><span>ca ${kr(rattKr(r.id, port, e))}</span></button>`;
function visaRatter() {
  const e = erbj(), { port } = inst(), f = x => RATTER.filter(r => !!r.reserv === x).map(r => valrad(r, `data-ratt="${r.id}"`, e, port)).join('');
  return `<div class="block"><div>${f(false)}</div><h2>I reserv</h2><p class="lugn">Snabba rätter att byta till när det krisar. Appen väljer dem aldrig själv.</p><div>${f(true)}</div><p class="lugn">Priset gäller det som går åt till ${port} portioner.</p></div>`;
}

function arkHtml() {
  const { port } = inst(), stang = `<button class="rund" data-g="stang" aria-label="Stäng">${ikon('x')}</button>`;
  if (ark.typ === 'inst') {
    const i = inst(), val = (n, l, o) => `<div class="falt"><label for="i-${n}">${l}</label><select id="i-${n}" data-inst="${n}">${o.map(([v, t]) => `<option value="${v}" ${i[n] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
    return `<div class="arktopp"><div><h2 id="arkrubrik">Inställningar</h2></div>${stang}</div><div class="block" style="padding-top:0">
    ${val('port', 'Portioner per middag', [[4, '4'], [5, '5'], [6, '6'], [8, '8']])}
    ${val('grans', 'Åk till en butik till om det sparar', [[1, 'något alls'], [20, 'minst 20 kr'], [50, 'minst 50 kr'], [100, 'minst 100 kr']])}
    <div class="falt"><label for="i-tema">Utseende i den här mobilen</label><select id="i-tema">${[['auto', 'Som mobilen'], ['ljust', 'Ljust'], ['morkt', 'Mörkt']].map(([v, t]) => `<option value="${v}" ${window.tema.val() === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <h2>Dela med familjen</h2>
    ${!L.konfig ? '<p>Delningen är inte påslagen än. Allt sparas bara i den här webbläsaren. Så här slår du på den: följ README i GitHub-repot.</p>' : `<form class="egen" data-kod><input name="kod" value="${esc(L.hamtaKod())}" placeholder="Familjekod" aria-label="Familjekod" autocomplete="off" autocapitalize="off"><button class="knapp">Spara</button></form>
    <p class="lugn">${{ synkad: 'Planen och listan delas.', felkod: 'Koden stämmer inte.', offline: 'Ingen kontakt med databasen just nu.', saknar: 'Ingen kod inskriven.' }[L.status.lage] || ''}</p>${L.hamtaKod() ? '<button class="knapp ljus" data-g="lank">Kopiera länk till familjen</button><p class="lugn">Den som har länken kan se och ändra planen, så skicka den bara till varandra.</p>' : ''}`}</div>`;
  }
  const d = ark.dag, id = ark.dag != null ? plan()[d] : ark.ratt, r = RATT[id];
  if (ark.typ === 'byt') {
    const p = plan(), e = erbj(), lista = RATTER.filter(x => !p.includes(x.id));
    return `<div class="arktopp"><div><h2 id="arkrubrik">Vad blir det på ${DAGAR[d].toLowerCase()}?</h2></div>${stang}</div><div class="block" style="padding-top:0"><div class="rad"><button class="knapp ljus" data-satt="rester">Rester</button><button class="knapp ljus" data-satt="ute">Ingen matlagning</button></div><div>${lista.map(x => valrad(x, `data-satt="${x.id}"`, e, port)).join('')}</div></div>`;
  }
  const knappar = d == null ? '' : `<div class="rad"><button class="knapp" data-g="byt">Byt rätt</button>${r ? '<button class="knapp ljus" data-satt="rester">Vi äter rester</button>' : ''}</div>
  <div class="falt"><label for="flytta">Byt plats med</label><select id="flytta"><option value="">Välj dag</option>${DAGAR.map((n, x) => x === d ? '' : `<option value="${x}">${n}, ${dagNamn(plan()[x])}</option>`).join('')}</select></div>`;
  const topp = `<div class="arktopp ${dagKlass(id)}">${rattIkon(id)}<div><h2 id="arkrubrik">${dagNamn(id)}</h2><p>${d != null ? DAGAR[d] + (r ? ', ' : '') : ''}${r ? `${r.tid} minuter, ${port} portioner` : ''}</p></div>${stang}</div>`;
  if (!r) return `${topp}<div class="block"><p>Inget läggs på inköpslistan för den här dagen.</p>${knappar}</div>`;
  return `${topp}<div class="block"><div><h2>Ingredienser</h2><ul class="ing">${Object.entries(r.i).map(([v, x]) => `<li><span>${VAROR[v].n}</span><span>${mangdText(v, x * port / 4)}</span></li>`).join('')}</ul></div>
  <p class="lugn">Från skafferiet: ${r.bas.join(', ')}.</p><div><h2>Gör så här</h2><ol class="gor">${r.g.map(s => `<li>${s}</li>`).join('')}</ol></div>${r.tips ? `<p>${r.tips}</p>` : ''}${port !== 4 ? '<p class="lugn">Mått i stegen är för 4 portioner.</p>' : ''}${knappar}</div>`;
}

function rita() {
  const f = document.activeElement, skriver = f?.matches('input:not([type=checkbox])') ? f : null;
  const varde = skriver?.value, id = skriver?.name;
  visaTopp();
  $('#vy').innerHTML = { vecka: visaVecka, handla: visaHandla, ratter: visaRatter }[flik]();
  const a = $('#ark');
  if (ark) { if (!(skriver && a.contains(skriver))) { const y = a.scrollTop; a.innerHTML = arkHtml(); a.scrollTop = ark.ny ? 0 : y; ark.ny = false; } if (!a.open) a.showModal(); } else if (a.open) a.close();
  if (id === 'n') { const n = $('#vy input[name=n]'); if (n) { n.value = varde; n.focus(); } }
}
const oppna = x => { ark = { ...x, ny: true }; rita(); };
let tid; const nota = t => { const n = $('#not'); n.textContent = t; n.classList.add('pa'); clearTimeout(tid); tid = setTimeout(() => n.classList.remove('pa'), 2600); };

document.addEventListener('click', async ev => {
  if (ev.target.id === 'ark') { ark = null; return rita(); }
  const b = ev.target.closest('button'); if (!b) return;
  const s = b.dataset;
  if (s.flik) { flik = s.flik; rita(); scrollTo(0, 0); }
  else if (s.dag) oppna({ typ: 'ratt', dag: +s.dag });
  else if (s.ratt) oppna({ typ: 'ratt', ratt: s.ratt });
  else if (s.satt) { const d = ark.dag; ark = null; sattDag(d, s.satt); nota('Inköpslistan är uppdaterad'); }
  else if (s.bort) L.set(s.bort, null);
  else if (s.g === 'stang') { ark = null; rita(); }
  else if (s.g === 'byt') oppna({ typ: 'byt', dag: ark.dag });
  else if (s.g === 'inst') oppna({ typ: 'inst' });
  else if (s.g === 'bak' || s.g === 'fram') { vecka = plus(vecka, s.g === 'fram' ? 7 : -7); rita(); }
  else if (s.g === 'planera') {
    // Dagar som redan varit rörs inte.
    const p = plan(), fast = {}; if (p) p.forEach((r, d) => { if (plus(vecka, d) < idag()) fast[d] = r; });
    if (p && L.nycklar(`kryss/${vecka}/`).some(n => L.get(n)) && !b.dataset.saker) { b.dataset.saker = 1; b.textContent = 'Ni har börjat handla. Planera om ändå?'; return; }
    nyPlan(fast); nota('Veckan är planerad');
  } else if (s.g === 'sjalv' || s.g === 'online') {
    const t = icaText(s.g);
    if (!t) return nota('Allt på ICA-listan är redan avbockat');
    try { await navigator.clipboard.writeText(t); nota('Kopierat. Klistra in hos Claude'); } catch { prompt('Kopiera texten:', t); }
  } else if (s.g === 'lank') {
    const u = location.origin + location.pathname + '#kod=' + encodeURIComponent(L.hamtaKod());
    try { await navigator.clipboard.writeText(u); nota('Länken är kopierad'); } catch { prompt('Kopiera länken:', u); }
  }
});
document.addEventListener('change', ev => {
  const t = ev.target, s = t.dataset;
  if (t.id === 'i-tema') window.tema.satt(t.value);
  else if (s.kryss) L.set(`kryss/${vecka}/${s.kryss}`, t.checked);
  else if (s.egen) L.set(s.egen, { ...L.get(s.egen), k: t.checked });
  else if (s.inst) L.set('inst', { ...inst(), [s.inst]: +t.value });
  else if (t.id === 'flytta' && t.value) { const p = [...plan()], a = ark.dag, b = +t.value; [p[a], p[b]] = [p[b], p[a]]; ark = null; L.set('plan/' + vecka, p); nota('Dagarna har bytt plats'); }
});
document.addEventListener('submit', async ev => {
  ev.preventDefault();
  const f = ev.target;
  if (f.elements.kod) { f.elements.kod.blur(); await L.bytKod(f.elements.kod.value); return rita(); }
  const n = f.elements.n.value.trim(); if (!n) return;
  f.elements.n.value = '';
  L.set(`egen/${vecka}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, { n, k: false });
});
$('#ark').addEventListener('cancel', () => { ark = null; });

L.vidAndring(rita);
const hamtaErbj = () => fetch('data/erbjudanden.json', { cache: 'no-cache' }).then(r => r.json()).then(j => { erbjFil = j; rita(); }).catch(() => {});
rita(); hamtaErbj(); L.synka();
setInterval(() => document.hidden || L.synka(), 6000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { L.synka(); hamtaErbj(); } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
