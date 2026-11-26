/**
 * Builds src/data/cities.json from GeoNames cities15000 (CC BY 4.0).
 * Usage: node scripts/build-cities.mjs
 */
import { createWriteStream } from 'node:fs';
import { mkdir, unlink, readFile } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const execFileAsync = promisify(execFile);
const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const tmpDir = join(root, '.tmp-geonames');
const zipPath = join(tmpDir, 'cities15000.zip');
const txtPath = join(tmpDir, 'cities15000.txt');
const outPath = join(root, 'src/data/cities.json');
const LIMIT = 5000;

async function download() {
  await mkdir(tmpDir, { recursive: true });
  const url = 'https://download.geonames.org/export/dump/cities15000.zip';
  await execFileAsync('curl', ['-fsSL', '-o', zipPath, url], { cwd: root });
  await execFileAsync('unzip', ['-o', zipPath, '-d', tmpDir], { cwd: root });
}

function parseLine(line) {
  const cols = line.split('\t');
  if (cols.length < 15) return null;
  const population = Number(cols[14]);
  if (!Number.isFinite(population) || population <= 0) return null;
  const lat = Math.round(Number(cols[4]) * 10000) / 10000;
  const lon = Math.round(Number(cols[5]) * 10000) / 10000;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const row = [cols[1], cols[2], cols[8], lat, lon, population];
  const admin1 = cols[10]?.trim();
  if (admin1) row.splice(3, 0, admin1);
  return row;
}

async function main() {
  try {
    await download();
  } catch {
    if (!(await readFile(txtPath, 'utf8').catch(() => null))) {
      console.error('GeoNames download failed and no cached cities15000.txt');
      process.exit(1);
    }
  }
  const rows = [];
  const rl = createInterface({ input: createReadStream(txtPath), crlfDelay: Infinity });
  for await (const line of rl) {
    const row = parseLine(line);
    if (row) rows.push(row);
  }
  rows.sort((a, b) => b[b.length - 1] - a[a.length - 1]);
  const top = rows.slice(0, LIMIT);
  await mkdir(dirname(outPath), { recursive: true });
  await writeJson(outPath, top);
  console.log(`Wrote ${top.length} cities to ${outPath} (${(JSON.stringify(top).length / 1024).toFixed(0)} KB)`);
}

async function writeJson(path, data) {
  const stream = createWriteStream(path);
  stream.write('[\n');
  for (let i = 0; i < data.length; i += 1) {
    const comma = i < data.length - 1 ? ',' : '';
    stream.write(`  ${JSON.stringify(data[i])}${comma}\n`);
  }
  stream.write(']\n');
  await new Promise((resolve, reject) => {
    stream.on('finish', resolve);
    stream.on('error', reject);
    stream.end();
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});