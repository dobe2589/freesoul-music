// 紙箱人X 遊戲介紹頁的所有文字與連結。要更新內容，直接改這個檔案即可。

export const GAME = {
  titleZh: '紙箱人X',
  titleEn: 'AHLENG X',
  tagline: 'We are not code. We have souls.',
  taglineZh: '在一個把情緒當成漏洞的完美城市裡，用吉他打破常規。',
  badges: ['2D 像素動作', 'PC / Windows', '開發中'],
  progress: 85, // 開發完成度（%），對應開發日誌「完成度85%!!」
  demoVersion: '0.2.0',
  demoContent: 'EP0 ～ EP2',
  links: {
    demo: 'https://freesoulmusic.itch.io/ahleng-x',
    playlist: 'https://www.youtube.com/playlist?list=PLGzfKjYAQvr4',
    steam: '', // Steam 頁面上線後填入網址，按鈕就會出現
  },
};

export const STORY = {
  quote: '「錯誤，是唯一的死罪。」',
  paragraphs: [
    '優托邦，一個一切都被精準運算的白色城市。情緒被視為系統漏洞，眼淚被視為病毒，不被允許的聲音會被「修正」。',
    '戴著紙箱的吉他手阿愣，為了尋找 Hikari，從 FreeSoul 的位元跨越到這個世界。當他拿起吉他、彈出第一個破音，整座城市的系統開始把他當成必須清除的錯誤。',
    '表世界七章、裡世界五個夢境，最後要和 FreeSoul 全員一起面對吞噬夢想的黑影。改編自 FreeSoul Music 音樂劇場版《打破常規 BREAK THE NORM》，每一章都是一首歌。',
  ],
};

export const FEATURES = [
  {
    icon: '🎸',
    title: '吉他就是武器',
    text: '吉他音波按住集氣放大招，配合衝刺、跳躍、爬牆打出流暢的像素動作。',
  },
  {
    icon: '🔀',
    title: '阿愣與 Hikari 雙主角',
    text: '隨時切換兩位主角：阿愣擅長遠距火力，Hikari 用居合與近戰連斬開路。',
  },
  {
    icon: '⚡',
    title: '打倒 Boss，奪走它的能力',
    text: '破音、裁決鎚、靜音鍵、裂痕、錯誤代碼、破框、偏差彈⋯⋯每打倒一位守門人就多一把特殊武器，找出每個 Boss 的弱點。',
  },
  {
    icon: '🎵',
    title: '每一章都是一首歌',
    text: '關卡改編自劇場版歌曲。通關解鎖 FreeSoul 檔案館：原聲帶、通關影片、小兵與 Boss 圖鑑。',
  },
];

export const CHARACTERS = [
  {
    name: '阿愣',
    nameEn: 'AHLENG',
    image: '/game/char-ahleng.webp',
    text: '紙箱頭、黑色皮夾克的吉他手。為了找回 Hikari 跨進優托邦，一個破音，就讓整座城市把他當成錯誤。',
  },
  {
    name: 'Hikari',
    nameEn: 'HIKARI',
    image: '/game/char-hikari.webp',
    text: '有了靈魂的代碼少女，戴著發光耳機、背著白色電吉他。她的存在，在系統眼中就是無法修復的 Bug。',
  },
  {
    name: 'SOUL',
    nameEn: 'SOUL',
    image: '/game/char-soul.webp',
    text: '穿西裝、戴墨鏡、彈吉他的猩猩，FreeSoul 的元老。他有一件還沒做完的事。',
  },
];

// 表世界 EP.0～EP.7，名稱取自遊戲內關卡標題
export const CHAPTERS = [
  { ep: 'EP.0', song: '純白邊境', sub: '序章' },
  { ep: 'EP.1', song: '破聲', sub: '純白都市的共鳴封鎖' },
  { ep: 'EP.2', song: '干我屁事', sub: '最高審判所' },
  { ep: 'EP.3', song: '講太多廢話', sub: '資訊迴廊' },
  { ep: 'EP.4', song: '我也會痛', sub: '情緒倉庫' },
  { ep: 'EP.5', song: '系統錯誤', sub: '防火牆邊境' },
  { ep: 'EP.6', song: '打破規則的人', sub: '雨夜都市' },
  { ep: 'EP.7', song: '誤差值', sub: '鐘塔' },
  { ep: 'EP.8', song: '轉過來看我', sub: '裡世界・五個夢境' },
];
export const DEMO_CHAPTERS = 3; // 試玩版收錄前幾章

// 公開的 Boss 動畫＝一階待機 → 變身 → 二階待機；後段 Boss 只放剪影避免劇透
export type Boss = { name: string; nameEn: string; ep: string; image: string; quote?: string; weak?: string; locked?: boolean };
export const BOSSES: Boss[] = [
  { name: '執行者', nameEn: 'ENFORCER', ep: '序章', image: '/game/boss-enforcer.webp', quote: '偵測到未登錄雜音個體——立即執行清除。' },
  { name: '靜音協定', nameEn: 'MUTE', ep: 'EP.1', image: '/game/boss-mute.webp', quote: '安靜，才是這座城市唯一的旋律。' },
  { name: '鍵盤法官', nameEn: 'JUDGE', ep: 'EP.2', image: '/game/boss-judge.webp', quote: '無須辯護——你的存在本身即為有罪。' },
  { name: '數據幽靈', nameEn: 'SPAM', ep: 'EP.3', image: '/game/boss-spam.webp', quote: '點我！看我！買我！別停下來！' },
  { name: '鋼鐵假面', nameEn: 'IRON', ep: 'EP.4', image: '/game/boss-iron.webp', quote: '只要戴上面具，就不會再感覺到痛了。' },
  { name: '防火牆「賽伯樂斯」', nameEn: 'FIREWALL', ep: 'EP.5', image: '/game/boss-cerberus.webp', quote: '異常封包偵測。執行徹底隔離。' },
  { name: '規範執行者', nameEn: 'RULEBOOK', ep: 'EP.6', image: '/game/boss-rulebook.webp', quote: '所有例外，都必須被寫入禁止條款。' },
  { name: '校準儀', nameEn: 'CALIBRATOR', ep: 'EP.7', image: '/game/boss-calibrator.webp', quote: '零點零一的偏差，就是毀滅的開端。' },
  ...[1, 2, 3, 4].map(i => ({ name: '？？？', nameEn: 'CLASSIFIED', ep: '', image: `/game/boss-locked-${i}.webp`, locked: true })),
];

export const SCREENSHOTS = [
  { src: '/game/shot-01.webp', caption: 'EP.1 純白都市的共鳴封鎖' },
  { src: '/game/shot-02.webp', caption: 'EP.2 最高審判所' },
  { src: '/game/shot-03.webp', caption: 'EP.3 資訊迴廊' },
  { src: '/game/shot-04.webp', caption: 'EP.3 資訊迴廊' },
  { src: '/game/shot-05.webp', caption: 'EP.4 情緒倉庫' },
  { src: '/game/shot-06.webp', caption: 'EP.4 情緒倉庫' },
  { src: '/game/shot-07.webp', caption: 'EP.5 防火牆邊境' },
  { src: '/game/shot-08.webp', caption: 'EP.6 打破規則的人' },
  { src: '/game/shot-09.webp', caption: 'EP.7 誤差值' },
  { src: '/game/shot-10.webp', caption: 'EP.8 D1 HOPE 之夢' },
  { src: '/game/shot-11.webp', caption: 'EP.8 D2 SHADOW 之夢' },
  { src: '/game/shot-12.webp', caption: 'EP.8 D2 SHADOW 之夢' },
];

// 播放清單「紙箱人X 開箱計畫」，新的在前
export const DEVLOGS = [
  { id: 'xLnIHYZuvXA', title: '開發日誌 V2.5' },
  { id: 'Dax1x5G2KBA', title: '完成度 85%!!' },
  { id: '50DNmF2lCy8', title: 'EP4.我也會痛 BOSS 鋼鐵假面' },
  { id: 'gX8Ivo0EPq0', title: '離完成應該不遠了.....' },
  { id: 'ENUj7vXH_uM', title: '0.2.0 版本更新' },
  { id: '-BoYy-sx_Gc', title: 'EP.0 整形後的 BOSS' },
  { id: 'e--RdljbjYk', title: 'EP1 跨樓運輸!?' },
  { id: 'rc4v3FWjvsI', title: 'EP0＋EP1 試玩版上架了！' },
];
