import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { Feature, FeatureCollection, Geometry, MultiPolygon, Polygon, Position } from "geojson";

/**
 * Stable ISO 3166-1 alpha-2 -> ISO 3166-1 numeric mapping matching Natural Earth `world-atlas` IDs.
 */
export const ISO_ALPHA2_TO_NUMERIC: Record<string, string> = {
  JP: "392",
  IT: "380",
  FR: "250",
  BR: "076",
  EG: "818",
  AU: "036",
  CA: "124",
  IN: "356",
  NP: "524",
  CL: "152",
  NO: "578",
  MX: "484",
  ZA: "710",
  GR: "300",
  KR: "410",
  GB: "826",
  US: "840",
  DE: "276",
  ES: "724",
  PT: "620",
  AR: "032",
  PE: "604",
  CO: "170",
  SE: "752",
  FI: "246",
  PL: "616",
  TR: "792",
  SA: "682",
  CN: "156",
  TH: "764",
  VN: "704",
  ID: "360",
  NZ: "554",
  KE: "404",
  NG: "566",
  MA: "504",
};

export type LatLngBoundsTuple = [[number, number], [number, number]];

export const NATURAL_EARTH_ATTRIBUTION = "Boundaries: Natural Earth (world-atlas, CC0)";

let cachedCountriesCollection: FeatureCollection<Geometry> | null = null;

/**
 * Loads and converts the Natural Earth 1:50m TopoJSON dataset into GeoJSON once on the client.
 */
export async function loadWorldCountriesGeoJson(): Promise<FeatureCollection<Geometry>> {
  if (cachedCountriesCollection) {
    return cachedCountriesCollection;
  }

  const mod = await import("world-atlas/countries-50m.json");
  const topology = (mod.default ?? mod) as unknown as Topology<{
    countries: GeometryCollection;
  }>;
  const converted = feature(topology, topology.objects.countries) as unknown as FeatureCollection<Geometry>;
  cachedCountriesCollection = converted;
  return converted;
}

export function isValidPolygonGeometry(geometry: Geometry | null | undefined): geometry is Polygon | MultiPolygon {
  if (!geometry) return false;
  if (geometry.type === "Polygon") {
    return Array.isArray(geometry.coordinates) && geometry.coordinates.length > 0 && geometry.coordinates[0].length >= 3;
  }
  if (geometry.type === "MultiPolygon") {
    return (
      Array.isArray(geometry.coordinates) &&
      geometry.coordinates.some((poly) => Array.isArray(poly) && poly.length > 0 && poly[0].length >= 3)
    );
  }
  return false;
}

export function findCountryFeatureByIso(
  features: Array<Feature<Geometry>>,
  isoAlpha2: string
): Feature<Polygon | MultiPolygon> | null {
  const numericId = ISO_ALPHA2_TO_NUMERIC[isoAlpha2.toUpperCase()];
  if (!numericId) return null;

  const match = features.find((f) => String(f.id ?? "") === numericId);
  if (!match || !isValidPolygonGeometry(match.geometry)) {
    return null;
  }

  return match as Feature<Polygon | MultiPolygon>;
}

function getRingBounds(ring: Position[]): {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
  areaApprox: number;
} {
  let minLat = 90;
  let maxLat = -90;
  let minLon = 180;
  let maxLon = -180;

  for (const pt of ring) {
    const [lon, lat] = pt;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
  }

  const areaApprox = Math.max(0, maxLat - minLat) * Math.max(0, maxLon - minLon);
  return { minLat, maxLat, minLon, maxLon, areaApprox };
}

/**
 * Computes regional Leaflet bounds centered on the country's primary mainland polygon
 * so overseas islands/territories do not zoom the camera out to the whole planet,
 * while padding generously enough to reveal neighboring countries & coastlines as clues.
 */
export function computePrimaryCountryBounds(
  geometry: Polygon | MultiPolygon,
  padRatio = 0.42
): LatLngBoundsTuple | null {
  const outerRings: Position[][] =
    geometry.type === "Polygon"
      ? [geometry.coordinates[0]]
      : geometry.coordinates.map((poly) => poly[0]).filter((r) => Array.isArray(r) && r.length >= 3);

  if (outerRings.length === 0) return null;

  let best = getRingBounds(outerRings[0]);
  for (let i = 1; i < outerRings.length; i++) {
    const candidate = getRingBounds(outerRings[i]);
    if (candidate.areaApprox > best.areaApprox) {
      best = candidate;
    }
  }

  // Merge nearby polygons (e.g. UK Great Britain + Northern Ireland, Japan islands, Italy Sicily/Sardinia)
  let minLat = best.minLat;
  let maxLat = best.maxLat;
  let minLon = best.minLon;
  let maxLon = best.maxLon;

  const spanLat = Math.max(3, maxLat - minLat);
  const spanLon = Math.max(3, maxLon - minLon);

  for (const ring of outerRings) {
    const b = getRingBounds(ring);
    const centerLat = (b.minLat + b.maxLat) / 2;
    const centerLon = (b.minLon + b.maxLon) / 2;
    const nearLat = centerLat >= best.minLat - spanLat * 0.65 && centerLat <= best.maxLat + spanLat * 0.65;
    const nearLon = centerLon >= best.minLon - spanLon * 0.65 && centerLon <= best.maxLon + spanLon * 0.65;
    if (nearLat && nearLon) {
      minLat = Math.min(minLat, b.minLat);
      maxLat = Math.max(maxLat, b.maxLat);
      minLon = Math.min(minLon, b.minLon);
      maxLon = Math.max(maxLon, b.maxLon);
    }
  }

  const finalLatSpan = Math.max(4.5, maxLat - minLat);
  const finalLonSpan = Math.max(5.5, maxLon - minLon);
  const latPad = finalLatSpan * padRatio;
  const lonPad = finalLonSpan * padRatio;

  const south = Math.max(-82, minLat - latPad);
  const north = Math.min(84, maxLat + latPad);
  const west = Math.max(-179, minLon - lonPad);
  const east = Math.min(179, maxLon + lonPad);

  return [
    [south, west],
    [north, east],
  ];
}
