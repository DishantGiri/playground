export interface LocationTarget {
  id: string;
  name: string;
  country: string;
  continent: string;
  lat: number;
  lon: number;
  clues: [string, string, string];
}

export const LOCATION_TARGETS: LocationTarget[] = [
  {
    id: "kathmandu",
    name: "Kathmandu",
    country: "Nepal",
    continent: "Asia",
    lat: 27.7172,
    lon: 85.324,
    clues: [
      "High-altitude Himalayan valley capital at ~1,400 m.",
      "Home to Swayambhunath and Boudhanath stupas.",
      "Gateway city for Mount Everest treks.",
    ],
  },
  {
    id: "pokhara",
    name: "Pokhara",
    country: "Nepal",
    continent: "Asia",
    lat: 28.2096,
    lon: 83.9856,
    clues: [
      "Lakeside adventure hub reflecting the Annapurna peaks.",
      "Phewa Lake sits beside terraced green hills.",
      "Gateway to Machapuchare (Fishtail Mountain).",
    ],
  },
  {
    id: "paris",
    name: "Paris",
    country: "France",
    continent: "Europe",
    lat: 48.8566,
    lon: 2.3522,
    clues: [
      "Capital bisected by the Seine River.",
      "Known for an iron lattice tower built in 1889.",
      "Nicknamed the City of Light.",
    ],
  },
  {
    id: "tokyo",
    name: "Tokyo",
    country: "Japan",
    continent: "Asia",
    lat: 35.6762,
    lon: 139.6503,
    clues: [
      "Worlds most populous metropolitan bay area.",
      "Shinkansen bullet trains radiate from this island capital.",
      "Famous for Shibuya Crossing and neon arcades.",
    ],
  },
  {
    id: "cairo",
    name: "Giza / Cairo",
    country: "Egypt",
    continent: "Africa",
    lat: 30.0444,
    lon: 31.2357,
    clues: [
      "Ancient metropolis along the Nile Delta.",
      "Limestone Great Pyramids rise along its western edge.",
      "Home to the Great Sphinx.",
    ],
  },
  {
    id: "nyc",
    name: "New York City",
    country: "United States",
    continent: "North America",
    lat: 40.7128,
    lon: -74.006,
    clues: [
      "Atlantic harbor metropolis across five boroughs.",
      "Central Park spans an island grid of avenues.",
      "Statue of Liberty greets arriving ships.",
    ],
  },
  {
    id: "rio",
    name: "Rio de Janeiro",
    country: "Brazil",
    continent: "South America",
    lat: -22.9068,
    lon: -43.1729,
    clues: [
      "Granite peaks tower above Atlantic beaches like Copacabana.",
      "Christ the Redeemer overlooks Guanabara Bay.",
      "World-famous annual Carnival city.",
    ],
  },
  {
    id: "sydney",
    name: "Sydney",
    country: "Australia",
    continent: "Oceania",
    lat: -33.8688,
    lon: 151.2093,
    clues: [
      "Natural harbor spanned by an iconic steel arch bridge.",
      "Sail-shaped performing arts house stands on Bennelong Point.",
      "Largest city in New South Wales.",
    ],
  },
  {
    id: "reykjavik",
    name: "Reykjavik",
    country: "Iceland",
    continent: "Europe",
    lat: 64.1466,
    lon: -21.9426,
    clues: [
      "World's northernmost sovereign capital.",
      "Geothermal hot springs warm its volcanic coast.",
      "Prime base for spotting Aurora Borealis.",
    ],
  },
  {
    id: "cusco",
    name: "Machu Picchu / Cusco",
    country: "Peru",
    continent: "South America",
    lat: -13.1631,
    lon: -72.545,
    clues: [
      "15th-century Inca citadel perched on an Andean ridge.",
      "Surrounded by the Urubamba River gorge.",
      "Dry-stone masonry without mortar.",
    ],
  },
  {
    id: "nairobi",
    name: "Nairobi",
    country: "Kenya",
    continent: "Africa",
    lat: -1.2921,
    lon: 36.8219,
    clues: [
      "East African highlands capital just south of the Equator.",
      "Borders a national wildlife park within city limits.",
      "Known as the Green City in the Sun.",
    ],
  },
  {
    id: "london",
    name: "London",
    country: "United Kingdom",
    continent: "Europe",
    lat: 51.5072,
    lon: -0.1276,
    clues: [
      "Straddles the tidal River Thames.",
      "Home to the Prime Meridian line at Greenwich.",
      "Famous clock tower houses Big Ben.",
    ],
  },
  {
    id: "singapore",
    name: "Singapore",
    country: "Singapore",
    continent: "Asia",
    lat: 1.3521,
    lon: 103.8198,
    clues: [
      "Equatorial island city-state at the tip of the Malay Peninsula.",
      "Iconic sky-park towers overlook Marina Bay.",
      "Biophilic Supertrees light up coastal gardens.",
    ],
  },
  {
    id: "capetown",
    name: "Cape Town",
    country: "South Africa",
    continent: "Africa",
    lat: -33.9249,
    lon: 18.4241,
    clues: [
      "Port city framed by flat-topped Table Mountain.",
      "Sits near the meeting of Atlantic and Indian oceans.",
      "Home to boulder-lined penguin beaches.",
    ],
  },
];

export function latLonToSvg(lat: number, lon: number, width = 800, height = 400): { x: number; y: number } {
  const x = ((lon + 180) / 360) * width;
  const y = ((90 - lat) / 180) * height;
  return { x, y };
}

export function svgToLatLon(x: number, y: number, width = 800, height = 400): { lat: number; lon: number } {
  const lon = (x / width) * 360 - 180;
  const lat = 90 - (y / height) * 180;
  return {
    lat: Math.max(-85, Math.min(85, lat)),
    lon: Math.max(-180, Math.min(180, lon)),
  };
}

/** Great-circle Haversine distance in kilometers. */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function scoreLocationDistance(km: number): number {
  return Math.max(0, Math.round(5000 * Math.exp(-km / 2000)));
}
