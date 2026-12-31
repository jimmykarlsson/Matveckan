import test from 'node:test';
import assert from 'node:assert/strict';
import { ica, coop, storlek } from './tolka.mjs';
import { VAROR, RATTER } from '../js/data.js';
import { traffar, medErbjudande, billigast, inkop, planera, mangder } from '../js/pris.js';

// Texterna är kopierade från butikernas sidor 31 december 2026.
const I = [
  ['Spaghetti', 'ICA. 1 kg. Jmfpris 12:50/kg. Ord.pris 16:90 kr.', '2 för 25 kr 2 för 25:-'],
  ['Räkor med skal L', 'Royal Greenland. 500 g. Jmfpris 125:00/kg. Ord.pris 88:52 kr.', '2 för 125 kr'],
  ['Cashewnötter', 'ICA Gott Liv. 500 g. Jmfpris 139:80/kg. Ord.pris 77:50 kr. 30dgr.pris 69:90 kr.', '69,90 kr/st 6990 /st'],
  ['Chips, Tacosås, Tortilla original', 'Santa Maria. 185 g, 200 g, 230 g, 320 g. Max 1 köp/hushåll. Jmfpris 34:38-59:46/kg. Ord.pris 12:80-23:61 kr.', '5 för 55 kr'],
].map(x => ica(...x));
const C = [
  ['Se 4 varor, Matlagnings-/vispgrädde, Arla Köket, 5 deciliter, Medlemspris 2 för 45 kronor, Jämförpris 45kr per liter', ''],
  ['Spara i lista, Majskycklingbröstfiléer, Sverige/Guldfågeln, 1000 gram, Medlemspris 2 för 199 kronor, Jämförpris 99,50 per kilo', ''],
  ['Spara i lista, Räkor, Royal Greenland, 400 gram, Erbjudande 2 för 69 kronor, Jämförpris 86,25 per kilo', 'Frysta. Med skal.'],
  ['Spara i lista, Fläskytterfilé, Sverige/Dalsjöfors, cirka 900 gram, Erbjudande 69 kronor och 90 öre per kilo', ''],
  ['Se 5 varor, Delikatesspotatis, Sverige/Coop, mellan 900 till 1000 gram, Erbjudande 2 för 35 kronor, Jämförpris mellan 17,50 till 19,44 per kilo', ''],
  ['Se 3 varor, Gratäng, Peka, 800 gram, Erbjudande 2 för 45 kronor, Max 2 köp per hushåll', 'potatisgratäng'],
].map(x => coop(...x));

test('tolkar ICA', () => {
  assert.deepEqual([I[0].antal, I[0].pris, I[0].min, I[0].ord, I[0].per], [2, 25, 1000, 16.9, 'st']);
  assert.equal(I[2].pris, 69.9);
  assert.deepEqual([I[3].min, I[3].max], [185, 320]);
});
test('tolkar Coop', () => {
  assert.deepEqual([C[0].namn, C[0].antal, C[0].pris, C[0].min, C[0].enhet, C[0].medlem], ['Matlagnings-/vispgrädde', 2, 45, 500, 'ml', true]);
  assert.deepEqual([C[3].pris, C[3].per], [69.9, 'kg']);
  assert.deepEqual([C[4].min, C[4].max], [900, 1000]);
});
test('storlekar', () => {
  assert.deepEqual(storlek('10 x 33 cl'), { min: 3300, max: 3300, enhet: 'ml' });
  assert.equal(storlek('1,5 kg').min, 1500);
  assert.equal(storlek('st').min, null);
});
test('rätt vara får rätt erbjudande', () => {
  assert.equal(traffar('rakor', [...I, ...C]).length, 0, 'räkor med skal är inte skalade räkor');
  assert.equal(traffar('kyckling', C).length, 1);
  assert.equal(traffar('potatis', C).length, 1);
  assert.equal(traffar('gradde', C).length, 1);
});
test('"2 för" gäller bara om man behöver två', () => {
  assert.equal(billigast('spaghetti', 500, I).erbj, null);
  const k = medErbjudande('spaghetti', 2000, I[0]);
  assert.deepEqual([k.kr, k.st], [25, 2]);
  assert.equal(Math.round(medErbjudande('spaghetti', 3000, I[0]).kr * 10), 419);
});
test('max antal köp per hushåll', () => {
  const o = ica('Nötfärs', 'Sverige. 800 g. Max 1 köp/hushåll. Ord.pris 109:00 kr.', '79 kr/st');
  assert.equal(medErbjudande('fars', 1600, o).kr, 188);
});
test('extra butik bara över gränsen', () => {
  const d = ['kycklingris', 'thaiwok', 'rester', 'rester', 'rester'];
  assert.deepEqual(inkop(d, 4, { coop: C }, 20).valda, ['ica', 'coop']);
  assert.deepEqual(inkop(d, 4, { coop: C }, 500).valda, ['ica']);
  assert.equal(Object.keys(mangder(['rester', 'ute'], 4)).length, 0);
});
test('rätterna är hela och har högst fem ingredienser', () => {
  assert.equal(RATTER.length, 17);
  for (const r of RATTER) {
    assert.ok(Object.keys(r.i).length <= 5, r.n);
    for (const v of Object.keys(r.i)) assert.ok(VAROR[v], v);
  }
});
test('planeraren', () => {
  for (let k = 0; k < 20; k++) {
    const forra = planera({ erbj: {}, port: 4, grans: 20 });
    const p = planera({ erbj: {}, port: 4, grans: 20, forra: [forra], fast: { 0: 'rester' } });
    assert.equal(p[0], 'rester');
    assert.equal(new Set(p).size, 5);
    assert.ok(p.filter(x => forra.includes(x)).length === 0);
    assert.ok(p.every(x => !RATTER.find(r => r.id === x)?.reserv));
  }
});
