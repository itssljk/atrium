import {
    ALL_CURATED_BACKGROUNDS,
    ASCII_BACKGROUNDS,
    HALFTONE_BACKGROUNDS,
    getNextCycledWallpaper,
    isAsciiWallpaperUrl,
    isHalftoneWallpaperUrl,
    type CuratedBackground,
} from "./backgrounds";
import { settings } from "./settings";
import type { BgCycleOrder } from "./settingsSchema";
import { sanitizeHttpUrl } from "./url";

const HOURLY_CYCLE_MS = 60 * 60 * 1000;
const DAILY_CYCLE_MS = 24 * 60 * 60 * 1000;

export type WallpaperCyclePool = "all" | "ascii" | "halftone" | "auto";

// Prevent React StrictMode double-mounts in development from advancing twice per page load.
let hasCycledThisPageLoad = false;

export function resetAutoCycleSession(): void {
    hasCycledThisPageLoad = false;
}

export function resolveCyclePool(
    currentUrl: string,
    pool: WallpaperCyclePool = "auto",
): readonly CuratedBackground[] {
    if (pool === "all")
        return ALL_CURATED_BACKGROUNDS;
    if (pool === "halftone")
        return HALFTONE_BACKGROUNDS;
    if (pool === "ascii")
        return ASCII_BACKGROUNDS;
    if (currentUrl && isHalftoneWallpaperUrl(currentUrl))
        return HALFTONE_BACKGROUNDS;
    if (currentUrl && isAsciiWallpaperUrl(currentUrl))
        return ASCII_BACKGROUNDS;
    return ALL_CURATED_BACKGROUNDS;
}

export function applyCuratedWallpaper(bg: CuratedBackground, now = Date.now()): void {
    const safeProfileUrl = sanitizeHttpUrl(bg.profileUrl, false) ?? "";
    const credits = JSON.stringify({ name: bg.photographer, url: safeProfileUrl });
    settings.set("bg-curated-url", bg.url);
    settings.set("bg-curated-credits", credits);
    settings.set("bg-type", "curated");
    settings.set("bg-cycle-last", String(now));
}

export function cycleActiveWallpaper(
    options: {
        direction?: 1 | -1 | "random";
        order?: BgCycleOrder;
        pool?: WallpaperCyclePool;
        now?: number;
    } = {},
): CuratedBackground {
    const currentUrl = settings.getValue("bg-curated-url");
    const order = options.order ?? settings.getValue("bg-cycle-order");
    const targetPool = resolveCyclePool(currentUrl, options.pool ?? "auto");
    const next = getNextCycledWallpaper(currentUrl, {
        direction: options.direction ?? 1,
        order,
        pool: targetPool,
    });
    applyCuratedWallpaper(next, options.now ?? Date.now());
    return next;
}

export function maybeRunAutoCycle(now = Date.now()): boolean {
    if (typeof window === "undefined")
        return false;

    const mode = settings.getValue("bg-cycle-mode");
    if (mode === "off")
        return false;

    const bgType = settings.getValue("bg-type");
    if (bgType !== "curated")
        return false;

    const order = settings.getValue("bg-cycle-order");

    if (mode === "new-tab") {
        if (hasCycledThisPageLoad)
            return false;
        hasCycledThisPageLoad = true;
        cycleActiveWallpaper({
            direction: order === "shuffle" ? "random" : 1,
            order,
            pool: "auto",
            now,
        });
        return true;
    }

    const intervalMs = mode === "hourly" ? HOURLY_CYCLE_MS : DAILY_CYCLE_MS;
    const rawLast = settings.get("bg-cycle-last");
    const lastTs = rawLast ? Number(rawLast) : NaN;

    if (!Number.isFinite(lastTs)) {
        settings.set("bg-cycle-last", String(now));
        return false;
    }

    if (now - lastTs >= intervalMs) {
        cycleActiveWallpaper({
            direction: order === "shuffle" ? "random" : 1,
            order,
            pool: "auto",
            now,
        });
        return true;
    }

    return false;
}
