/**
 * Country outlines for the "Top Buying Regions" map: Natural Earth 1:110m via world-atlas (public domain),
 * projected with d3-geo (Natural Earth projection). Loaded on demand so other pages never download it.
 */
export const MAP_W = 960;
export const MAP_H = 470;

export interface MapCountry { id: string; name: string; d: string; point: [number, number] }

let cache: Promise<MapCountry[]> | null = null;

export function loadWorldMap(): Promise<MapCountry[]> {
  cache ??= (async () => {
    const [{ geoNaturalEarth1, geoPath, geoCentroid }, { feature }, atlas] = await Promise.all([
      import("d3-geo"),
      import("topojson-client"),
      import("world-atlas/countries-110m.json"),
    ]);
    const world = atlas.default as unknown as Parameters<typeof feature>[0];
    const objects = (world as unknown as { objects: { countries: Parameters<typeof feature>[1] } }).objects;
    const collection = feature(world, objects.countries) as unknown as GeoJSON.FeatureCollection;
    const countries = collection.features.filter((f) => f.id !== "010"); // no Antarctica
    const projection = geoNaturalEarth1().fitExtent([[6, 6], [MAP_W - 6, MAP_H - 6]], { type: "FeatureCollection", features: countries });
    const path = geoPath(projection);
    return countries.map((f) => ({
      id: String(f.id),
      name: String((f.properties as { name?: string } | null)?.name ?? ""),
      d: path(f) ?? "",
      point: (projection(geoCentroid(f)) ?? [0, 0]) as [number, number],
    }));
  })();
  return cache;
}
