import { settings, STORAGE_PREFIX, LEGACY_STORAGE_PREFIX } from "./settings";
import { SETTINGS_SCHEMA, type SettingsKey } from "./settingsSchema";
import { clearBackgroundBlob, getBackgroundBlob } from "./backgroundDb";
import { siteConfig } from "@/config/site";
import { CUSTOM_BANGS_MAX, CUSTOM_ENGINE_MAX } from "@/settings/types";
import type { Quicklink } from "./quicklinks";
import { isValidHexColor, sanitizeHttpUrl, sanitizeUrl } from "./url";

export const BACKUP_FORMAT_VERSION = 2;

export interface SettingsBackup {
    app: string;
    version: string;
    formatVersion: number;
    timestamp: string;
    settings: Record<string, string>;
    unset: string[];
}

const MAX_BACKUP_BYTES = 1_048_576;
const QUICKLINKS_MAX = 12;

type ExcludedBackupKey =
    | "settings-sync"
    | "auto-accent-color"
    | "bg-bing-cache"
    | "bg-cycle-last"
    | "onboarding-completed";

type BackupKey = Exclude<SettingsKey, ExcludedBackupKey>;

// Sync consent and first-run onboarding state are device-local. Derived colors, cycle timestamps, and daily wallpaper cache are regenerated.
const BACKUP_KEYS = new Set(Object.keys(SETTINGS_SCHEMA).filter((key) =>
    key !== "settings-sync" && key !== "auto-accent-color" && key !== "bg-bing-cache" && key !== "bg-cycle-last" && key !== "onboarding-completed"));

function stripKeyPrefix(rawKey: string): string {
    if (rawKey.startsWith(STORAGE_PREFIX))
        return rawKey.slice(STORAGE_PREFIX.length);
    if (rawKey.startsWith(LEGACY_STORAGE_PREFIX))
        return rawKey.slice(LEGACY_STORAGE_PREFIX.length);
    return rawKey;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function enumValidator(label: string, allowed: readonly string[]): (val: string) => string | null {
    const allowedSet = new Set(allowed);
    return (val) => (allowedSet.has(val)
        ? null
        : `Invalid ${label} in backup: expected one of ${allowed.join(", ")}.`);
}

function booleanValidator(label: string): (val: string) => string | null {
    return (val) => (val === "true" || val === "false"
        ? null
        : `Invalid ${label} in backup: expected "true" or "false".`);
}

function intRangeValidator(label: string, min: number, max: number): (val: string) => string | null {
    return (val) => {
        if (!/^-?\d+$/.test(val.trim())) {
            return `Invalid ${label} in backup: expected an integer between ${min} and ${max}.`;
        }
        const parsed = Number.parseInt(val.trim(), 10);
        if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
            return `Invalid ${label} in backup: expected an integer between ${min} and ${max}.`;
        }
        return null;
    };
}

function hexColorValidator(label: string): (val: string) => string | null {
    return (val) => (isValidHexColor(val)
        ? null
        : `Invalid ${label} hex color in backup.`);
}

function stringListValidator(label: string): (val: string) => string | null {
    return (val) => {
        try {
            const parsed: unknown = JSON.parse(val);
            if (!Array.isArray(parsed) || !parsed.every((v) => typeof v === "string")) {
                return `Invalid ${label} in backup: expected a JSON array of strings.`;
            }
            return null;
        }
        catch {
            return `Invalid ${label} JSON in backup.`;
        }
    };
}

function isQuicklink(value: unknown): value is Quicklink {
    if (!isPlainObject(value))
        return false;
    return typeof value.id === "string" &&
        value.id.trim().length > 0 &&
        typeof value.title === "string" &&
        typeof value.url === "string" &&
        sanitizeUrl(value.url, { allowHash: true, allowRelative: true }) !== null &&
        (value.iconType === undefined || value.iconType === "auto" || value.iconType === "emoji" || value.iconType === "text") &&
        (value.customIcon === undefined || typeof value.customIcon === "string");
}

function validateQuicklinksSetting(val: string): string | null {
    let parsed: unknown;
    try {
        parsed = JSON.parse(val);
    }
    catch {
        return "Invalid Quicklinks in backup: expected a JSON array of shortcuts with string id, title, and valid url fields.";
    }
    if (!Array.isArray(parsed)) {
        return "Invalid Quicklinks in backup: expected a JSON array of shortcuts with string id, title, and valid url fields.";
    }
    if (parsed.length > QUICKLINKS_MAX) {
        return `Invalid Quicklinks in backup: at most ${QUICKLINKS_MAX} shortcuts are allowed.`;
    }
    const seenIds = new Set<string>();
    for (const entry of parsed) {
        if (!isQuicklink(entry)) {
            return "Invalid Quicklinks in backup: expected a JSON array of shortcuts with string id, title, and valid url fields.";
        }
        if (seenIds.has(entry.id)) {
            return `Invalid Quicklinks in backup: duplicate shortcut id "${entry.id}".`;
        }
        seenIds.add(entry.id);
    }
    return null;
}

function validateCustomEnginesSetting(val: string): string | null {
    let parsed: unknown;
    try {
        parsed = JSON.parse(val);
    }
    catch {
        return "Invalid custom search engines JSON in backup.";
    }
    if (!Array.isArray(parsed)) {
        return "Invalid custom search engines in backup.";
    }
    if (parsed.length > CUSTOM_ENGINE_MAX) {
        return `Invalid custom search engines in backup: at most ${CUSTOM_ENGINE_MAX} entries are allowed.`;
    }
    const seenIds = new Set<string>();
    for (const entry of parsed) {
        if (!isPlainObject(entry) ||
            typeof entry.id !== "string" ||
            entry.id.trim().length === 0 ||
            typeof entry.name !== "string" ||
            typeof entry.url !== "string" ||
            sanitizeHttpUrl(entry.url, false) === null ||
            (entry.domain !== undefined && typeof entry.domain !== "string")) {
            return "Invalid custom search engines in backup.";
        }
        if (seenIds.has(entry.id)) {
            return `Invalid custom search engines in backup: duplicate id "${entry.id}".`;
        }
        seenIds.add(entry.id);
    }
    return null;
}

function validateCustomBangsSetting(val: string): string | null {
    let parsed: unknown;
    try {
        parsed = JSON.parse(val);
    }
    catch {
        return "Invalid custom bangs JSON in backup.";
    }
    if (!Array.isArray(parsed)) {
        return "Invalid custom bangs in backup.";
    }
    if (parsed.length > CUSTOM_BANGS_MAX) {
        return `Invalid custom bangs in backup: at most ${CUSTOM_BANGS_MAX} entries are allowed.`;
    }
    const seenIds = new Set<string>();
    for (const entry of parsed) {
        if (!isPlainObject(entry) ||
            typeof entry.id !== "string" ||
            entry.id.trim().length === 0 ||
            typeof entry.bang !== "string" ||
            entry.bang.trim().length === 0 ||
            /\s/.test(entry.bang.trim()) ||
            typeof entry.name !== "string" ||
            typeof entry.url !== "string" ||
            sanitizeHttpUrl(entry.url, false) === null ||
            (entry.domain !== undefined && typeof entry.domain !== "string")) {
            return "Invalid custom bangs in backup.";
        }
        if (seenIds.has(entry.id)) {
            return `Invalid custom bangs in backup: duplicate id "${entry.id}".`;
        }
        seenIds.add(entry.id);
    }
    return null;
}

function validateManualLocationSetting(val: string): string | null {
    let parsed: unknown;
    try {
        parsed = JSON.parse(val);
    }
    catch {
        return "Invalid weather location in backup: malformed JSON.";
    }
    if (!isPlainObject(parsed) ||
        typeof parsed.name !== "string" ||
        parsed.name.trim().length === 0 ||
        typeof parsed.lat !== "number" ||
        typeof parsed.lon !== "number" ||
        !Number.isFinite(parsed.lat) ||
        !Number.isFinite(parsed.lon) ||
        parsed.lat < -90 ||
        parsed.lat > 90 ||
        parsed.lon < -180 ||
        parsed.lon > 180) {
        return "Invalid weather location in backup: expected city JSON with name, lat, and lon.";
    }
    return null;
}

const SETTING_VALIDATORS: Record<BackupKey, (val: string) => string | null> = {
    theme: enumValidator("theme", ["dark"]),
    accent: enumValidator("accent", ["sage", "violet", "amber", "rose", "cyan", "custom", "auto", "slate"]),
    "custom-accent": hexColorValidator("custom accent"),
    "settings-glow": booleanValidator("ambient glow"),
    "settings-perf": booleanValidator("reduced motion"),
    "settings-weather": booleanValidator("weather toggle"),
    "settings-weather-forecast": booleanValidator("weather forecast toggle"),
    "settings-weather-aqi": booleanValidator("weather AQI toggle"),
    "weather-mode": enumValidator("weather mode", ["auto", "manual"]),
    "weather-manual-location": validateManualLocationSetting,
    "temp-unit": enumValidator("temperature unit", ["celsius", "fahrenheit"]),
    "settings-quicklinks": booleanValidator("shortcuts toggle"),
    "settings-quicklinks-style": enumValidator("shortcuts style", ["pills", "dock", "grid", "capsule", "mono", "tile", "icon"]),
    "settings-quicklinks-shape": enumValidator("shortcuts shape", ["pill", "rounded", "sharp"]),
    "settings-quicklinks-keycaps": booleanValidator("shortcut keycaps toggle"),
    "settings-quicklinks-labels": booleanValidator("shortcut labels toggle"),
    "settings-quicklinks-add-button": booleanValidator("shortcut add button toggle"),
    quicklinks: validateQuicklinksSetting,
    username: () => null,
    "settings-greeting": booleanValidator("greeting toggle"),
    "settings-greeting-mode": enumValidator("greeting mode", ["both", "greeting", "quote"]),
    "greeting-gradient-start": enumValidator("greeting gradient start", ["left", "right", "top", "bottom"]),
    "greeting-gradient-stop": intRangeValidator("greeting gradient stop", 0, 85),
    "settings-show-mail": booleanValidator("mail shortcut toggle"),
    "mail-service": enumValidator("mail service", ["gmail", "outlook", "yahoo", "proton", "icloud", "fastmail", "custom"]),
    "mail-style": enumValidator("mail style", ["pill", "icon", "glass"]),
    "mail-label-mode": enumValidator("mail label mode", ["generic", "provider"]),
    "custom-mail-url": (val) => (val === "" || sanitizeUrl(val, { allowMailto: true, defaultHttps: true }) !== null
        ? null
        : "Invalid custom mail URL in backup."),
    "bg-type": enumValidator("wallpaper type", ["default", "curated", "upload", "url", "bing"]),
    "bg-curated-url": (val) => (val === "" || sanitizeUrl(val, { allowRelative: true }) !== null
        ? null
        : "Invalid curated wallpaper URL in backup."),
    "bg-curated-credits": (val) => {
        if (val === "")
            return null;
        try {
            const parsed: unknown = JSON.parse(val);
            if (!isPlainObject(parsed) ||
                typeof parsed.name !== "string" ||
                (parsed.url !== undefined && parsed.url !== "" && (typeof parsed.url !== "string" || sanitizeHttpUrl(parsed.url, false) === null))) {
                return "Invalid curated wallpaper credits in backup.";
            }
            return null;
        }
        catch {
            return "Invalid curated wallpaper credits in backup.";
        }
    },
    "bg-cycle-mode": enumValidator("wallpaper cycle mode", ["off", "new-tab", "hourly", "daily"]),
    "bg-cycle-order": enumValidator("wallpaper cycle order", ["sequential", "shuffle"]),
    "bg-url-link": (val) => (val === "" || sanitizeHttpUrl(val, false) !== null
        ? null
        : "Invalid wallpaper URL in backup."),
    "bg-opacity": intRangeValidator("wallpaper opacity", 10, 100),
    "bg-blur": intRangeValidator("wallpaper blur", 0, 20),
    "bg-dim": intRangeValidator("wallpaper dim", 0, 90),
    "bg-dim-touched": booleanValidator("wallpaper dim touched flag"),
    "settings-bg-readability": booleanValidator("wallpaper readability toggle"),
    "search-engine-id": (val) => (val.trim().length > 0 ? null : "Invalid search engine ID in backup."),
    "settings-search-new-tab": booleanValidator("search new tab toggle"),
    "settings-search-autofocus": booleanValidator("search autofocus toggle"),
    "search-bar-shape": enumValidator("search bar shape", ["pill", "rounded", "sharp"]),
    "search-bar-style": enumValidator("search bar style", ["glass", "solid"]),
    "search-bar-color": enumValidator("search bar color", ["default", "accent", "sage", "violet", "amber", "rose", "cyan", "custom"]),
    "search-bar-custom-color": hexColorValidator("search bar custom color"),
    "custom-engines": validateCustomEnginesSetting,
    "custom-bangs": validateCustomBangsSetting,
    "deleted-engines": stringListValidator("deleted engines"),
    "deleted-bangs": stringListValidator("deleted bangs"),
};

export function validateImportedSetting(key: string, val: string): string | null {
    if (!BACKUP_KEYS.has(key)) {
        return `Unrecognized setting "${key}" in backup.`;
    }
    const validator = SETTING_VALIDATORS[key as BackupKey];
    return validator(val);
}

export function getExportData(): SettingsBackup {
    const settingsMap: Record<string, string> = {};
    const unset: string[] = [];
    const sortedKeys = Array.from(BACKUP_KEYS).sort();
    sortedKeys.forEach((key) => {
        const val = settings.get(key);
        if (val !== "") {
            settingsMap[key] = val;
        }
        else {
            unset.push(key);
        }
    });
    return {
        app: "atrium",
        version: siteConfig.version,
        formatVersion: BACKUP_FORMAT_VERSION,
        timestamp: new Date().toISOString(),
        settings: settingsMap,
        unset,
    };
}

export function exportSettingsToFile(): boolean {
    if (typeof window === "undefined")
        return false;
    try {
        const data = getExportData();
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const dateStr = new Date().toISOString().split("T")[0];
        const filename = `atrium-backup-${dateStr}.json`;
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return true;
    }
    catch (err) {
        console.error("Failed to export settings:", err);
        return false;
    }
}

export interface ImportResult {
    success: boolean;
    importedCount: number;
    error?: string;
    warning?: string;
}

export async function importSettingsFromJson(jsonString: string): Promise<ImportResult> {
    try {
        if (jsonString.length > MAX_BACKUP_BYTES) {
            return { success: false, importedCount: 0, error: "Backup file is too large (max 1 MB)." };
        }
        const parsed: unknown = JSON.parse(jsonString);
        if (!isPlainObject(parsed)) {
            return { success: false, importedCount: 0, error: "Invalid backup file format." };
        }
        const hasFormatVersion = Object.prototype.hasOwnProperty.call(parsed, "formatVersion");
        if (hasFormatVersion && parsed.formatVersion !== 1 && parsed.formatVersion !== BACKUP_FORMAT_VERSION) {
            return { success: false, importedCount: 0, error: "Unsupported backup format version." };
        }
        const isFullSnapshot = parsed.formatVersion === BACKUP_FORMAT_VERSION;
        const hasSettingsProp = Object.prototype.hasOwnProperty.call(parsed, "settings");
        const payload = hasSettingsProp ? parsed.settings : parsed;
        if (isFullSnapshot && (!hasSettingsProp || !isPlainObject(payload) || !Array.isArray(parsed.unset))) {
            return { success: false, importedCount: 0, error: "Invalid backup format: expected settings object and unset list." };
        }
        if (!isPlainObject(payload)) {
            return { success: false, importedCount: 0, error: "No settings found in file." };
        }

        const unsetKeys = new Set<string>();
        if (isFullSnapshot && Array.isArray(parsed.unset)) {
            for (const rawKey of parsed.unset) {
                if (typeof rawKey !== "string") {
                    return { success: false, importedCount: 0, error: "Invalid unset key list in backup." };
                }
                const logicalKey = stripKeyPrefix(rawKey);
                if (BACKUP_KEYS.has(logicalKey)) {
                    unsetKeys.add(logicalKey);
                }
            }
        }

        const imported = new Map<string, string>();
        for (const [rawKey, val] of Object.entries(payload)) {
            const logicalKey = stripKeyPrefix(rawKey);
            if (!BACKUP_KEYS.has(logicalKey))
                continue;
            if (typeof val !== "string") {
                if (logicalKey === "quicklinks")
                    return { success: false, importedCount: 0, error: "Invalid Quicklinks in backup: expected a JSON string containing an array of shortcuts." };
                return { success: false, importedCount: 0, error: `Invalid value for "${logicalKey}" in backup: expected a string.` };
            }
            const validationError = validateImportedSetting(logicalKey, val);
            if (validationError) {
                return { success: false, importedCount: 0, error: validationError };
            }
            imported.set(logicalKey, val);
        }

        if (isFullSnapshot) {
            for (const key of unsetKeys) {
                if (imported.has(key)) {
                    return { success: false, importedCount: 0, error: `Backup conflict: "${key}" cannot be both set and unset.` };
                }
            }
        }

        if (imported.size === 0 && unsetKeys.size === 0) {
            return { success: false, importedCount: 0, error: "No recognized Atrium settings found in backup." };
        }
        let warning: string | undefined;
        if (imported.get("bg-type") === "upload" && !await getBackgroundBlob()) {
            imported.set("bg-type", SETTINGS_SCHEMA["bg-type"].default);
            warning = "This backup refers to an uploaded wallpaper. No local upload was available, so Atrium selected the default background.";
        }
        let count = 0;
        for (const [key, value] of imported) {
            if (!settings.set(key, value))
                return { success: false, importedCount: count, error: "Could not save the remaining settings. Check browser storage and try again." };
            count++;
        }
        for (const key of unsetKeys) {
            const hadValue = settings.get(key) !== "";
            settings.remove(key);
            if (key === "deleted-engines" && settings.get("disabled-engines") !== "") {
                settings.remove("disabled-engines");
                count++;
            }
            else if (hadValue) {
                count++;
            }
        }
        return { success: true, importedCount: count, warning };
    }
    catch (e) {
        return {
            success: false,
            importedCount: 0,
            error: e instanceof Error ? e.message : "Failed to parse backup JSON.",
        };
    }
}

export async function resetAllSettings(): Promise<void> {
    await settings.resetUserSettings();
    try {
        await clearBackgroundBlob();
    }
    catch {
        throw new Error("Settings were reset and sync is off, but Atrium could not remove the uploaded wallpaper. Try resetting again.");
    }
}
