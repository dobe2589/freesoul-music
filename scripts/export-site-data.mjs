// 把 Firestore 的公開內容整理成靜態檔案（public/data/），訪客就不必直接讀資料庫。
// 資料庫裡的 base64 圖片會存成一般圖檔。任何一步失敗都會中止，保留上一版檔案。
// 用法：node scripts/export-site-data.mjs
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';

const cfg = JSON.parse(await readFile(new URL('../firebase-applet-config.json', import.meta.url), 'utf8'));
const HOST = process.env.FIRESTORE_HOST ?? 'https://firestore.googleapis.com'; // 測試時可換成模擬伺服器
const BASE = `${HOST}/v1/projects/${cfg.projectId}/databases/${cfg.firestoreDatabaseId}/documents`;
const OUT = new URL(process.env.OUT_DIR ?? '../public/data/', import.meta.url);
const IMG = new URL('img/', OUT);

function decode(v) {
  if ('nullValue' in v) return null;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('arrayValue' in v) return (v.arrayValue.values ?? []).map(decode);
  if ('mapValue' in v) return decodeFields(v.mapValue.fields);
  return Object.values(v)[0]; // string, boolean, double, timestamp
}
const decodeFields = (fields = {}) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, decode(v)]));

let bytes = 0;
// 用查詢（runQuery）讀取，和網站本身的讀法相同；REST 的列表功能會被資料庫拒絕（403）。
async function readCollection(name) {
  const res = await fetch(`${BASE}:runQuery?key=${cfg.apiKey}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: name }] } }),
    signal: AbortSignal.timeout(120000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`讀取 ${name} 失敗：HTTP ${res.status} ${text.slice(0, 300)}`);
  bytes += text.length;
  const rows = JSON.parse(text);
  const failed = rows.find(r => r.error);
  if (failed) throw new Error(`讀取 ${name} 中斷：${JSON.stringify(failed.error).slice(0, 300)}`);
  return rows.filter(r => r.document).map(({ document: d }) => ({ ...decodeFields(d.fields), id: d.name.split('/').pop() }));
}

const images = new Map();
const EXT = { jpeg: 'jpg', 'svg+xml': 'svg' };
function extractImages(value) {
  if (typeof value === 'string') {
    const m = value.match(/^data:image\/([\w+.-]+);base64,(.+)$/s);
    if (!m) return value;
    const buf = Buffer.from(m[2], 'base64');
    const file = `${createHash('sha256').update(buf).digest('hex').slice(0, 16)}.${EXT[m[1]] ?? m[1]}`;
    images.set(file, buf);
    return `/data/img/${file}`;
  }
  if (Array.isArray(value)) return value.map(extractImages);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, extractImages(v)]));
  return value;
}

const raw = {};
for (const name of ['config', 'locations', 'timeline', 'main_lines', 'singers', 'albums']) raw[name] = await readCollection(name);
for (const name of ['config', 'locations', 'timeline', 'singers', 'albums']) {
  if (!raw[name].length) throw new Error(`${name} 是空的，為了安全不更新網站資料`);
}

const byOrder = list => list.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.id.localeCompare(b.id));
const { id: _, ...general } = raw.config.find(d => d.id === 'general') ?? {};
const data = extractImages({
  config: general,
  locations: raw.locations.sort((a, b) => a.id.localeCompare(b.id)),
  timeline: byOrder(raw.timeline),
  mainLines: byOrder(raw.main_lines),
  singers: byOrder(raw.singers),
  albums: byOrder(raw.albums),
  gameDevlogs: raw.config.find(d => d.id === 'gameDevlogs')?.items ?? [],
});

await mkdir(IMG, { recursive: true });
const existing = new Set(await readdir(IMG));
for (const [file, buf] of images) if (!existing.has(file)) await writeFile(new URL(file, IMG), buf);
await writeFile(new URL('site.json', OUT), JSON.stringify(data, null, 1) + '\n');
for (const file of existing) if (!images.has(file)) await rm(new URL(file, IMG));

const count = Object.entries(raw).map(([k, v]) => `${k} ${v.length}`).join('、');
console.log(`完成：${count}；圖片 ${images.size} 張；從資料庫讀取 ${(bytes / 1048576).toFixed(1)} MB`);
