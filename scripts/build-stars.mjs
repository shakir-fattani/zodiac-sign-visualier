#!/usr/bin/env node
/**
 * Builds src/data/stars.json from the HYG star database (CC BY-SA 4.0).
 *
 * Usage:
 *   curl -L -o hyg.csv.gz https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v40.csv.gz
 *   gunzip hyg.csv.gz
 *   node scripts/build-stars.mjs path/to/hyg.csv
 *
 * Selects ~20 bright named stars and the 27 nakshatra yogataras (common modern identifications; alternatives noted).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** [display name, Bayer/Flamsteed key "Alp Tau" or "41 Ari"] */
const BRIGHT = [
  ['Sirius', 'Alp CMa'], ['Canopus', 'Alp Car'], ['Rigil Kentaurus', 'Alp Cen'], ['Arcturus', 'Alp Boo'],
  ['Vega', 'Alp Lyr'], ['Capella', 'Alp Aur'], ['Rigel', 'Bet Ori'], ['Procyon', 'Alp CMi'],
  ['Achernar', 'Alp Eri'], ['Betelgeuse', 'Alp Ori'], ['Altair', 'Alp Aql'], ['Acrux', 'Alp Cru'],
  ['Aldebaran', 'Alp Tau'], ['Antares', 'Alp Sco'], ['Spica', 'Alp Vir'], ['Pollux', 'Bet Gem'],
  ['Fomalhaut', 'Alp PsA'], ['Deneb', 'Alp Cyg'], ['Regulus', 'Alp Leo'], ['Castor', 'Alp Gem'],
  ['Polaris', 'Alp UMi'],
];

/** [nakshatra index (0 = Ashwini), yogatara key, display name, alternatives] */
const YOGATARAS = [
  [0, 'Bet Ari', 'Sheratan', ''],
  [1, '41 Ari', '41 Arietis', '35 Ari also cited'],
  [2, 'Eta Tau', 'Alcyone', ''],
  [3, 'Alp Tau', 'Aldebaran', ''],
  [4, 'Lam Ori', 'Meissa', ''],
  [5, 'Alp Ori', 'Betelgeuse', ''],
  [6, 'Bet Gem', 'Pollux', ''],
  [7, 'Del Cnc', 'Asellus Australis', ''],
  [8, 'Eps Hya', 'Eps Hydrae', 'Zet Hya also cited'],
  [9, 'Alp Leo', 'Regulus', ''],
  [10, 'Del Leo', 'Zosma', ''],
  [11, 'Bet Leo', 'Denebola', ''],
  [12, 'Del Crv', 'Algorab', ''],
  [13, 'Alp Vir', 'Spica', ''],
  [14, 'Alp Boo', 'Arcturus', ''],
  [15, 'Alp Lib', 'Zubenelgenubi', 'Iot Lib also cited'],
  [16, 'Del Sco', 'Dschubba', ''],
  [17, 'Alp Sco', 'Antares', ''],
  [18, 'Lam Sco', 'Shaula', ''],
  [19, 'Del Sgr', 'Kaus Media', ''],
  [20, 'Sig Sgr', 'Nunki', ''],
  [21, 'Alp Aql', 'Altair', ''],
  [22, 'Bet Del', 'Rotanev', ''],
  [23, 'Lam Aqr', 'Lambda Aquarii', ''],
  [24, 'Alp Peg', 'Markab', ''],
  [25, 'Gam Peg', 'Algenib', 'Alp And also cited'],
  [26, 'Zet Psc', 'Zeta Piscium', ''],
];

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if (ch === ',' && !quoted) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

function indexCatalogue(path) {
  const [header, ...lines] = readFileSync(path, 'utf8').split('\n');
  const cols = parseCsvLine(header);
  const col = (name) => cols.indexOf(name);
  const [iBayer, iFlam, iCon, iRa, iDec, iMag] = ['bayer', 'flam', 'con', 'ra', 'dec', 'mag'].map(col);
  const byKey = new Map();
  for (const line of lines) {
    if (!line) continue;
    const f = parseCsvLine(line);
    const con = f[iCon];
    const row = { ra: Number(f[iRa]), dec: Number(f[iDec]), mag: Number(f[iMag]) };
    // Multiple-star components carry a suffix ("Alp-1"); index them under the base letter too.
    const bayer = f[iBayer]?.replace(/-\d+$/, '');
    for (const key of [bayer && `${bayer} ${con}`, f[iFlam] && `${f[iFlam]} ${con}`]) {
      if (!key) continue;
      const prev = byKey.get(key);
      // Prefer the primary component / brightest entry for multiple stars.
      if (!prev || row.mag < prev.mag) byKey.set(key, row);
    }
  }
  return byKey;
}

function main() {
  const csv = process.argv[2];
  if (!csv) throw new Error('Usage: node scripts/build-stars.mjs path/to/hygdata.csv');
  const cat = indexCatalogue(csv);
  const need = (key) => {
    const row = cat.get(key);
    if (!row) throw new Error(`Star ${key} not found in catalogue`);
    return row;
  };
  const stars = new Map();
  for (const [name, key] of BRIGHT) {
    const r = need(key);
    stars.set(key, { id: key.replace(' ', '-').toLowerCase(), name, designation: key, raHours: +r.ra.toFixed(6), decDeg: +r.dec.toFixed(5), mag: +r.mag.toFixed(2), bright: true });
  }
  for (const [nak, key, name, alternatives] of YOGATARAS) {
    const r = need(key);
    const prev = stars.get(key);
    const base = prev ?? { id: key.replace(' ', '-').toLowerCase(), name, designation: key, raHours: +r.ra.toFixed(6), decDeg: +r.dec.toFixed(5), mag: +r.mag.toFixed(2), bright: false };
    stars.set(key, { ...base, yogataraOf: nak, ...(alternatives ? { alternatives } : {}) });
  }
  const out = {
    source: 'HYG database v4.0 (astronexus), https://github.com/astronexus/HYG-Database',
    license: 'CC BY-SA 4.0',
    epoch: 'J2000',
    stars: [...stars.values()],
  };
  const target = fileURLToPath(new URL('../src/data/stars.json', import.meta.url));
  writeFileSync(target, `${JSON.stringify(out, null, 1)}\n`);
  process.stdout.write(`Wrote ${out.stars.length} stars to ${target}\n`);
}

main();
