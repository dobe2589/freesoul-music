/**
 * 轉換 Google Drive 等連結為直接圖片網址
 */
export function getDirectImageUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('/') || url.startsWith('data:') || url.startsWith('blob:')) return url; // 本地路徑或 Base64 / Blob
  
  // Google Drive 轉換
  const gdRegex = /\/file\/d\/([a-zA-Z0-9_-]+)\//;
  const gdMatch = url.match(gdRegex);
  if (gdMatch && gdMatch[1]) {
    return `https://drive.google.com/uc?export=view&id=${gdMatch[1]}`;
  }
  
  const gdSimpleRegex = /id=([a-zA-Z0-9_-]+)/;
  const gdSimpleMatch = url.match(gdSimpleRegex);
  if (url.includes('drive.google.com') && gdSimpleMatch && gdSimpleMatch[1]) {
    return `https://drive.google.com/uc?export=view&id=${gdSimpleMatch[1]}`;
  }

  return url;
}
