import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import { LOCATIONS, LocationData } from '../constants';

export interface SiteConfig {
  coverBackgroundUrl?: string;
  coverLogoUrl?: string;
  mapBackgroundUrl?: string;
  archiveCoverImage?: string;
  socialLinks?: { name: string; url: string }[];
}

// Built-in locations are used only for their display order; their content
// always comes from Firestore, so visitors never see stale placeholder data.
const DEFAULT_ORDER = new Map(LOCATIONS.map((loc, i) => [loc.id, i]));

function sortLocations(list: LocationData[]): LocationData[] {
  return [...list].sort((a, b) => {
    const ia = DEFAULT_ORDER.get(a.id) ?? Number.MAX_SAFE_INTEGER;
    const ib = DEFAULT_ORDER.get(b.id) ?? Number.MAX_SAFE_INTEGER;
    if (ia !== ib) return ia - ib;
    return a.id.localeCompare(b.id);
  });
}

/**
 * One shared, real-time subscription to the site's locations and general
 * settings. `loaded` turns true once both have arrived from Firestore.
 */
export function useSiteData() {
  const [locations, setLocations] = useState<LocationData[]>([]);
  const [config, setConfig] = useState<SiteConfig>({});
  const [locationsLoaded, setLocationsLoaded] = useState(false);
  const [configLoaded, setConfigLoaded] = useState(false);

  useEffect(() => {
    const unsubLocs = onSnapshot(
      collection(db, 'locations'),
      (snap) => {
        setLocations(sortLocations(snap.docs.map((d) => d.data() as LocationData)));
        setLocationsLoaded(true);
      },
      (err) => {
        console.error('Failed to load locations', err);
        setLocationsLoaded(true);
      }
    );

    const unsubConfig = onSnapshot(
      doc(db, 'config', 'general'),
      (snap) => {
        setConfig(snap.exists() ? (snap.data() as SiteConfig) : {});
        setConfigLoaded(true);
      },
      (err) => {
        console.error('Failed to load settings', err);
        setConfigLoaded(true);
      }
    );

    return () => {
      unsubLocs();
      unsubConfig();
    };
  }, []);

  return { locations, config, loaded: locationsLoaded && configLoaded };
}
