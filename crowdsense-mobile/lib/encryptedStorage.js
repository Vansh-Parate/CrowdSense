import * as SecureStore from "expo-secure-store";

const MMKV_ID = "crowdsense-secure";
const DEMO_ENCRYPTION_KEY = "AES256_DEMO_KEY_REPLACE_WITH_KEYCHAIN_IN_PRODUCTION";

function createMMKV() {
  try {
    // eslint-disable-next-line global-require
    const { MMKV } = require("react-native-mmkv");
    return new MMKV({ id: MMKV_ID, encryptionKey: DEMO_ENCRYPTION_KEY });
  } catch {
    return null;
  }
}

const mmkv = createMMKV();

async function getString(key) {
  if (mmkv) return mmkv.getString(key) ?? null;
  return (await SecureStore.getItemAsync(key)) ?? null;
}

async function setString(key, value) {
  if (mmkv) {
    mmkv.set(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export const EncryptedStorage = {
  async saveReading(reading) {
    const existing = JSON.parse((await getString("readings")) ?? "[]");
    const now = Date.now();
    const cutoff = now - 48 * 60 * 60 * 1000;
    const pruned = existing.filter((r) => (r.createdAt ?? r.id ?? now) >= cutoff);
    pruned.push({ ...reading, id: now, createdAt: reading.createdAt ?? now, synced: false });
    await setString("readings", JSON.stringify(pruned.slice(-500)));
  },

  async getAllReadings() {
    return JSON.parse((await getString("readings")) ?? "[]");
  },

  async getPendingUploads() {
    const all = JSON.parse((await getString("readings")) ?? "[]");
    return all.filter((r) => !r.synced);
  },

  async markSynced(ids) {
    const all = JSON.parse((await getString("readings")) ?? "[]");
    await setString(
      "readings",
      JSON.stringify(all.map((r) => (ids.includes(r.id) ? { ...r, synced: true } : r)))
    );
  },

  async getCachedZones() {
    return JSON.parse((await getString("zone_cache")) ?? "null");
  },

  async setCachedZones(data) {
    await setString("zone_cache", JSON.stringify({ ...data, at: Date.now() }));
  },

  async getCacheAgeMinutes() {
    const c = await this.getCachedZones();
    return c ? Math.round((Date.now() - c.at) / 60000) : null;
  },

  async getDemoFlags() {
    return JSON.parse((await getString("demo_flags")) ?? "null");
  },

  async setDemoFlags(flags) {
    await setString("demo_flags", JSON.stringify(flags));
  },
};

