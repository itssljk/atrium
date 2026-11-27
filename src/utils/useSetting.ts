import { useCallback, useSyncExternalStore } from "react";
import { settings } from "./settings";
import { SETTINGS_SCHEMA, type SettingsKey, type SettingsValues } from "./settingsSchema";

const keyListeners = new Map<string, Set<() => void>>();
const snapshotCache = new Map<SettingsKey, { raw: string; value: unknown }>();
let subscribed = false;

function ensureStoreSubscription(): void {
    if (subscribed)
        return;
    subscribed = true;
    settings.subscribe((changedKey) => {
        const set = keyListeners.get(changedKey);
        if (!set)
            return;
        set.forEach((listener) => listener());
    });
}

function getCachedSnapshot<K extends SettingsKey>(key: K): SettingsValues[K] {
    const raw = settings.get(key);
    const cached = snapshotCache.get(key);
    if (cached && cached.raw === raw) {
        return cached.value as SettingsValues[K];
    }
    const value = settings.getValue(key);
    snapshotCache.set(key, { raw, value });
    return value;
}

export function useSetting<K extends SettingsKey>(key: K) {
    ensureStoreSubscription();
    const subscribe = useCallback((onChange: () => void) => {
        let set = keyListeners.get(key);
        if (!set) {
            set = new Set();
            keyListeners.set(key, set);
        }
        set.add(onChange);
        return () => {
            set?.delete(onChange);
            if (set && set.size === 0) {
                keyListeners.delete(key);
            }
        };
    }, [key]);
    const getSnapshot = useCallback(() => getCachedSnapshot(key), [key]);
    const getServerSnapshot = useCallback(() => SETTINGS_SCHEMA[key].default as SettingsValues[K], [key]);
    const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    const setValue = useCallback((next: SettingsValues[K]) => settings.setValue(key, next), [key]);
    return [value, setValue] as const;
}
