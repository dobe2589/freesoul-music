// 偵測已公開的《電子江湖》集數，寫入 public/data/jianghu.json 給專頁使用。
// 用法：node scripts/check-jianghu.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { mergeEpisodes } from './jianghu.mjs';
import { channelFeed } from './youtube.mjs';

const OUT = new URL('../public/data/jianghu.json', import.meta.url);
const CHANNEL_ID = 'UCvRcnkwJ47y3yLlxEEqXCZQ'; // @Free-SoulMusic

let old = { episodes: [] };
try {
  old = JSON.parse(await readFile(OUT, 'utf8'));
} catch (e) {
  if (e.code !== 'ENOENT') throw e; // 檔案壞掉時停下來，不要用空清單蓋掉
}
const episodes = mergeEpisodes(old.episodes, await channelFeed(CHANNEL_ID));
await mkdir(new URL('.', OUT), { recursive: true });
await writeFile(OUT, JSON.stringify({ episodes }, null, 1) + '\n');
console.log(`電子江湖：已公開 ${episodes.length} 集${episodes.map(e => `\n  EP${e.ep} ${e.title}`).join('')}`);
for (const e of episodes) if (!e.story || !e.lyrics) console.warn(`  注意：EP${e.ep} 的說明欄讀不到故事或歌詞`);
