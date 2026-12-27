import AsyncStorage from '@react-native-async-storage/async-storage';

/** Used when the browser blocks storage (private windows, embedded previews). */
const memory = new Map<string, string>();
export const kv = {
  async get(k: string) { try { return (await AsyncStorage.getItem(k)) ?? memory.get(k) ?? null; } catch { return memory.get(k) ?? null; } },
  /** Resolves false when the phone refused to save, so the app can say so. */
  async set(k: string, v: string) { memory.set(k, v); try { await AsyncStorage.setItem(k, v); return true; } catch { return false; } },
  async del(k: string) { memory.delete(k); try { await AsyncStorage.removeItem(k); } catch { /* nothing to remove */ } },
};
