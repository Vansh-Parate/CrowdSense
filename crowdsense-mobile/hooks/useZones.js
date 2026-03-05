import { useEffect, useMemo, useState } from "react";

import { EncryptedStorage } from "../lib/encryptedStorage";
import { getBackendBaseUrl } from "../lib/api";
import { ZONES, densityToStatus } from "../lib/zones";
import { useConnectivity } from "./useConnectivity";
import { useDemo } from "../lib/demoContext";

function mapBackendStatus(s) {
  if (s === "safe") return "safe";
  if (s === "moderate") return "warn";
  if (s === "warning" || s === "danger") return "alert";
  return "warn";
}

function withFallbackPositions(z) {
  const meta = ZONES.find((m) => m.id === z.id);
  return meta ? { ...meta, ...z } : z;
}

/** Always return 4 zones: merge API/cache data with canonical ZONES so map and chips show all. */
function mergeToFullZones(partial) {
  const byId = new Map((partial || []).map((z) => [z.id, z]));
  return ZONES.map((z) => {
    const from = byId.get(z.id);
    return {
      ...z,
      ...from,
      density: from?.density ?? 0.55,
      status: from?.status ?? densityToStatus(0.55),
      count: from?.count ?? Math.round(0.55 * z.capacity),
      trend: from?.trend ?? "stable",
    };
  });
}

export function useZones() {
  const { isOnline } = useConnectivity();
  const { overrideDensity } = useDemo();

  const [zones, setZones] = useState(() =>
    ZONES.map((z) => ({ ...z, density: 0.55, status: densityToStatus(0.55), count: Math.round(0.55 * z.capacity) }))
  );
  const [cachedAgeMin, setCachedAgeMin] = useState(null);

  const backendUrl = useMemo(() => getBackendBaseUrl(), []);

  useEffect(() => {
    let cancelled = false;

    const loadCached = async () => {
      const cached = await EncryptedStorage.getCachedZones();
      const age = await EncryptedStorage.getCacheAgeMinutes?.();
      if (!cancelled) setCachedAgeMin(age ?? null);
      if (cached?.zones?.length) {
        const mapped = cached.zones.map((z) =>
          withFallbackPositions({
            id: z.id,
            name: z.name,
            capacity: z.capacity,
            count: z.count,
            density: Number(z.density),
            status: mapBackendStatus(z.status),
            trend: z.trend ?? "stable",
          })
        );
        if (!cancelled) setZones(mergeToFullZones(mapped));
      }
    };

    loadCached().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchAndCache = async () => {
      if (!isOnline) return;
      try {
        const res = await fetch(`${backendUrl}/api/mobile/zones/cached`);
        if (!res.ok) return;
        const data = await res.json();
        await EncryptedStorage.setCachedZones(data);
        if (!cancelled) setCachedAgeMin(0);

        const mapped = (data?.zones ?? []).map((z) =>
          withFallbackPositions({
            id: z.id,
            name: z.name,
            capacity: z.capacity,
            count: z.count,
            density: Number(z.density),
            status: mapBackendStatus(z.status),
            trend: z.trend ?? "stable",
          })
        );
        if (!cancelled) setZones(mergeToFullZones(mapped));
      } catch {
        // ignore
      }
    };

    fetchAndCache().catch(() => {});
    const t = setInterval(() => fetchAndCache().catch(() => {}), 15000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [backendUrl, isOnline]);

  useEffect(() => {
    if (!overrideDensity) return;
    setZones((prev) =>
      prev.map((z) => {
        if (z.id !== overrideDensity.zoneId) return z;
        const density = Math.max(0.05, Math.min(0.97, overrideDensity.density));
        return {
          ...z,
          density,
          status: densityToStatus(density),
          count: Math.round(density * (z.capacity ?? 120)),
          trend: density > (z.density ?? 0) ? "rising" : "falling",
        };
      })
    );
  }, [overrideDensity]);

  return { zones, cachedAgeMin, isOnline, backendUrl };
}

