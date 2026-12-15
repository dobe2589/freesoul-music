import { arrayUnion, doc, getDoc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { Album, LocationData, Singer } from '../constants';

export interface PendingItem {
  key: string;
  type: 'album' | 'video' | 'devlog';
  title: string;
  url: string;
  image: string;
  date: string;
  source: string;
  trackCount?: number;
}
export interface PendingFile { checkedAt: string; errors: string[]; items: PendingItem[] }
export type ReviewStatus = 'published' | 'skipped' | 'pending';
export interface VideoPlacement { locationId: string; eventId: string; title: string; url: string }
export interface Devlog { id: string; title: string }

// The weekly job commits here; reading the raw file avoids waiting for a site deploy.
const RAW_URL = 'https://raw.githubusercontent.com/dobe2589/freesoul-music/main/public/pending-releases.json';

const reviewsRef = () => doc(db, 'config', 'releaseReviews');
const devlogsRef = () => doc(db, 'config', 'gameDevlogs');

export async function fetchPending(): Promise<PendingFile> {
  for (const url of [RAW_URL, '/pending-releases.json']) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) return await res.json();
    } catch { /* try the next copy */ }
  }
  throw new Error('讀不到待審清單');
}

export async function fetchReviews(): Promise<Record<string, ReviewStatus>> {
  const snap = await getDoc(reviewsRef());
  return snap.exists() ? snap.data().items ?? {} : {};
}

export async function fetchGameDevlogs(): Promise<Devlog[]> {
  const snap = await getDoc(devlogsRef());
  return snap.exists() ? snap.data().items ?? [] : [];
}

// Writes used by the review tab. Kept together so they can be replaced in tests.
export const releaseActions = {
  setReview: (key: string, status: ReviewStatus) => setDoc(reviewsRef(), { items: { [key]: status } }, { merge: true }),
  publishAlbum: (album: Album) => setDoc(doc(db, 'albums', album.id), album),
  // arrayUnion only touches the one field, so nothing else in the document is overwritten.
  // The batch makes both places succeed or fail together.
  publishVideo: ({ locationId, eventId, title, url }: VideoPlacement) => {
    const batch = writeBatch(db);
    if (locationId) batch.update(doc(db, 'locations', locationId), { videos: arrayUnion({ title, url }) });
    if (eventId) batch.update(doc(db, 'timeline', eventId), { media: arrayUnion({ type: 'video', title, url }) });
    return batch.commit();
  },
  publishDevlog: (log: Devlog) => setDoc(devlogsRef(), { items: arrayUnion(log) }, { merge: true }),
};

export const youtubeId = (url: string) => url.match(/(?:v=|youtu\.be\/|\/embed\/|\/shorts\/)([\w-]{11})/)?.[1] ?? null;
export const normalizeTitle = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export const cleanDevlogTitle = (s: string) => s.replace(/#\S+/g, '').replace(/《紙箱人X(製作日誌)?》/, '').trim();

// Guess the singer from whichever name appears first in the title.
export function guessSinger(item: PendingItem, singers: Singer[]): string {
  if (item.source.includes('YUGETSU')) {
    const yugetsu = singers.find(s => s.name === '幽月');
    if (yugetsu) return yugetsu.id;
  }
  const text = item.title.replace(/free\s*soul(\s*music)?/gi, ' ').toLowerCase();
  let best = '';
  let bestAt = Infinity;
  for (const s of singers) {
    for (const name of [s.name, s.nameEn]) {
      const n = name?.trim().toLowerCase();
      if (!n || n.length < 2) continue; // 「光」「朧」這種單字太容易誤判
      const at = text.indexOf(n);
      if (at >= 0 && at < bestAt) { best = s.id; bestAt = at; }
    }
  }
  return best;
}

export function guessLocation(item: PendingItem, singers: Singer[], locations: LocationData[]): string {
  const singer = singers.find(s => s.id === guessSinger(item, singers));
  if (!singer) return '';
  const names = [singer.name, singer.nameEn].filter(Boolean).map(n => n!.toLowerCase());
  return locations.find(l => !l.isArchive && names.some(n => l.characterName?.toLowerCase().includes(n)))?.id ?? '';
}
