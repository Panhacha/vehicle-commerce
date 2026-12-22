/**
 * Free NHTSA vPIC Vehicle API client (no API key required).
 * Docs: https://vpic.nhtsa.dot.gov/api/
 */

export const POPULAR_MAKES = [
  "Toyota",
  "Lexus",
  "Honda",
  "Ford",
  "Chevrolet",
  "Mercedes-Benz",
  "BMW",
  "Audi",
  "Hyundai",
  "Kia",
  "Nissan",
  "Mazda",
  "Mitsubishi",
  "Subaru",
  "Jeep",
  "Land Rover",
  "Porsche",
  "Tesla",
  "Volkswagen",
  "Suzuki",
  "Isuzu",
  "Volvo",
];

export interface NhtsaModel {
  id: number;
  name: string;
}

export async function fetchModelsForMakeYear(
  make: string,
  year: number
): Promise<NhtsaModel[]> {
  const cleanMake = make.trim();
  if (!cleanMake) return [];
  const safeYear = Math.min(2027, Math.max(1995, Number(year) || 2026));

  const url = `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(
    cleanMake
  )}/modelyear/${safeYear}?format=json`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`NHTSA API failed (${res.status})`);
  }

  const json = await res.json();
  const rows: Array<{ Model_ID: number; Model_Name: string }> = Array.isArray(json?.Results)
    ? json.Results
    : [];

  const seen = new Set<string>();
  const models: NhtsaModel[] = [];
  for (const r of rows) {
    const name = String(r.Model_Name || "").trim();
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    models.push({ id: r.Model_ID, name });
  }

  return models.sort((a, b) => a.name.localeCompare(b.name));
}

export function buildVehicleSku(make: string, model: string, year: number): string {
  const slug = (s: string) =>
    s
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  return `${slug(make)}-${slug(model)}-${year}`.slice(0, 40);
}

const wikiThumbCache = new Map<string, string | null>();

/**
 * Fetches a free real-world vehicle thumbnail photo from Wikipedia's public REST API.
 * Results are cached in memory for the session.
 */
export async function fetchVehicleThumbnail(
  make: string,
  model: string
): Promise<string | null> {
  const key = `${make.trim().toLowerCase()}__${model.trim().toLowerCase()}`;
  if (wikiThumbCache.has(key)) {
    return wikiThumbCache.get(key) ?? null;
  }

  const queries = [
    `${make} ${model}`,
    `${make} ${model.split(" ")[0]}`,
  ];

  for (const q of queries) {
    try {
      const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        q.replace(/\s+/g, "_")
      )}`;
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) continue;
      const json = await res.json();
      const thumb: string | undefined = json?.thumbnail?.source;
      if (thumb) {
        wikiThumbCache.set(key, thumb);
        return thumb;
      }
    } catch {
      // Try next query silently
    }
  }

  wikiThumbCache.set(key, null);
  return null;
}

