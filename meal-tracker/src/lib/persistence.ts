import { LANG_KEY, STORAGE_KEY_GOALS, STORAGE_KEY_MEALS, STORAGE_KEY_UPDATE_NOTICE_VERSION, STORAGE_KEY_WELCOME_NOTICE_SEEN } from "./constants";
import { isNativeIOS, Native } from "./native";

const keys = [LANG_KEY, STORAGE_KEY_MEALS, STORAGE_KEY_GOALS, STORAGE_KEY_WELCOME_NOTICE_SEEN, STORAGE_KEY_UPDATE_NOTICE_VERSION];
let queue = Promise.resolve();

function snapshot() {
  const values: Record<string, string> = {};
  for (const key of keys) {
    const value = localStorage.getItem(key);
    if (value != null) values[key] = value;
  }
  return values;
}

export async function initializeStorage() {
  if (!isNativeIOS) return;
  const stored = await Native.readState();
  if (!stored.initialized) {
    await Native.writeState({ values: snapshot() });
    return;
  }
  for (const key of keys) {
    const value = stored.values[key];
    if (typeof value === "string") localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  }
}

export function readStoredValue(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function writeStoredValue(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    if (!isNativeIOS) return;
    const values = snapshot();
    queue = queue.catch(() => undefined).then(() => Native.writeState({ values }));
    queue.then(
      () => window.dispatchEvent(new CustomEvent("eatlog-storage-status", { detail: { failed: false } })),
      () => window.dispatchEvent(new CustomEvent("eatlog-storage-status", { detail: { failed: true } }))
    );
  } catch {
    window.dispatchEvent(new CustomEvent("eatlog-storage-status", { detail: { failed: true } }));
  }
}
