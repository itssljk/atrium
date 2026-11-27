import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    ALIM_DESIGNER_CREDIT,
    ASCII_BACKGROUNDS,
    getNextCycledWallpaper,
    isAsciiWallpaperUrl,
} from "./backgrounds";
import { extractAccentFromImage } from "./colorExtractor";
import { settings } from "./settings";
import {
    applyCuratedWallpaper,
    cycleActiveWallpaper,
    maybeRunAutoCycle,
    resetAutoCycleSession,
} from "./wallpaperCycle";

const ROOT_DIR = path.resolve(import.meta.dirname, "../..");

describe("ASCII art wallpapers catalog", () => {
    it("ships all 40 wallpapers and thumbnails on disk with unique ids, names, and creator credits", () => {
        expect(ASCII_BACKGROUNDS).toHaveLength(40);
        const ids = new Set(ASCII_BACKGROUNDS.map((bg) => bg.id));
        const names = new Set(ASCII_BACKGROUNDS.map((bg) => bg.name));
        const urls = new Set(ASCII_BACKGROUNDS.map((bg) => bg.url));

        expect(ids.size).toBe(40);
        expect(names.size).toBe(40);
        expect(urls.size).toBe(40);

        for (const bg of ASCII_BACKGROUNDS) {
            expect(bg.photographer).toBe(ALIM_DESIGNER_CREDIT.name);
            expect(bg.profileUrl).toBe(ALIM_DESIGNER_CREDIT.websiteUrl);
            expect(isAsciiWallpaperUrl(bg.url)).toBe(true);

            const fullPath = path.join(ROOT_DIR, "public", bg.url.replace(/^\//, ""));
            const thumbPath = path.join(ROOT_DIR, "public", bg.thumbnail.replace(/^\//, ""));
            expect(fs.existsSync(fullPath), `missing ${fullPath}`).toBe(true);
            expect(fs.existsSync(thumbPath), `missing ${thumbPath}`).toBe(true);
        }
    });

    it("resolves extracted accents immediately for ASCII wallpapers", async () => {
        const accent = await extractAccentFromImage(ASCII_BACKGROUNDS[0].url);
        expect(accent.dark).toMatch(/^#[0-9a-f]{6}$/i);
    });
});

describe("wallpaper cycling", () => {
    beforeEach(() => {
        localStorage.clear();
        resetAutoCycleSession();
    });

    afterEach(() => {
        resetAutoCycleSession();
        localStorage.clear();
        vi.restoreAllMocks();
    });

    it("steps sequentially forward and backward with wrap-around", () => {
        const first = ASCII_BACKGROUNDS[0];
        const second = ASCII_BACKGROUNDS[1];
        const last = ASCII_BACKGROUNDS[ASCII_BACKGROUNDS.length - 1];

        expect(getNextCycledWallpaper(first.url, { direction: 1, pool: ASCII_BACKGROUNDS }).id).toBe(second.id);
        expect(getNextCycledWallpaper(last.url, { direction: 1, pool: ASCII_BACKGROUNDS }).id).toBe(first.id);
        expect(getNextCycledWallpaper(first.url, { direction: -1, pool: ASCII_BACKGROUNDS }).id).toBe(last.id);
    });

    it("never repeats the active wallpaper when shuffling", () => {
        vi.spyOn(Math, "random").mockReturnValue(0);
        const first = ASCII_BACKGROUNDS[0];
        const next = getNextCycledWallpaper(first.url, {
            direction: "random",
            order: "shuffle",
            pool: ASCII_BACKGROUNDS,
        });
        expect(next.url).not.toBe(first.url);
    });

    it("cycles active wallpaper and writes sanitized credits", () => {
        applyCuratedWallpaper(ASCII_BACKGROUNDS[0], 1000);
        const next = cycleActiveWallpaper({ direction: 1, pool: "ascii", now: 2000 });
        expect(next.id).toBe(ASCII_BACKGROUNDS[1].id);
        expect(settings.get("bg-type")).toBe("curated");
        expect(settings.get("bg-curated-url")).toBe(ASCII_BACKGROUNDS[1].url);
        expect(settings.get("bg-cycle-last")).toBe("2000");
        expect(JSON.parse(settings.get("bg-curated-credits"))).toEqual({
            name: ALIM_DESIGNER_CREDIT.name,
            url: ALIM_DESIGNER_CREDIT.websiteUrl,
        });
    });

    it("auto-cycles once per tab in new-tab mode and respects hourly/daily intervals", () => {
        applyCuratedWallpaper(ASCII_BACKGROUNDS[0], 1000);
        settings.set("bg-cycle-mode", "new-tab");

        expect(maybeRunAutoCycle(2000)).toBe(true);
        expect(settings.get("bg-curated-url")).toBe(ASCII_BACKGROUNDS[1].url);
        // Second call in same page load (e.g. React StrictMode) must not double-advance.
        expect(maybeRunAutoCycle(2005)).toBe(false);
        expect(settings.get("bg-curated-url")).toBe(ASCII_BACKGROUNDS[1].url);

        settings.set("bg-cycle-mode", "hourly");
        settings.set("bg-cycle-last", "10000");
        expect(maybeRunAutoCycle(10000 + 60 * 1000)).toBe(false);
        expect(maybeRunAutoCycle(10000 + 60 * 60 * 1000)).toBe(true);
        expect(settings.get("bg-curated-url")).toBe(ASCII_BACKGROUNDS[2].url);

        settings.set("bg-cycle-mode", "daily");
        settings.set("bg-cycle-last", "10000");
        expect(maybeRunAutoCycle(10000 + 12 * 60 * 60 * 1000)).toBe(false);
        expect(maybeRunAutoCycle(10000 + 24 * 60 * 60 * 1000)).toBe(true);
        expect(settings.get("bg-curated-url")).toBe(ASCII_BACKGROUNDS[3].url);
    });

    it("does not override non-curated background sources during auto-cycle", () => {
        settings.set("bg-type", "upload");
        settings.set("bg-cycle-mode", "new-tab");
        expect(maybeRunAutoCycle(5000)).toBe(false);
        expect(settings.get("bg-type")).toBe("upload");
    });
});
