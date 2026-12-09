import { GeoPlace, isLand } from '../geo/atlas';

/** THE ROUTE: where the traveller is along the route (straight legs between the places, in screen and in degrees), the distance covered so far, and whether that leg is at sea. */
const haversine = (a: GeoPlace, b: GeoPlace) => {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};
export const routeAt = (geo: GeoPlace[], pts: { x: number; y: number }[], u: number) => {
  const legs = geo.slice(1).map((g, i) => haversine(geo[i], g));
  const total = legs.reduce((a, b) => a + b, 0) || 1;
  let want = Math.max(0, Math.min(1, u)) * total, i = 0;
  while (i < legs.length - 1 && want > legs[i]) { want -= legs[i]; i++; }
  const f = legs[i] ? Math.min(1, want / legs[i]) : 0;
  const a = pts[i], b = pts[i + 1] ?? pts[i];
  const ga = geo[i], gb = geo[i + 1] ?? geo[i];
  const lon = ga.lon + (gb.lon - ga.lon) * f, lat = ga.lat + (gb.lat - ga.lat) * f;
  const mid = { lon: (ga.lon + gb.lon) / 2, lat: (ga.lat + gb.lat) / 2 };
  return {
    x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, angle: Math.atan2(b.y - a.y, b.x - a.x),
    km: legs.slice(0, i).reduce((s, d) => s + d, 0) + legs[i] * f, totalKm: total, leg: i + 1, legs: legs.length,
    sea: !isLand(lon, lat) && !isLand(mid.lon, mid.lat),
  };
};
