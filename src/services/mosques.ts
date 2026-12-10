// Mosque data. The community database (via the /server API) is the primary
// store; OpenStreetMap (Overpass) fills gaps so the feature works before a
// database is seeded and in areas with thin coverage. Results are merged and
// de-duplicated.
import { getKv, setKv } from "@/db";
import { apiFetch, isApiConfigured } from "@/lib/api";
import { haversine, type Coords } from "./geo";

export type MosqueSource = "osm" | "google" | "community";
export type MosqueStatus = "unverified" | "verified" | "closed";
export type ReportType = "wrong_location" | "closed" | "wrong_times" | "duplicate" | "other";

export type Facilities = {
  wudu?: boolean;
  womenSection?: boolean;
  parking?: boolean;
  toilets?: boolean;
  accessible?: boolean;
  janazah?: boolean;
  classes?: boolean;
};

export type MosqueTimes = {
  fajr?: string | null;
  dhuhr?: string | null;
  asr?: string | null;
  maghrib?: string | null;
  isha?: string | null;
  jumuah?: string | null;
  updatedAt?: string | null;
};

export type Mosque = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  address?: string | null;
  landmarkNote?: string | null;
  phone?: string | null;
  photos: string[];
  facilities: Facilities;
  source: MosqueSource;
  status: MosqueStatus;
  distanceM?: number | null;
  times?: MosqueTimes | null;
};

export type NewMosque = {
  name: string;
  latitude: number;
  longitude: number;
  address?: string;
  landmarkNote?: string;
  phone?: string;
  facilities?: Facilities;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isDbId = (id: string) => UUID.test(id);

const OVERPASS = "https://overpass-api.de/api/interpreter";

// ---------------------------------------------------------------------------
// OpenStreetMap (Overpass)
// ---------------------------------------------------------------------------

async function overpass(query: string): Promise<any[]> {
  const res = await fetch(OVERPASS, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "data=" + encodeURIComponent(query),
  });
  if (!res.ok) throw new Error(`Overpass ${res.status}`);
  return (await res.json()).elements ?? [];
}

function osmAddress(t: Record<string, any>): string | null {
  if (t["addr:full"]) return t["addr:full"];
  const parts = [t["addr:housenumber"], t["addr:street"], t["addr:city"], t["addr:state"]].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

function osmFacilities(t: Record<string, any>): Facilities {
  const yes = (v: any) => v === "yes" || v === "designated";
  return {
    womenSection: yes(t["prayer_room:female"]) || yes(t["female"]),
    parking: yes(t["parking"]) || yes(t["amenity:parking"]),
    toilets: yes(t["toilets"]),
    accessible: yes(t["wheelchair"]),
    wudu: yes(t["washing_area"]) || yes(t["wudu"]),
  };
}

function osmToMosque(el: any, origin: Coords): Mosque | null {
  const t = el.tags ?? {};
  const center = el.type === "node" ? el : el.center;
  const lat = center?.lat;
  const lng = center?.lon;
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  const name = t.name || t["name:en"] || "Mosque";
  return {
    id: `osm:${el.type}/${el.id}`,
    name,
    latitude: lat,
    longitude: lng,
    address: osmAddress(t),
    landmarkNote: null,
    phone: t.phone || t["contact:phone"] || null,
    photos: [],
    facilities: osmFacilities(t),
    source: "osm",
    status: "unverified",
    distanceM: haversine(origin, { lat, lng }),
    times: null,
  };
}

// ---------------------------------------------------------------------------
// Merge + de-duplicate
// ---------------------------------------------------------------------------

const dedupeKey = (m: Mosque) =>
  `${m.name.trim().toLowerCase()}|${m.latitude.toFixed(4)}|${m.longitude.toFixed(4)}`;

const toCoords = (m: Mosque): Coords => ({ lat: m.latitude, lng: m.longitude });

function merge(results: Mosque[][], origin: Coords): Mosque[] {
  const seen = new Map<string, Mosque>();
  for (const list of results) {
    for (const m of list) {
      const k = dedupeKey(m);
      const existing = seen.get(k);
      // Prefer database entries (richer data) over OSM ones.
      if (!existing || (existing.source === "osm" && m.source !== "osm")) seen.set(k, m);
    }
  }
  const out = [...seen.values()];
  for (const m of out) if (m.distanceM == null) m.distanceM = haversine(origin, toCoords(m));
  return out.sort((a, b) => (a.distanceM ?? Infinity) - (b.distanceM ?? Infinity));
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

const NEARBY_QUERY = (lat: number, lng: number, radiusM: number) => `
[out:json][timeout:25];
(
  node["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusM},${lat},${lng});
  way["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusM},${lat},${lng});
  relation["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusM},${lat},${lng});
);
out center tags;`;

export async function getNearby(origin: Coords, radiusM = 5000): Promise<Mosque[]> {
  const tasks: PromiseLike<Mosque[]>[] = [];

  if (isApiConfigured) {
    tasks.push(
      apiFetch<Mosque[]>("/mosques/nearby", {
        method: "POST",
        body: { lat: origin.lat, lng: origin.lng, radius: radiusM },
      })
    );
  }

  tasks.push(overpass(NEARBY_QUERY(origin.lat, origin.lng, radiusM)).then((els) =>
    els.map((el) => osmToMosque(el, origin)).filter((m): m is Mosque => m != null)
  ));

  const settled = await Promise.allSettled(tasks);
  const lists = settled.filter((s) => s.status === "fulfilled").map((s) => (s as PromiseFulfilledResult<Mosque[]>).value);
  if (!lists.length) throw new Error("Couldn't load mosques. Check your connection.");
  return merge(lists, origin);
}

export async function searchByName(q: string, origin: Coords): Promise<Mosque[]> {
  const trimmed = q.trim();
  if (!trimmed) return [];
  const tasks: PromiseLike<Mosque[]>[] = [];

  if (isApiConfigured) {
    tasks.push(
      apiFetch<Mosque[]>("/mosques/search", {
        method: "POST",
        body: { q: trimmed, lat: origin.lat, lng: origin.lng },
      })
    );
  }

  const around = `[out:json][timeout:25];
(
  node["amenity"="place_of_worship"]["religion"="muslim"]["name"~"${trimmed.replace(/"/g, "")}",i](around:30000,${origin.lat},${origin.lng});
  way["amenity"="place_of_worship"]["religion"="muslim"]["name"~"${trimmed.replace(/"/g, "")}",i](around:30000,${origin.lat},${origin.lng});
);
out center tags;`;
  tasks.push(overpass(around).then((els) => els.map((el) => osmToMosque(el, origin)).filter((m): m is Mosque => m != null)));

  const settled = await Promise.allSettled(tasks);
  const lists = settled.filter((s) => s.status === "fulfilled").map((s) => (s as PromiseFulfilledResult<Mosque[]>).value);
  return merge(lists, origin);
}

const BY_ID = (type: string, id: string) => `[out:json][timeout:25];\n${type}(${id});\nout center tags;`;

export async function getById(id: string, origin: Coords, withTimes = true): Promise<Mosque | null> {
  if (isDbId(id)) {
    if (!isApiConfigured) return null;
    const mosque = await apiFetch<Mosque>(`/mosques/${encodeURIComponent(id)}`);
    mosque.distanceM = haversine(origin, toCoords(mosque));
    if (!withTimes) mosque.times = null;
    return mosque;
  }

  const [, type, osmId] = id.split(/[:\/]/);
  const els = await overpass(BY_ID(type || "node", osmId));
  return els.length ? osmToMosque(els[0], origin) : null;
}

export async function addMosque(input: NewMosque): Promise<Mosque> {
  if (!isApiConfigured) {
    throw new Error("Adding mosques needs the community database. It isn't configured yet.");
  }
  return apiFetch<Mosque>("/mosques", {
    method: "POST",
    body: {
      name: input.name,
      latitude: input.latitude,
      longitude: input.longitude,
      address: input.address,
      landmarkNote: input.landmarkNote,
      phone: input.phone,
      facilities: input.facilities ?? {},
    },
  });
}

export async function saveTimes(mosqueId: string, times: MosqueTimes): Promise<void> {
  if (!isApiConfigured) throw new Error("Prayer times need the community database.");
  await apiFetch<void>(`/mosques/${encodeURIComponent(mosqueId)}/times`, {
    method: "PUT",
    body: {
      fajr: times.fajr,
      dhuhr: times.dhuhr,
      asr: times.asr,
      maghrib: times.maghrib,
      isha: times.isha,
      jumuah: times.jumuah,
    },
  });
}

export async function reportMosque(mosque: Mosque, type: ReportType, note?: string): Promise<void> {
  if (!isApiConfigured) throw new Error("Reporting needs the community database.");
  const isDb = isDbId(mosque.id);
  await apiFetch<void>("/mosques/report", {
    method: "POST",
    body: {
      mosqueId: isDb ? mosque.id : undefined,
      mosque: isDb
        ? undefined
        : {
            name: mosque.name,
            latitude: mosque.latitude,
            longitude: mosque.longitude,
            address: mosque.address,
            landmarkNote: mosque.landmarkNote,
            phone: mosque.phone,
            facilities: mosque.facilities ?? {},
          },
      type,
      note,
    },
  });
}

// ---------------------------------------------------------------------------
// Offline cache of the last viewed area (kv table)
// ---------------------------------------------------------------------------

const lastKey = "mosques:last:nearby";

export function cacheNearby(list: Mosque[]) {
  setKv(lastKey, JSON.stringify(list));
}

export function getCachedNearby(): Mosque[] | null {
  const raw = getKv(lastKey);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Mosque[];
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Favourites (local, device-only)
// ---------------------------------------------------------------------------

const favKey = "mosques:favourites";

export function getFavourites(): Mosque[] {
  const raw = getKv(favKey);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Mosque[];
  } catch {
    return [];
  }
}

export function isFavourite(id: string): boolean {
  return getFavourites().some((m) => m.id === id);
}

// Adds/removes a mosque and returns its new saved state.
export function toggleFavourite(m: Mosque): boolean {
  const list = getFavourites();
  const idx = list.findIndex((x) => x.id === m.id);
  const nowSaved = idx < 0;
  if (nowSaved) list.unshift(m);
  else list.splice(idx, 1);
  setKv(favKey, JSON.stringify(list));
  return nowSaved;
}

// ---------------------------------------------------------------------------
// Next iqamah helper (used on saved mosques)
// ---------------------------------------------------------------------------

const NEXT_ORDER: { label: string; key: keyof MosqueTimes; fridayOnly?: boolean }[] = [
  { label: "Fajr", key: "fajr" },
  { label: "Dhuhr", key: "dhuhr" },
  { label: "Asr", key: "asr" },
  { label: "Maghrib", key: "maghrib" },
  { label: "Isha", key: "isha" },
  { label: "Jumu'ah", key: "jumuah", fridayOnly: true },
];

export function nextIqamah(times?: MosqueTimes | null): { label: string; time: string } | null {
  if (!times) return null;
  const now = new Date();
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  for (const row of NEXT_ORDER) {
    if (row.fridayOnly && now.getDay() !== 5) continue;
    const value = times[row.key];
    if (!value) continue;
    const [h, m] = String(value).split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) continue;
    if (h * 60 + m >= minutesNow) return { label: row.label, time: String(value) };
  }
  return null;
}
