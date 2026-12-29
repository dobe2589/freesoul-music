// 後台「套用電子江湖地圖更新」會寫入資料庫的內容。沒列出的欄位（影片、播放清單等）不會被改動。
export const MAP_UPDATE = {
  config: { mapBackgroundUrl: '/map/universe-map-jianghu.webp' },
  locations: {
    'sealed-realm': {
      nameEn: 'Digital Jianghu',
      characterName: '機械觀音',
      characterTitle: '江湖深處的神像',
      description: '水墨山河與霓虹茶館之間，數據化作一片江湖。機械觀音閉目端坐，鎮守在江湖深處。有人正穿過這裡，只為帶一個人回家。',
      underConstruction: false,
      character: { x: 42, y: 20, width: 11, image: '/map/guardian-guanyin.webp' },
      hitArea: { x: 35.5, y: 8, w: 12, h: 23 },
    },
    'pure-utopia': {
      character: { x: 59.5, y: 25, width: 9, image: '/map/guardian-error-eye.webp' },
      hitArea: { x: 54.5, y: 14, w: 10.5, h: 20 },
    },
  },
} as const;
