// 每週檢查 YouTube 頻道與 Apple Music 的新作品，寫入 public/pending-releases.json。
// 只負責「找到」，不會公開任何東西；是否上架由後台「待審作品」決定。
// 用法：node scripts/check-releases.mjs
import { readFile, writeFile } from 'node:fs/promises';

const OUT = new URL('../public/pending-releases.json', import.meta.url);
const MAX_ITEMS = 300;
const FIRST_RUN_ALBUM_DAYS = 180; // 第一次執行時，只往回找這麼多天的專輯

const CHANNELS = [
  { name: 'FreeSoul Music', handle: '@Free-SoulMusic', id: 'UCvRcnkwJ47y3yLlxEEqXCZQ' },
  { name: 'AHLENG阿愣', handle: '@dobe2589', id: 'UCWQFREh6VKa6_ooiJvjqJiw' },
  { name: '幽月YUGETSU', handle: '@YUGETSU', id: 'UCroRSZhFGjoyoCNjqK89HDA' },
];
const APPLE_ARTIST_ID = '1765920948';

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url) {
  let last;
  for (let i = 0; i < 4; i++) {
    if (i) await sleep(3000 * i);
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (res.ok) return await res.text();
      last = new Error(`HTTP ${res.status}`);
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

const decode = s => s
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, '&');
const pick = (xml, re) => decode(xml.match(re)?.[1] ?? '');

async function youtube(channel) {
  const xml = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${channel.id}`);
  const entries = xml.split('<entry>').slice(1);
  if (!entries.length) throw new Error('讀不到任何影片');
  return entries.flatMap(e => {
    const id = pick(e, /<yt:videoId>([^<]+)/);
    const title = pick(e, /<title>([^<]*)/);
    const isShort = /rel="alternate" href="[^"]*\/shorts\//.test(e);
    const isDevlog = /製作日誌|試玩版/.test(title);
    if (!id || (isShort && !isDevlog)) return []; // Shorts 宣傳短片不列入，遊戲日誌例外
    return [{
      key: `yt_${id}`,
      type: isDevlog ? 'devlog' : 'video',
      title,
      url: `https://www.youtube.com/watch?v=${id}`,
      image: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
      date: pick(e, /<published>([^<]+)/).slice(0, 10),
      source: `YouTube ${channel.handle}`,
    }];
  });
}

async function appleMusic(since) {
  const json = JSON.parse(await get(`https://itunes.apple.com/lookup?id=${APPLE_ARTIST_ID}&entity=album&limit=200&country=tw&sort=recent`));
  const albums = json.results.filter(r => r.wrapperType === 'collection');
  if (!albums.length) throw new Error('讀不到任何專輯');
  return albums
    .filter(a => a.releaseDate.slice(0, 10) >= since)
    .map(a => ({
      key: `am_${a.collectionId}`,
      type: 'album',
      title: a.collectionName.replace(/ - (Single|EP)$/, ''),
      url: a.collectionViewUrl.split('?')[0],
      image: a.artworkUrl100.replace('100x100bb', '600x600bb'),
      date: a.releaseDate.slice(0, 10),
      trackCount: a.trackCount,
      source: 'Apple Music',
    }));
}

let old = { items: [] };
try {
  old = JSON.parse(await readFile(OUT, 'utf8'));
} catch (e) {
  if (e.code !== 'ENOENT') throw e; // 檔案壞掉時停下來，不要用空清單蓋掉
}

const since = old.albumsSince ?? new Date(Date.now() - FIRST_RUN_ALBUM_DAYS * 864e5).toISOString().slice(0, 10);
const known = new Map(old.items.map(i => [i.key, i]));
const errors = [];
let added = 0;

const jobs = [
  ...CHANNELS.map(c => [`YouTube ${c.handle}`, () => youtube(c)]),
  ['Apple Music', () => appleMusic(since)],
];
for (const [name, run] of jobs) {
  try {
    const found = await run();
    const fresh = found.filter(i => !known.has(i.key));
    for (const i of found) known.set(i.key, i);
    added += fresh.length;
    console.log(`${name}: 讀到 ${found.length} 筆，新增 ${fresh.length} 筆`);
    fresh.forEach(i => console.log(`  + [${i.type}] ${i.date} ${i.title}`));
  } catch (e) {
    errors.push(`${name}: ${e.message}`);
    console.error(`${name} 失敗: ${e.message}`);
  }
}

const items = [...known.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, MAX_ITEMS);
await writeFile(OUT, JSON.stringify({ checkedAt: new Date().toISOString(), albumsSince: since, errors, items }, null, 1) + '\n');
console.log(`完成：新增 ${added} 筆，清單共 ${items.length} 筆`);
