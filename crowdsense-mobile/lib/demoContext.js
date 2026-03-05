import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { EncryptedStorage } from "./encryptedStorage";

const DemoContext = createContext(null);

export function DemoProvider({ children }) {
  const [sensorsEnabled, setSensorsEnabled] = useState(true);
  const [demoMode, setDemoMode] = useState(false);
  const [overrideDensity, setOverrideDensity] = useState(null); // { zoneId, density }
  const demoTimerRef = useRef(null);

  useEffect(() => {
    (async () => {
      const flags = await EncryptedStorage.getDemoFlags();
      if (flags?.sensorsEnabled === false) setSensorsEnabled(false);
      if (flags?.demoMode === true) setDemoMode(true);
    })().catch(() => {});
  }, []);

  useEffect(() => {
    EncryptedStorage.setDemoFlags({ sensorsEnabled, demoMode }).catch(() => {});
  }, [sensorsEnabled, demoMode]);

  const stopDemoSequence = useCallback(() => {
    if (demoTimerRef.current) clearInterval(demoTimerRef.current);
    demoTimerRef.current = null;
    setOverrideDensity(null);
  }, []);

  const startDemoSequence = useCallback(() => {
    stopDemoSequence();
    setDemoMode(true);

    // Canteen rises -> peak -> decline (about ~75s loop)
    const steps = [
      { t: 0, d: 0.55 },
      { t: 10, d: 0.62 },
      { t: 20, d: 0.72 },
      { t: 30, d: 0.82 },
      { t: 40, d: 0.92 },
      { t: 55, d: 0.76 },
      { t: 70, d: 0.58 },
    ];

    const startedAt = Date.now();
    demoTimerRef.current = setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000;
      const last = steps[steps.length - 1];
      const current = steps.reduce((acc, s) => (elapsed >= s.t ? s : acc), steps[0]);
      const next = steps.find((s) => s.t > current.t) ?? last;

      const span = Math.max(1, next.t - current.t);
      const alpha = Math.max(0, Math.min(1, (elapsed - current.t) / span));
      const density = current.d + (next.d - current.d) * alpha;

      setOverrideDensity({ zoneId: "canteen", density });

      if (elapsed >= last.t + 5) {
        // loop
        stopDemoSequence();
        startDemoSequence();
      }
    }, 750);
  }, [stopDemoSequence]);

  const value = useMemo(
    () => ({
      sensorsEnabled,
      setSensorsEnabled,
      demoMode,
      setDemoMode: (v) => {
        if (!v) stopDemoSequence();
        setDemoMode(v);
      },
      startDemoSequence,
      stopDemoSequence,
      overrideDensity,
      setOverrideDensity,
    }),
    [demoMode, overrideDensity, sensorsEnabled, startDemoSequence, stopDemoSequence]
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo must be used within DemoProvider");
  return ctx;
}

