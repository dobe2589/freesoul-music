import { useMemo } from 'react';
import { LOCATIONS, LocationData } from '../constants';
import { SiteConfig, useSiteContent } from './siteData';

export type { SiteConfig };

// Built-in locations are used only for their display order; their content
// always comes from the site data, so visitors never see stale placeholder data.
const DEFAULT_ORDER = new Map(LOCATIONS.map((loc, i) => [loc.id, i]));

function sortLocations(list: LocationData[]): LocationData[] {
  return [...list].sort((a, b) => {
    const ia = DEFAULT_ORDER.get(a.id) ?? Number.MAX_SAFE_INTEGER;
    const ib = DEFAULT_ORDER.get(b.id) ?? Number.MAX_SAFE_INTEGER;
    if (ia !== ib) return ia - ib;
    return a.id.localeCompare(b.id);
  });
}

const EMPTY: SiteConfig = {};

/** The site's locations and general settings. */
export function useSiteData() {
  const { data, failed } = useSiteContent();
  const locations = useMemo(() => sortLocations(data?.locations ?? []), [data]);
  return { locations, config: data?.config ?? EMPTY, loaded: !!data || failed };
}
