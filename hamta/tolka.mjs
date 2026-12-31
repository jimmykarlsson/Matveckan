// Tolkar texten på butikernas erbjudandesidor. Rena funktioner, testas i test.mjs.
const tal = s => parseFloat(String(s).replace(/\s/g, '').replace(':', '.').replace(',', '.'));
const ENH = { g: ['g', 1], gram: ['g', 1], kg: ['g', 1000], kilo: ['g', 1000], ml: ['ml', 1], milliliter: ['ml', 1],
  cl: ['ml', 10], centiliter: ['ml', 10], dl: ['ml', 100], deciliter: ['ml', 100], l: ['ml', 1000], liter: ['ml', 1000] };

export function storlek(t) {
  const u = Object.keys(ENH).sort((a, b) => b.length - a.length).join('|');
  const T = '\\d+(?:[.,]\\d+)?';
  const m = t.match(new RegExp(`(?:(\\d+)\\s?x\\s?)?(${T})(?:\\s?(?:-|–|till)\\s?(${T}))?\\s?(${u})(?![a-zåäö])`, 'i'));
  if (!m) return { min: null, max: null, enhet: null };
  const [e, f] = ENH[m[4].toLowerCase()], x = m[1] ? +m[1] : 1;
  const min = tal(m[2]) * f * x;
  let max = m[3] ? tal(m[3]) * f * x : min;
  for (const y of t.slice(m.index + m[0].length).matchAll(new RegExp(`^(?:,\\s?${T}\\s?(?:${u}))+`, 'gi')))
    for (const z of y[0].matchAll(new RegExp(`(${T})\\s?(${u})`, 'gi'))) max = Math.max(max, tal(z[1]) * ENH[z[2].toLowerCase()][1]);
  return { min, max, enhet: e };
}

// ICA: namn, beskrivning ("ICA. 600 g. Jmfpris 33:33/kg. Ord.pris 24:90 kr.") och pris ("2 för 40 kr", "85 kr/st", "79 kr/kg")
export function ica(namn, text, pris) {
  const m = pris.match(/(?:(\d+)\s*för\s*)?(\d[\d\s]*(?:[,:]\d+)?)\s*kr(?:\s*\/\s*(st|kg|förp|hg))?/i);
  if (!m || m[3]?.toLowerCase() === 'hg') return null;
  const ord = text.match(/Ord\.?\s?pris\s*(\d+(?::\d+)?)/i);
  return { namn: namn.trim(), text: text.trim().slice(0, 220), antal: +(m[1] || 1), pris: tal(m[2]), per: m[3]?.toLowerCase() === 'kg' ? 'kg' : 'st',
    ...storlek(text.split(/Jmfpris|Ord\.?\s?pris/i)[0]), ord: ord && m[3]?.toLowerCase() !== 'kg' ? tal(ord[1]) : null, medlem: false };
}

// Coop: knappens uppläsningstext, t.ex. "Se 4 varor, Grädde, Arla, 5 deciliter, Medlemspris 2 för 45 kronor, Jämförpris ..."
export function coop(etikett, extra = '') {
  const m = etikett.match(/^(?:Se \d+ varor|Spara i lista), (.+?), (Medlemspris|Erbjudande) (?:(\d+) för )?(\d+) kronor(?: och (\d+) öre)?(?: per (styck|kilo))?/i);
  if (!m) return null;
  const [namn, ...rest] = m[1].split(', ');
  return { namn, text: (rest.join(', ') + '. ' + extra).trim().slice(0, 220), antal: +(m[3] || 1), pris: +m[4] + (m[5] ? +m[5] / 100 : 0),
    per: m[6]?.toLowerCase() === 'kilo' ? 'kg' : 'st', ...storlek(rest.join(', ')), ord: null, medlem: m[2].toLowerCase() === 'medlemspris' };
}
