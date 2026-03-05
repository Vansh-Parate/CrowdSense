import * as Location from "expo-location";
import { useEffect, useMemo, useRef, useState } from "react";

import { useDemo } from "../lib/demoContext";
import { mockSensorReadings } from "../lib/sensorFusion";

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

export function useSensors({ zoneId = "canteen", targetDensity = 0.72 } = {}) {
  const { sensorsEnabled, overrideDensity } = useDemo();

  const [wifiDevices, setWifiDevices] = useState(42);
  const [btDevices, setBtDevices] = useState(19);
  const [gpsAccuracy, setGpsAccuracy] = useState(12);
  const [accelVariance, setAccelVariance] = useState(0.6);
  const [updatedAt, setUpdatedAt] = useState(Date.now());

  const [location, setLocation] = useState({ speed: 1.2, heading: 20 });
  const locationWatch = useRef(null);

  const effectiveDensity =
    overrideDensity?.zoneId === zoneId ? clamp01(overrideDensity.density) : clamp01(targetDensity);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") return;

        locationWatch.current = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.Balanced, timeInterval: 2000, distanceInterval: 2 },
          (pos) => {
            if (!mounted) return;
            const speed = Number.isFinite(pos.coords.speed) ? Math.max(0, pos.coords.speed) : 1.2;
            const heading = Number.isFinite(pos.coords.heading) ? pos.coords.heading : 20;
            setLocation({ speed, heading });
          }
        );
      } catch {
        // silent fallback to mock
      }
    })();

    return () => {
      mounted = false;
      try {
        locationWatch.current?.remove?.();
      } catch {}
    };
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      if (!sensorsEnabled) {
        setUpdatedAt(Date.now());
        return;
      }

      const r = mockSensorReadings(effectiveDensity);
      setWifiDevices(r.wifiDevices);
      setBtDevices(r.btDevices);
      setGpsAccuracy(r.gpsAccuracy);
      setAccelVariance(r.accelVariance);
      setUpdatedAt(Date.now());
    }, 3000);

    return () => clearInterval(t);
  }, [effectiveDensity, sensorsEnabled]);

  const gpsCluster = useMemo(() => clamp01(1 - gpsAccuracy / 30), [gpsAccuracy]);
  const hasLiveSensors = sensorsEnabled;

  return {
    hasLiveSensors,
    wifiDevices,
    btDevices,
    gpsAccuracy,
    gpsCluster,
    accelVariance,
    updatedAt,
    location,
  };
}

