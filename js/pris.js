import { VAROR, RATT, RATTER } from './data.js';

// Hittar erbjudanden för en vara i en butik. Ett erbjudande: {namn, text, antal, pris, per:'st'|'kg', min, max, enhet, ord, medlem}
export function traffar(id, lista) {
  const v = VAROR[id];
  return (lista || []).filter(o => v.re.test(o.namn) && !(v.inte && v.inte.test(o.namn + ' ' + o.text)));
}

// Kostnad för `mangd` av varan med ett visst erbjudande, eller null om det inte går att räkna.
export function medErbjudande(id, mangd, o) {
  const v = VAROR[id];
  if (o.per === 'kg') return v.e === 'g' ? { kr: mangd / 1000 * o.pris, st: null, storlek: null, full: true } : null;
  let storlek = v.f;
  if (!v.pack) {
    if (o.min == null || o.enhet !== v.e) return null;
    storlek = v.f >= o.min && v.f <= o.max ? v.f : o.min;
  }
  const st = Math.ceil(mangd / storlek - 0.05);
  const n = Math.max(1, st);
  // Priset gäller bara hela "2 för"-grupper. Resten betalas till ordinarie pris.
  const ord = o.ord ?? v.p * storlek / v.f;
  const max = +(o.text.match(/max (\d+) köp/i)?.[1] ?? Infinity);
  const grupper = Math.min(max, Math.floor(n / o.antal));
  return { kr: grupper * o.pris + (n - grupper * o.antal) * ord, st: n, storlek, full: grupper > 0 };
}

export function uppskattat(id, mangd) {
  const v = VAROR[id];
  const st = Math.max(1, Math.ceil(mangd / v.f - 0.05));
  return { kr: st * v.p, st, storlek: v.f, erbj: null };
}

export function billigast(id, mangd, lista) {
  let b = uppskattat(id, mangd);
  for (const o of traffar(id, lista)) {
    const k = medErbjudande(id, mangd, o);
    if (k && k.full && k.kr < b.kr) b = { ...k, erbj: o };
  }
  return b;
}

export function mangder(dagar, port) {
  const m = {};
  for (const d of dagar) {
    const r = RATT[d];
    if (!r) continue;
    for (const [id, x] of Object.entries(r.i)) m[id] = (m[id] || 0) + x * port / 4;
  }
  return m;
}

// ICA är grunden. En butik till tas med bara om den sparar minst `grans` kronor.
export function inkop(dagar, port, erbj, grans) {
  const m = mangder(dagar, port);
  const per = {};
  for (const [id, x] of Object.entries(m)) {
    per[id] = {};
    for (const b of ['ica', 'coop', 'maxi']) per[id][b] = billigast(id, x, erbj[b]);
  }
  const summa = bs => Object.values(per).reduce((s, p) => s + Math.min(...bs.map(b => p[b].kr)), 0);
  const valda = ['ica'];
  const spar = {};
  for (const b of ['coop', 'maxi']) spar[b] = summa(['ica']) - summa(['ica', b]);
  for (;;) {
    const kvar = ['coop', 'maxi'].filter(b => !valda.includes(b))
      .map(b => [b, summa(valda) - summa([...valda, b])]).sort((a, b) => b[1] - a[1])[0];
    if (!kvar || kvar[1] < Math.max(grans, 1)) break;
    valda.push(kvar[0]);
  }
  const rader = Object.entries(per).map(([id, p]) => {
    const b = valda.reduce((x, y) => p[y].kr < p[x].kr - 0.5 ? y : x);
    return { id, mangd: m[id], butik: b, ...p[b] };
  });
  return { rader, valda, spar, summa: summa(valda), baraIca: summa(['ica']) };
}

// Ungefärlig kostnad för en rätt, bara den del av förpackningarna som används.
export function rattKr(id, port, erbj) {
  return Object.entries(RATT[id].i).reduce((s, [v, x]) => {
    const behov = x * port / 4;
    let kr = behov / VAROR[v].f * VAROR[v].p;
    for (const lista of Object.values(erbj)) {
      const b = billigast(v, behov, lista);
      if (b.erbj) kr = Math.min(kr, b.st ? b.kr * Math.min(1, behov / (b.st * b.storlek)) : b.kr);
    }
    return s + kr;
  }, 0);
}

// Provar många veckor och väljer den som är billig, varierad och inte upprepar förra veckorna.
export function planera({ erbj, port, grans, forra = [], fast = {}, rnd = Math.random }) {
  const fria = [0, 1, 2, 3, 4].filter(d => !(d in fast));
  const fasta = Object.values(fast);
  let pool = RATTER.filter(r => !r.reserv && !fasta.includes(r.id)).map(r => r.id);
  const nya = pool.filter(x => !forra[0]?.includes(x));
  if (nya.length >= fria.length) pool = nya; // inget från förra veckan
  let bast = null, poang = Infinity;
  for (let k = 0; k < 500; k++) {
    const p = [...pool];
    const val = fria.map(() => p.splice(Math.floor(rnd() * p.length), 1)[0]);
    const alla = [...fasta, ...val].map(x => RATT[x]).filter(Boolean);
    let s = inkop([...fasta, ...val], port, erbj, grans).summa + rnd() * 40;
    const rakna = f => alla.reduce((o, r) => (o[r[f]] = (o[r[f]] || 0) + 1, o), {});
    for (const n of Object.values(rakna('typ'))) if (n > 1) s += (n - 1) ** 2 * 45;
    for (const n of Object.values(rakna('kol'))) if (n > 1) s += (n - 1) ** 2 * 25;
    if (!alla.some(r => r.typ === 'fisk')) s += 80;
    for (const v of val) s += forra[1]?.includes(v) ? 50 : 0;
    if (s < poang) { poang = s; bast = val; }
  }
  bast.sort((a, b) => RATT[a].h - RATT[b].h); // färskvaror först i veckan
  const dagar = [];
  for (let d = 0; d < 5; d++) dagar[d] = d in fast ? fast[d] : bast.shift();
  return dagar;
}
