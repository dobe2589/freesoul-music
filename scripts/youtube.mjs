// 讀取 YouTube 頻道公開 RSS 的共用工具。
const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function get(url) {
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

export function parseFeed(xml) {
  const entries = xml.split('<entry>').slice(1).map(e => ({
    id: pick(e, /<yt:videoId>([^<]+)/),
    title: pick(e, /<title>([^<]*)/),
    description: pick(e, /<media:description>([^<]*)/),
    published: pick(e, /<published>([^<]+)/),
    isShort: /rel="alternate" href="[^"]*\/shorts\//.test(e),
  })).filter(v => v.id);
  if (!entries.length) throw new Error('讀不到任何影片');
  return entries;
}

export const channelFeed = async id => parseFeed(await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`));
