import { useEffect, useState } from 'react';
import type { Album, LocationData, MainLine, Singer, TimelineEvent } from '../constants';

export interface SiteConfig {
  coverBackgroundUrl?: string;
  coverLogoUrl?: string;
  mapBackgroundUrl?: string;
  archiveCoverImage?: string;
  socialLinks?: { name: string; url: string }[];
}
export interface Devlog { id: string; title: string }
export interface SiteData {
  config: SiteConfig;
  locations: LocationData[];
  timeline: TimelineEvent[];
  mainLines: MainLine[];
  singers: Singer[];
  albums: Album[];
  gameDevlogs: Devlog[];
}

// Visitors read the static export made by scripts/export-site-data.mjs, not
// Firestore: its free tier only covers a few dozen page views a day.
async function load(): Promise<SiteData> {
  try {
    const res = await fetch('/data/site.json');
    if (res.ok) return await res.json();
  } catch { /* fall through to the database */ }
  const { loadFromFirestore } = await import('./siteDataFallback');
  return loadFromFirestore();
}

let cached: Promise<SiteData> | undefined;

/** The site's content, loaded once and shared by every page. */
export function useSiteContent() {
  const [data, setData] = useState<SiteData | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    cached ??= load();
    cached.then(
      d => alive && setData(d),
      err => {
        console.error('Failed to load site data', err);
        cached = undefined; // let the next page try again
        if (alive) setFailed(true);
      }
    );
    return () => { alive = false; };
  }, []);
  return { data, failed };
}
