// 電子江湖專頁的固定內容。集數的 MV、故事與歌詞不寫在這裡：
// 發行後由 scripts/check-jianghu.mjs 從 YouTube 自動帶入，避免提前爆雷。

export const TRAILER_ID = 'GkApW-VwhTs';
export const YOUTUBE_CHANNEL = 'https://www.youtube.com/@Free-SoulMusic';

export interface Episode {
  ep: number;
  videoId: string;
  title: string;
  tagline: string;
  date: string;
  intro: string;
  story: string;
  lyrics: string;
}

/** 發行時程（台灣時間 18:00）。歌名已在正式預告公開。改期時只要改這裡的日期。 */
export const SCHEDULE: { title: string; date: string }[] = [
  { title: '#FFFFFF 純白', date: '2026-12-31' },
  { title: '水墨故障', date: '2027-01-04' },
  { title: '二進位戲曲', date: '2027-01-07' },
  { title: '霓虹茶館', date: '2027-01-11' },
  { title: '十面埋伏', date: '2027-01-14' },
  { title: '光纖竹林', date: '2027-01-18' },
  { title: '機械觀音', date: '2027-01-21' },
  { title: '打鐵', date: '2027-01-25' },
  { title: '弒神', date: '2027-01-28' },
  { title: '意外', date: '2027-02-01' },
  { title: '鳳凰計畫', date: '2027-02-04' },
  { title: '雲端落日', date: '2027-02-08' },
  { title: '鏡中甦醒', date: '2027-02-11' },
];

/** 2027-01-04 → 1/4（一） */
export function formatDate(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  return `${m}/${d}（${'日一二三四五六'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}）`;
}

export const INTRO = [
  '如果世界只是一場幻畫，那些相處過的瞬間，為什麼如此真實？',
  '從純白空間、水墨山河，到光纖交織的江湖。阿愣與 Hikari 曾並肩走過的風景，如今成了他不肯放手的理由。',
  '為了喚醒沉睡的 Hikari，阿愣踏上一場跨越虛實的尋找。當記憶可能被改寫、存在可能被抹去，他能否穿過這片江湖，帶她回家？',
];

export const PREQUELS = [
  { title: '鏡中世界', text: '阿愣與 Hikari 的故事，從鏡子的另一面開始。', link: '#albums', label: '聽專輯' },
  { title: 'HOPE《靈魂重啟》', text: '這次，我們不再等待被喚醒。', link: '#albums', label: '聽專輯' },
  { title: '打破規則 台語版', text: '〈阮猶原佇遮〉：帶著傷，一步一步繼續行。', link: 'https://www.youtube.com/watch?v=kxFQqwKcXBw', label: '看 MV' },
];

export const CHARACTERS = [
  { name: '阿愣', en: 'AH-LENG', image: '/jianghu/ahleng.webp', text: '戴著紙箱、背著破壞劍的旅人。穿過整片江湖，只為了帶一個人回家。' },
  { name: 'Hikari', en: 'HIKARI', image: '/jianghu/hikari.webp', text: '抱著琵琶的代碼少女。沉睡之前，她曾與阿愣一起走過這片風景。' },
  { name: '機械觀音', en: 'GUARDIAN', image: '/map/guardian-guanyin.webp', text: '鎮守江湖深處的神像。閉著眼，卻好像一直在聽。', cutout: true },
];
