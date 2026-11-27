import { settings, STORAGE_PREFIX, LEGACY_STORAGE_PREFIX } from "./settings";
import { SETTINGS_SCHEMA } from "./settingsSchema";
import { clearBackgroundBlob, getBackgroundBlob } from "./backgroundDb";
import { siteConfig } from "@/config/site";
import type { Quicklink } from "./quicklinks";
import { isValidHexColor, sanitizeHttpUrl, sanitizeUrl } from "./url";

export interface SettingsBackup {
    app: string;
    version: string;
    timestamp: string;
    settings: Record<string, string>;
}

const MAX_BACKUP_BYTES = 1_048_576;

// Sync consent and first-run onboarding state are device-local. Derived colors, cycle timestamps, and daily wallpaper cache are regenerated.
const BACKUP_KEYS = new Set(Object.keys(SETTINGS_SCHEMA).filter((key) =>
    key !== "settings-sync" && key !== "auto-accent-color" && key !== "bg-bing-cache" && key !== "bg-cycle-last" && key !== "onboarding-completed"));

function isQuicklink(value: unknown): value is Quicklink {
    if (typeof value !== "object" || value === null || Array.isArray(value))
        return false;
    const link = value as Record<string, unknown>;
    return typeof link.id === "string" &&
        typeof link.title === "string" &&
        typeof link.url === "string" &&
        sanitizeUrl(link.url, { allowHash: true, allowRelative: true }) !== null &&
        (link.iconType === undefined || link.iconType === "auto" || link.iconType === "emoji" || link.iconType === "text") &&
        (link.customIcon === undefined || typeof link.customIcon === "string");
}

function hasValidQuicklinks(raw: string): boolean {
    try {
        const value: unknown = JSON.parse(raw);
        return Array.isArray(value) && value.every(isQuicklink);
    }
    catch {
        return false;
    }
}

function validateImportedSetting(key: string, val: string): string | null {
    if (key === "quicklinks") {
        if (!hasValidQuicklinks(val)) {
            return "Invalid Quicklinks in backup: expected a JSON array of shortcuts with string id, title, and valid url fields.";
        }
        return null;
    }
    if (key === "custom-engines") {
        try {
            const parsed: unknown = JSON.parse(val);
            if (!Array.isArray(parsed) || !parsed.every((e) => typeof e === "object" && e !== null && typeof (e as { id?: unknown }).id === "string" && typeof (e as { name?: unknown }).name === "string" && typeof (e as { url?: unknown }).url === "string" && sanitizeHttpUrl((e as { url: string }).url, false) !== null)) {
                return "Invalid custom search engines in backup.";
            }
        }
        catch {
            return "Invalid custom search engines JSON in backup.";
        }
        return null;
    }
    if (key === "custom-bangs") {
        try {
            const parsed: unknown = JSON.parse(val);
            if (!Array.isArray(parsed) || !parsed.every((b) => typeof b === "object" && b !== null && typeof (b as { id?: unknown }).id === "string" && typeof (b as { bang?: unknown }).bang === "string" && typeof (b as { name?: unknown }).name === "string" && typeof (b as { url?: unknown }).url === "string" && sanitizeHttpUrl((b as { url: string }).url, false) !== null)) {
                return "Invalid custom bangs in backup.";
            }
        }
        catch {
            return "Invalid custom bangs JSON in backup.";
        }
        return null;
    }
    if (key === "bg-url-link" && val !== "" && sanitizeHttpUrl(val, false) === null) {
        return "Invalid wallpaper URL in backup.";
    }
    if (key === "bg-curated-url" && val !== "" && sanitizeUrl(val, { allowRelative: true }) === null) {
        return "Invalid curated wallpaper URL in backup.";
    }
    if (key === "bg-curated-credits" && val !== "") {
        try {
            const parsed = JSON.parse(val) as { name?: unknown; url?: unknown };
            if (!parsed || typeof parsed !== "object" || typeof parsed.name !== "string" || (parsed.url !== undefined && parsed.url !== "" && (typeof parsed.url !== "string" || sanitizeHttpUrl(parsed.url, false) === null))) {
                return "Invalid curated wallpaper credits in backup.";
            }
        }
        catch {
            return "Invalid curated wallpaper credits in backup.";
        }
    }
    if (key === "bg-cycle-mode" && val !== "" && val !== "off" && val !== "new-tab" && val !== "hourly" && val !== "daily") {
        return "Invalid wallpaper cycle mode in backup.";
    }
    if (key === "bg-cycle-order" && val !== "" && val !== "sequential" && val !== "shuffle") {
        return "Invalid wallpaper cycle order in backup.";
    }
    if (key === "custom-mail-url" && val !== "" && sanitizeUrl(val, { allowMailto: true, defaultHttps: true }) === null) {
        return "Invalid custom mail URL in backup.";
    }
    if ((key === "custom-accent" || key === "search-bar-custom-color") && val !== "" && !isValidHexColor(val)) {
        return "Invalid color hex code in backup.";
    }
    if (key === "deleted-engines" || key === "deleted-bangs") {
        try {
            const parsed: unknown = JSON.parse(val);
            if (!Array.isArray(parsed) || !parsed.every((v) => typeof v === "string")) {
                return "Invalid list setting in backup.";
            }
        }
        catch {
            return "Invalid list setting in backup.";
        }
    }
    return null;
}

export function getExportData(): SettingsBackup {
    const settingsMap: Record<string, string> = {};
    BACKUP_KEYS.forEach((key) => {
        const val = settings.get(key);
        if (val !== "") {
            settingsMap[key] = val;
        }
    });
    return {
        app: "atrium",
        version: siteConfig.version,
        timestamp: new Date().toISOString(),
        settings: settingsMap,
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
        const parsed = JSON.parse(jsonString);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            return { success: false, importedCount: 0, error: "Invalid backup file format." };
        }
        const payload = parsed.settings || parsed;
        if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
            return { success: false, importedCount: 0, error: "No settings found in file." };
        }
        const imported = new Map<string, string>();
        for (const [rawKey, val] of Object.entries(payload)) {
            const logicalKey = rawKey.startsWith(STORAGE_PREFIX)
                ? rawKey.slice(STORAGE_PREFIX.length)
                : rawKey.startsWith(LEGACY_STORAGE_PREFIX)
                    ? rawKey.slice(LEGACY_STORAGE_PREFIX.length)
                    : rawKey;
            if (!BACKUP_KEYS.has(logicalKey))
                continue;
            if (typeof val !== "string") {
                if (logicalKey === "quicklinks")
                    return { success: false, importedCount: 0, error: "Invalid Quicklinks in backup: expected a JSON string containing an array of shortcuts." };
                continue;
            }
            const validationError = validateImportedSetting(logicalKey, val);
            if (validationError) {
                return { success: false, importedCount: 0, error: validationError };
            }
            imported.set(logicalKey, val);
        }
        if (imported.size === 0) {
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
