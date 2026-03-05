import { useEffect, useMemo, useRef, useState } from "react";

import { CrowdDensityEngine } from "../lib/aiEngine";

export function useOfflineAI({ zoneId, sensors }) {
  const engineRef = useRef(null);
  const [result, setResult] = useState(null);

  const inputs = useMemo(() => {
    const wifiCount = sensors?.wifiDevices ?? 0;
    const btCount = sensors?.btDevices ?? 0;
    const gpsCluster = sensors?.gpsCluster ?? 0;
    const accelVariance = sensors?.accelVariance ?? 0.8;
    return { zoneId, wifiCount, btCount, gpsCluster, accelVariance };
  }, [sensors?.accelVariance, sensors?.btDevices, sensors?.gpsCluster, sensors?.wifiDevices, zoneId]);

  useEffect(() => {
    engineRef.current = new CrowdDensityEngine();
    engineRef.current.load().catch(() => {});
    return () => {
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const tick = async () => {
      const engine = engineRef.current;
      if (!engine) return;
      const next = await engine.predict(inputs, sensors?.hasLiveSensors ?? true);
      if (!cancelled) setResult(next);
    };

    tick().catch(() => {});
    const t = setInterval(() => tick().catch(() => {}), 5000);

    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [inputs, sensors?.hasLiveSensors]);

  return { result };
}

