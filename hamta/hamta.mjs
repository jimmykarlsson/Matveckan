// Läser veckans erbjudanden från butikernas egna sidor. Körs av GitHub Actions.
import { chromium } from 'playwright';
import { readFile, writeFile } from 'node:fs/promises';
import { ica, coop } from './tolka.mjs';

const FIL = new URL('../data/erbjudanden.json', import.meta.url);
const SIDOR = {
  ica: 'https://www.ica.se/erbjudanden/ica-kvantum-farjestaden-1003656/',
  coop: 'https://www.coop.se/butiker-erbjudanden/coop/coop-brofastet/',
  maxi: 'https://www.ica.se/erbjudanden/maxi-ica-stormarknad-kalmar-1004348/',
};

async function lasIca(sida) {
  await sida.locator('main article').first().waitFor({ timeout: 30000 });
  await sida.waitForTimeout(2000);
  const kort = await sida.locator('main article').evaluateAll(a => a.map(x => {
    const p = [...x.querySelectorAll('p')].map(y => y.textContent);
    const kopia = x.cloneNode(true);
    kopia.querySelectorAll('p,button').forEach(y => y.remove());
    const w = document.createTreeWalker(kopia, NodeFilter.SHOW_TEXT), t = [];
    while (w.nextNode()) t.push(w.currentNode.data);
    return [p[0] || '', p[1] || '', t.join(' ')];
  }));
  return kort.map(k => ica(...k));
}

async function lasCoop(sida) {
  const kort = sida.locator('main li:has(h3)');
  await sida.locator('main li h3').nth(4).waitFor({ timeout: 30000 });
  await sida.waitForTimeout(2000);
  const ut = [];
  for (const k of await kort.all()) {
    const s = await k.ariaSnapshot();
    const m = [...s.matchAll(/button "((?:[^"\\]|\\.)*)"/g)].map(x => x[1]).find(x => /(Medlemspris|Erbjudande) \d/.test(x));
    if (m) ut.push(coop(m, (await k.innerText()).replace(/\s+/g, ' ')));
  }
  return ut;
}

const gammal = await readFile(FIL, 'utf8').then(JSON.parse).catch(() => ({}));
const ny = {};
const webb = await chromium.launch();
for (const [b, url] of Object.entries(SIDOR)) {
  const sida = await webb.newPage({ locale: 'sv-SE' });
  try {
    const svar = await sida.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    if (!svar.ok()) throw new Error('HTTP ' + svar.status());
    const alla = (await (b === 'coop' ? lasCoop(sida) : lasIca(sida))).filter(o => o && o.namn && o.pris > 0);
    const sedda = new Set();
    const lista = alla.filter(o => { const k = o.namn + o.text + o.antal + o.pris; return !sedda.has(k) && sedda.add(k); });
    if (lista.length < 5) throw new Error('hittade bara ' + lista.length + ' erbjudanden');
    ny[b] = { hamtad: new Date().toISOString(), lista };
    console.log(b, lista.length, 'erbjudanden');
  } catch (e) {
    console.log(`::warning::${b}: ${e.message}`);
    if (gammal[b]) ny[b] = gammal[b]; // appen struntar i erbjudanden från en annan vecka
  }
  await sida.close();
}
await webb.close();
await writeFile(FIL, JSON.stringify(ny, null, 1) + '\n');
