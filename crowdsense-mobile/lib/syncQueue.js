import NetInfo from "@react-native-community/netinfo";

import { EncryptedStorage } from "./encryptedStorage";

export async function attemptSync(backendUrl) {
  const state = await NetInfo.fetch();
  const isConnected = !!state.isConnected;
  if (!isConnected) return { synced: 0, online: false };

  const pending = await EncryptedStorage.getPendingUploads();
  if (!pending.length) return { synced: 0, online: true };

  try {
    const res = await fetch(`${backendUrl}/api/mobile/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ readings: pending, app_version: "1.0.0" }),
    });
    if (res.ok) {
      const data = await res.json();
      await EncryptedStorage.markSynced(pending.map((r) => r.id));
      if (data?.zone_snapshot) await EncryptedStorage.setCachedZones(data.zone_snapshot);
      return { synced: data?.accepted ?? pending.length, online: true };
    }
  } catch {
    // silent offline failure
  }

  return { synced: 0, online: false };
}

