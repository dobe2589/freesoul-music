import { collection, getDocsFromServer } from 'firebase/firestore';
import { db } from './firebase';
import type { SiteData } from './siteData';

// Only used while the static export is missing.
export async function loadFromFirestore(): Promise<SiteData> {
  const read = async (name: string) =>
    (await getDocsFromServer(collection(db, name))).docs.map(d => ({ ...d.data(), id: d.id }) as any);
  const byOrder = (list: any[]) => list.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));
  const [config, locations, timeline, mainLines, singers, albums] = await Promise.all(
    ['config', 'locations', 'timeline', 'main_lines', 'singers', 'albums'].map(read)
  );
  return {
    config: config.find(d => d.id === 'general') ?? {},
    locations,
    timeline: byOrder(timeline),
    mainLines: byOrder(mainLines),
    singers: byOrder(singers),
    albums: byOrder(albums),
    gameDevlogs: config.find(d => d.id === 'gameDevlogs')?.items ?? [],
  };
}
