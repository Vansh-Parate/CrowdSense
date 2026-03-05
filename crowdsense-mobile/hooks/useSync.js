import * as BackgroundFetch from "expo-background-fetch";
import * as TaskManager from "expo-task-manager";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";

import { getBackendBaseUrl } from "../lib/api";
import { EncryptedStorage } from "../lib/encryptedStorage";
import { attemptSync } from "../lib/syncQueue";

const TASK_NAME = "crowdsense-background-sync";

if (Platform.OS !== "web") {
  try {
    TaskManager.defineTask(TASK_NAME, async () => {
      try {
        const baseUrl = getBackendBaseUrl();
        await attemptSync(baseUrl);
        return BackgroundFetch.BackgroundFetchResult.NewData;
      } catch {
        return BackgroundFetch.BackgroundFetchResult.Failed;
      }
    });
  } catch {
    // ignore (e.g. fast refresh re-definition)
  }
}

function makeFilename(prefix) {
  const n = String(Math.floor(Math.random() * 999)).padStart(3, "0");
  return `${prefix}_${n}.enc`;
}

export function useSync({ sensors, zoneId = "canteen" } = {}) {
  const backendUrl = useMemo(() => getBackendBaseUrl(), []);
  const [isRegistered, setIsRegistered] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState(null);
  const [queue, setQueue] = useState([]);

  const refreshQueue = useCallback(async () => {
    const all = await EncryptedStorage.getAllReadings();
    const q = all
      .slice(-15)
      .reverse()
      .map((r) => ({
        id: r.id,
        filename: r.filename ?? makeFilename("sensor_batch"),
        size: `${Math.max(0.6, (r.byteSize ?? 900) / 1000).toFixed(1)} KB`,
        status: r.synced ? "synced" : "queued",
        createdAt: r.createdAt ?? r.id,
      }));
    setQueue(q);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (Platform.OS === "web") {
          setIsRegistered(false);
          return;
        }
        const status = await BackgroundFetch.getStatusAsync();
        if (status === BackgroundFetch.BackgroundFetchStatus.Restricted || status === BackgroundFetch.BackgroundFetchStatus.Denied) {
          setIsRegistered(false);
          return;
        }
        await BackgroundFetch.registerTaskAsync(TASK_NAME, { minimumInterval: 60 * 5, stopOnTerminate: false, startOnBoot: true });
        setIsRegistered(true);
      } catch {
        setIsRegistered(false);
      }
    })();
  }, []);

  useEffect(() => {
    refreshQueue().catch(() => {});
    const t = setInterval(() => refreshQueue().catch(() => {}), 3000);
    return () => clearInterval(t);
  }, [refreshQueue]);

  useEffect(() => {
    if (!sensors) return;
    const t = setInterval(() => {
      const payload = {
        zoneId,
        createdAt: Date.now(),
        wifi: sensors.wifiDevices,
        bt: sensors.btDevices,
        gpsAcc: sensors.gpsAccuracy,
        accelVar: sensors.accelVariance,
        filename: makeFilename("sensor_batch"),
      };
      const byteSize = JSON.stringify(payload).length;
      EncryptedStorage.saveReading({ ...payload, byteSize }).catch(() => {});
    }, 12000);
    return () => clearInterval(t);
  }, [sensors, zoneId]);

  const syncNow = useCallback(async () => {
    const res = await attemptSync(backendUrl);
    if (res.online) setLastSyncAt(Date.now());
    await refreshQueue();
    return res;
  }, [backendUrl, refreshQueue]);

  return { backendUrl, isRegistered, lastSyncAt, queue, syncNow };
}

