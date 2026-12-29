// 從《電子江湖》影片的標題與說明欄整理出集數、故事與歌詞。
const EPISODE = /電子江湖\s*EP\s*(\d+)/i;
export const isJianghuVideo = title => EPISODE.test(title);

export function parseEpisode({ id, title, description, published }) {
  const parts = description.replace(/\r/g, '').split(/^━{5,}\s*$/m).map(s => s.trim());
  const section = name => parts.find(s => s.startsWith(name))?.split('\n').slice(1).join('\n').trim() ?? '';
  const [name, tagline = ''] = title.split('｜');
  return {
    ep: Number(title.match(EPISODE)[1]),
    videoId: id,
    title: name.replace(/[《》]/g, '').trim(),
    tagline: EPISODE.test(tagline) ? '' : tagline.trim(),
    date: published.slice(0, 10),
    intro: parts[0].split('\n').filter(l => !/^《電子江湖》/.test(l)).join('\n').trim(),
    story: section('故事簡介'),
    lyrics: section('完整歌詞'),
  };
}

/** 新讀到的集數蓋過舊資料；RSS 只有最近 15 支影片，較早的集數沿用舊資料。 */
export function mergeEpisodes(old, videos) {
  const byEp = new Map(old.map(e => [e.ep, e]));
  // 同一集若有兩支影片，以較早上架的正片為準。
  const found = videos.filter(v => !v.isShort && isJianghuVideo(v.title))
    .sort((a, b) => b.published.localeCompare(a.published)).map(parseEpisode);
  for (const e of found) byEp.set(e.ep, e);
  return [...byEp.values()].sort((a, b) => a.ep - b.ep);
}
