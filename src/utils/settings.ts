import { safeLocalStorage } from "./safeStorage";
import { SETTINGS_SCHEMA, SYNC_KEYS, type SettingsKey, type SettingsValues } from "./settingsSchema";

export const STORAGE_PREFIX = "atrium-";
export const LEGACY_STORAGE_PREFIX = "slate-";
export { SYNC_KEYS };

export const SYNC_ITEM_QUOTA_BYTES = 8192;
const UNSYNCED_KEYS_STORAGE_KEY = "sync-unsynced-keys";

const EXTRA_RESET_KEYS = [
    "disabled-engines",
    "weather-cached-data",
    "weather-cached-location",
    "weather-location-granted",
    "quotes-cache-v2",
    UNSYNCED_KEYS_STORAGE_KEY,
];

export interface SyncWriteFailure {
    key: string;
    code: "quota" | "error";
    message: string;
    bytes?: number;
}

type SettingsListener = (key: string) => void;

interface SyncStorageArea {
    QUOTA_BYTES_PER_ITEM?: number;
    get(keys: string | string[] | null): Promise<Record<string, string>>;
    set(items: Record<string, string>): Promise<void>;
    remove(keys: string | string[]): Promise<void>;
    addListener?(callback: (changes: Record<string, {
        newValue?: unknown;
        oldValue?: unknown;
    }>, areaName: string) => void): void;
    removeListener?(callback: (changes: Record<string, {
        newValue?: unknown;
        oldValue?: unknown;
    }>, areaName: string) => void): void;
}

interface ChromeSyncArea {
    get(keys: string | string[] | null, callback: (items: Record<string, string>) => void): void;
    set(items: Record<string, string>, callback?: () => void): void;
    remove(keys: string | string[], callback?: () => void): void;
}

interface SyncGlobals {
    browser?: {
        storage?: {
            sync?: SyncStorageArea;
            onChanged?: {
                addListener(cb: (changes: Record<string, {
                    newValue?: unknown;
                    oldValue?: unknown;
                }>, area: string) => void): void;
                removeListener(cb: (changes: Record<string, {
                    newValue?: unknown;
                    oldValue?: unknown;
                }>, area: string) => void): void;
            };
        };
    };
    chrome?: {
        runtime?: { lastError?: { message?: string } };
        storage?: {
            sync?: ChromeSyncArea;
            onChanged?: {
                addListener(cb: (changes: Record<string, {
                    newValue?: unknown;
                    oldValue?: unknown;
                }>, area: string) => void): void;
                removeListener(cb: (changes: Record<string, {
                    newValue?: unknown;
                    oldValue?: unknown;
                }>, area: string) => void): void;
            };
        };
    };
}

let cachedSyncArea: SyncStorageArea | null | undefined;
function getSyncArea(): SyncStorageArea | null {
    if (typeof window === "undefined")
        return null;
    if (cachedSyncArea !== undefined)
        return cachedSyncArea;
    let area: SyncStorageArea | null = null;
    try {
        const w = window as unknown as SyncGlobals;
        if (w.browser?.storage?.sync) {
            area = w.browser.storage.sync;
        }
        else if (w.chrome?.storage?.sync) {
            const sync = w.chrome.storage.sync;
            const finish = <T>(resolve: (value: T) => void, reject: (error: Error) => void) => (value: T) => {
                const error = w.chrome?.runtime?.lastError;
                if (error)
                    reject(new Error(error.message ?? "Browser sync storage failed."));
                else
                    resolve(value);
            };
            area = {
                get: (keys) => new Promise((resolve, reject) => sync.get(keys, finish(resolve, reject))),
                set: (items) => new Promise((resolve, reject) => sync.set(items, finish(resolve, reject))),
                remove: (keys) => new Promise((resolve, reject) => sync.remove(keys, finish(resolve, reject))),
            };
        }
    }
    catch {
    }
    cachedSyncArea = area;
    return area;
}

type OnChangedListener = (changes: Record<string, {
    newValue?: unknown;
    oldValue?: unknown;
}>, area: string) => void;

interface OnChangedArea {
    addListener(cb: OnChangedListener): void;
    removeListener?(cb: OnChangedListener): void;
}

function getOnChanged(): OnChangedArea | undefined {
    if (typeof window === "undefined")
        return undefined;
    const w = window as unknown as SyncGlobals;
    return w.browser?.storage?.onChanged ?? w.chrome?.storage?.onChanged;
}

const listeners = new Set<SettingsListener>();
let notifyScheduled = false;
const pendingNotifyKeys = new Set<string>();

function handleStorageEvent(event: StorageEvent): void {
    if (typeof window !== "undefined" && event.storageArea && event.storageArea !== window.localStorage)
        return;
    if (event.key === null) {
        for (const key of [...Object.keys(SETTINGS_SCHEMA), ...EXTRA_RESET_KEYS]) {
            scheduleNotify(key);
        }
        return;
    }
    const logical = logicalKey(event.key);
    if (logical) {
        scheduleNotify(logical);
    }
}

function flushNotify(): void {
    notifyScheduled = false;
    const keys = Array.from(pendingNotifyKeys);
    pendingNotifyKeys.clear();
    keys.forEach((key) => {
        listeners.forEach((listener) => {
            try {
                listener(key);
            }
            catch (e) {
                console.warn(`Settings listener for "${key}" threw:`, e);
            }
        });
    });
}

function scheduleNotify(key: string): void {
    pendingNotifyKeys.add(key);
    if (notifyScheduled)
        return;
    notifyScheduled = true;
    queueMicrotask(flushNotify);
}

const pendingSyncWrites = new Map<string, string>();
let syncFlushTimer: ReturnType<typeof setTimeout> | null = null;
const SYNC_LOCK = "atrium-settings-sync";
const activeHydrationMutations = new Set<Set<string>>();
const syncFailures = new Map<string, SyncWriteFailure>();
const syncErrorListeners = new Set<(failure: SyncWriteFailure) => void>();

function recordHydrationLocalChange(key: string): void {
    for (const tracked of activeHydrationMutations) {
        tracked.add(key);
    }
}

function utf8ByteLength(text: string): number {
    if (typeof TextEncoder !== "undefined") {
        return new TextEncoder().encode(text).length;
    }
    return text.length;
}

function estimateSyncItemBytes(storageKey: string, value: string): number {
    return utf8ByteLength(storageKey) + utf8ByteLength(JSON.stringify(value));
}

function getMaxSyncItemBytes(area: SyncStorageArea): number {
    return typeof area.QUOTA_BYTES_PER_ITEM === "number" && area.QUOTA_BYTES_PER_ITEM > 0
        ? area.QUOTA_BYTES_PER_ITEM
        : SYNC_ITEM_QUOTA_BYTES;
}

function readUnsyncedKeys(): Set<string> {
    const raw = safeLocalStorage.getItem(fullKey(UNSYNCED_KEYS_STORAGE_KEY));
    if (!raw)
        return new Set();
    try {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            return new Set(parsed.filter((item): item is string => typeof item === "string"));
        }
    }
    catch {
    }
    return new Set();
}

function writeUnsyncedKeys(keys: Set<string>): void {
    const storageKey = fullKey(UNSYNCED_KEYS_STORAGE_KEY);
    if (keys.size === 0) {
        safeLocalStorage.removeItem(storageKey);
        return;
    }
    safeLocalStorage.setItem(storageKey, JSON.stringify(Array.from(keys)));
}

function markKeyUnsynced(key: string): void {
    const keys = readUnsyncedKeys();
    if (!keys.has(key)) {
        keys.add(key);
        writeUnsyncedKeys(keys);
    }
}

function clearUnsyncedKey(key: string): void {
    const keys = readUnsyncedKeys();
    if (keys.delete(key)) {
        writeUnsyncedKeys(keys);
    }
}

function reportSyncFailure(failure: SyncWriteFailure): void {
    syncFailures.set(failure.key, failure);
    console.warn(failure.message);
    syncErrorListeners.forEach((listener) => {
        try {
            listener(failure);
        }
        catch (e) {
            console.warn("Sync error listener threw:", e);
        }
    });
}

function clearSyncFailure(key: string): void {
    syncFailures.delete(key);
}

async function writeSyncItems(area: SyncStorageArea, entries: Array<[string, string]>): Promise<void> {
    if (entries.length === 0)
        return;
    const maxItemBytes = getMaxSyncItemBytes(area);
    const items: Record<string, string> = {};
    const candidateKeys: string[] = [];
    for (const [key, value] of entries) {
        const storageKey = fullKey(key);
        const bytes = estimateSyncItemBytes(storageKey, value);
        if (bytes > maxItemBytes) {
            markKeyUnsynced(key);
            reportSyncFailure({
                key,
                code: "quota",
                bytes,
                message: `Cannot sync "${key}" (${bytes} bytes exceeds ${maxItemBytes}-byte browser sync item quota). Kept locally.`,
            });
        }
        else {
            items[storageKey] = value;
            candidateKeys.push(key);
        }
    }
    if (candidateKeys.length === 0)
        return;
    candidateKeys.forEach((key) => markOwnWrite(fullKey(key)));
    try {
        await area.set(items);
        candidateKeys.forEach((key) => {
            clearUnsyncedKey(key);
            clearSyncFailure(key);
        });
    }
    catch (err) {
        if (candidateKeys.length === 1) {
            const key = candidateKeys[0];
            markKeyUnsynced(key);
            reportSyncFailure({
                key,
                code: "error",
                message: `Failed to sync "${key}": ${err instanceof Error ? err.message : String(err)}`,
            });
            return;
        }
        for (const key of candidateKeys) {
            const storageKey = fullKey(key);
            try {
                markOwnWrite(storageKey);
                await area.set({ [storageKey]: items[storageKey] });
                clearUnsyncedKey(key);
                clearSyncFailure(key);
            }
            catch (itemErr) {
                markKeyUnsynced(key);
                reportSyncFailure({
                    key,
                    code: "error",
                    message: `Failed to sync "${key}": ${itemErr instanceof Error ? itemErr.message : String(itemErr)}`,
                });
            }
        }
    }
}

async function withSyncLock(operation: () => Promise<void>): Promise<void> {
    if (typeof navigator !== "undefined" && navigator.locks)
        await navigator.locks.request(SYNC_LOCK, operation);
    else
        await operation();
}

function flushSyncWrites(): void {
    syncFlushTimer = null;
    if (pendingSyncWrites.size === 0)
        return;
    const writes = new Map(pendingSyncWrites);
    pendingSyncWrites.clear();
    void withSyncLock(async () => {
        const area = getSyncArea();
        if (!area || !settings.isSyncEnabled())
            return;
        const entries: Array<[string, string]> = [];
        for (const [key, value] of writes) {
            // A reset or a later write may have invalidated this queued value.
            if (settings.get(key) === value)
                entries.push([key, value]);
        }
        await writeSyncItems(area, entries);
    }).catch((err) => {
        console.warn("Failed to flush synced settings:", err);
    });
}

function scheduleSyncWrite(key: string, value: string): void {
    pendingSyncWrites.set(key, value);
    if (syncFlushTimer)
        clearTimeout(syncFlushTimer);
    syncFlushTimer = setTimeout(flushSyncWrites, 400);
}

const OWN_WRITE_TTL_MS = 2000;
const ownWritesInFlight = new Map<string, number>();

function markOwnWrite(key: string): void {
    const now = Date.now();
    for (const [k, expiresAt] of ownWritesInFlight) {
        if (expiresAt <= now)
            ownWritesInFlight.delete(k);
    }
    ownWritesInFlight.set(key, now + OWN_WRITE_TTL_MS);
}

function consumeOwnWrite(key: string): boolean {
    const expiresAt = ownWritesInFlight.get(key);
    if (expiresAt === undefined)
        return false;
    ownWritesInFlight.delete(key);
    return expiresAt > Date.now();
}

function fullKey(key: string): string {
    return `${STORAGE_PREFIX}${key}`;
}

function logicalKey(full: string): string | null {
    if (full.startsWith(STORAGE_PREFIX))
        return full.slice(STORAGE_PREFIX.length);
    if (full.startsWith(LEGACY_STORAGE_PREFIX))
        return full.slice(LEGACY_STORAGE_PREFIX.length);
    return null;
}

let syncObserverStarted = false;

export const settings = {
    get(key: string, fallback = ""): string {
        const val = safeLocalStorage.getItem(fullKey(key));
        if (val !== "")
            return val;
        const legacyVal = safeLocalStorage.getItem(`${LEGACY_STORAGE_PREFIX}${key}`);
        if (legacyVal !== "")
            return legacyVal;
        return fallback;
    },
    getValue<K extends SettingsKey>(key: K): SettingsValues[K] {
        const def = SETTINGS_SCHEMA[key];
        return def.parse(settings.get(def.key)) as SettingsValues[K];
    },
    getNumber(key: string, fallback: number): number {
        let raw = safeLocalStorage.getItem(fullKey(key));
        if (raw === "") {
            raw = safeLocalStorage.getItem(`${LEGACY_STORAGE_PREFIX}${key}`);
        }
        if (raw === "")
            return fallback;
        const parsed = parseInt(raw, 10);
        return Number.isNaN(parsed) ? fallback : parsed;
    },
    isSyncEnabled(): boolean {
        return settings.getValue("settings-sync") === true;
    },
    isSyncAvailable(): boolean {
        return getSyncArea() !== null;
    },
    getSyncFailures(): Record<string, SyncWriteFailure> {
        return Object.fromEntries(syncFailures);
    },
    onSyncError(listener: (failure: SyncWriteFailure) => void): () => void {
        syncErrorListeners.add(listener);
        return () => {
            syncErrorListeners.delete(listener);
        };
    },
    async syncAllToRemote(): Promise<void> {
        try {
            await withSyncLock(async () => {
                const area = getSyncArea();
                if (!area || !settings.isSyncEnabled())
                    return;
                const entries: Array<[string, string]> = [];
                for (const key of SYNC_KEYS) {
                    const val = settings.get(key);
                    if (val !== "")
                        entries.push([key, val]);
                }
                await writeSyncItems(area, entries);
            });
        }
        catch (e) {
            console.warn("Failed to push settings to sync storage:", e);
        }
    },
    set(key: string, value: string): boolean {
        if (!safeLocalStorage.setItem(fullKey(key), value))
            return false;
        safeLocalStorage.removeItem(`${LEGACY_STORAGE_PREFIX}${key}`);
        recordHydrationLocalChange(key);
        if (SYNC_KEYS.has(key) && settings.isSyncEnabled()) {
            markOwnWrite(fullKey(key));
            scheduleSyncWrite(key, value);
        }
        scheduleNotify(key);
        return true;
    },
    setValue(key: SettingsKey, value: unknown): void {
        const def = SETTINGS_SCHEMA[key];
        const serialized = def.serialize ? (def.serialize as (v: unknown) => string)(value) : String(value);
        settings.set(def.key, serialized);
    },
    remove(key: string): void {
        const removedPrimary = safeLocalStorage.removeItem(fullKey(key));
        const removedLegacy = safeLocalStorage.removeItem(`${LEGACY_STORAGE_PREFIX}${key}`);
        if (removedPrimary || removedLegacy) {
            recordHydrationLocalChange(key);
        }
        clearUnsyncedKey(key);
        clearSyncFailure(key);
        if (SYNC_KEYS.has(key) && settings.isSyncEnabled()) {
            pendingSyncWrites.delete(key);
            markOwnWrite(fullKey(key));
            markOwnWrite(`${LEGACY_STORAGE_PREFIX}${key}`);
            void withSyncLock(async () => {
                if (settings.isSyncEnabled() && settings.get(key) === "") {
                    markOwnWrite(fullKey(key));
                    markOwnWrite(`${LEGACY_STORAGE_PREFIX}${key}`);
                    await getSyncArea()?.remove([fullKey(key), `${LEGACY_STORAGE_PREFIX}${key}`]);
                }
            }).catch((err) => {
                console.warn(`Failed to remove "${key}" from sync storage:`, err);
            });
        }
        scheduleNotify(key);
    },
    subscribe(listener: SettingsListener): () => void {
        const wasEmpty = listeners.size === 0;
        listeners.add(listener);
        if (wasEmpty && typeof window !== "undefined" && typeof window.addEventListener === "function") {
            window.addEventListener("storage", handleStorageEvent);
        }
        return () => {
            const deleted = listeners.delete(listener);
            if (deleted && listeners.size === 0 && typeof window !== "undefined" && typeof window.removeEventListener === "function") {
                window.removeEventListener("storage", handleStorageEvent);
            }
        };
    },
    async resetUserSettings(): Promise<void> {
        const area = getSyncArea();
        if (settings.isSyncEnabled() && (!area || !navigator.locks))
            throw new Error("Browser sync storage could not be safely accessed. Settings were kept.");

        await withSyncLock(async () => {
            let removedSyncedSettings = false;
            const storage = window.localStorage;
            // Check local access before attempting a destructive change to sync storage.
            storage.getItem(fullKey("settings-sync"));
            if (settings.isSyncEnabled()) {
                if (!area)
                    throw new Error("Browser sync storage is unavailable. Settings were kept.");
                try {
                    await area.remove([...SYNC_KEYS].flatMap((key) => [fullKey(key), `${LEGACY_STORAGE_PREFIX}${key}`]));
                    removedSyncedSettings = true;
                }
                catch {
                    throw new Error("Could not remove settings from browser sync. Local settings and wallpaper were kept.");
                }
            }

            try {
                // Turn off sync after removal, before releasing the lock to other tabs.
                storage.removeItem(`${LEGACY_STORAGE_PREFIX}settings-sync`);
                storage.removeItem(fullKey("settings-sync"));
                scheduleNotify("settings-sync");
                for (const key of [...Object.keys(SETTINGS_SCHEMA), ...EXTRA_RESET_KEYS]) {
                    if (key === "settings-sync")
                        continue;
                    storage.removeItem(fullKey(key));
                    storage.removeItem(`${LEGACY_STORAGE_PREFIX}${key}`);
                    scheduleNotify(key);
                }
                if (syncFlushTimer)
                    clearTimeout(syncFlushTimer);
                syncFlushTimer = null;
                pendingSyncWrites.clear();
                ownWritesInFlight.clear();
                syncFailures.clear();
            }
            catch {
                throw new Error(removedSyncedSettings
                    ? "Synced settings were removed, but local settings could not be fully reset. The wallpaper was kept."
                    : "Local settings could not be fully reset. The wallpaper was kept.");
            }
        });
    },
    async hydrate(): Promise<void> {
        if (!settings.isSyncEnabled())
            return;
        const area = getSyncArea();
        if (!area)
            return;
        const localChangesDuringHydration = new Set<string>();
        activeHydrationMutations.add(localChangesDuringHydration);
        try {
            await withSyncLock(async () => {
                if (!settings.isSyncEnabled())
                    return;
                const all = await area.get(null);
                if (!settings.isSyncEnabled())
                    return;
                const resolved = new Map<string, { value: string; isPrimary: boolean }>();
                for (const [key, value] of Object.entries(all ?? {})) {
                    const logical = logicalKey(key);
                    if (!logical || !SYNC_KEYS.has(logical))
                        continue;
                    const isPrimary = key.startsWith(STORAGE_PREFIX);
                    const existing = resolved.get(logical);
                    if (!existing || (isPrimary && !existing.isPrimary)) {
                        resolved.set(logical, { value: String(value ?? ""), isPrimary });
                    }
                }
                const unsyncedKeys = readUnsyncedKeys();
                const maxItemBytes = getMaxSyncItemBytes(area);
                for (const [logical, { value: nextValue }] of resolved) {
                    if (localChangesDuringHydration.has(logical))
                        continue;
                    if (unsyncedKeys.has(logical))
                        continue;
                    const currentLocal = safeLocalStorage.getItem(fullKey(logical));
                    if (currentLocal !== "" && estimateSyncItemBytes(fullKey(logical), currentLocal) > maxItemBytes)
                        continue;
                    safeLocalStorage.removeItem(`${LEGACY_STORAGE_PREFIX}${logical}`);
                    if (currentLocal !== nextValue) {
                        safeLocalStorage.setItem(fullKey(logical), nextValue);
                        scheduleNotify(logical);
                    }
                }
            });
        }
        catch (e) {
            console.warn("Failed to hydrate settings from sync storage:", e);
        }
        finally {
            activeHydrationMutations.delete(localChangesDuringHydration);
        }
    },
    startExternalSyncObserver(): void {
        if (syncObserverStarted)
            return;
        const onChanged = getOnChanged();
        if (!onChanged)
            return;
        const area = getSyncArea();
        if (!area)
            return;
        syncObserverStarted = true;
        const handler = (changes: Record<string, {
            newValue?: unknown;
            oldValue?: unknown;
        }>, areaName: string) => {
            if (areaName !== "sync" || !settings.isSyncEnabled())
                return;
            void withSyncLock(async () => {
                if (!settings.isSyncEnabled())
                    return;
                const unsyncedKeys = readUnsyncedKeys();
                for (const [key, change] of Object.entries(changes)) {
                    if (consumeOwnWrite(key))
                        continue;
                    const logical = logicalKey(key);
                    if (!logical || !SYNC_KEYS.has(logical))
                        continue;
                    if (key.startsWith(LEGACY_STORAGE_PREFIX) && Object.prototype.hasOwnProperty.call(changes, fullKey(logical)))
                        continue;
                    if (unsyncedKeys.has(logical))
                        continue;
                    if (change.newValue === undefined) {
                        safeLocalStorage.removeItem(fullKey(logical));
                        safeLocalStorage.removeItem(`${LEGACY_STORAGE_PREFIX}${logical}`);
                    }
                    else {
                        const nextValue = String(change.newValue);
                        safeLocalStorage.removeItem(`${LEGACY_STORAGE_PREFIX}${logical}`);
                        if (safeLocalStorage.getItem(fullKey(logical)) !== nextValue)
                            safeLocalStorage.setItem(fullKey(logical), nextValue);
                    }
                    scheduleNotify(logical);
                }
            }).catch((error) => console.warn("Failed to apply synced settings:", error));
        };
        onChanged.addListener(handler);
    },
};
