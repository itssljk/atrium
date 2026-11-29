import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    ALIM_DESIGNER_CREDIT,
    ALL_CURATED_BACKGROUNDS,
    ASCII_BACKGROUNDS,
    HALFTONE_BACKGROUNDS,
    getNextCycledWallpaper,
    isArtistWallpaperUrl,
    isAsciiWallpaperUrl,
    isHalftoneWallpaperUrl,
    resolveCuratedWallpaperUrl,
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

describe("ASCII & Halftone art wallpapers catalog", () => {
    it("hosts only Alim Joldaspayev's 40 ASCII and 20 Halftone wallpapers and thumbnails on imgbox without local wallpaper assets", () => {
        expect(ASCII_BACKGROUNDS).toHaveLength(40);
        expect(HALFTONE_BACKGROUNDS).toHaveLength(20);
        expect(ALL_CURATED_BACKGROUNDS).toHaveLength(60);

        const ids = new Set(ALL_CURATED_BACKGROUNDS.map((bg) => bg.id));
        const names = new Set(ALL_CURATED_BACKGROUNDS.map((bg) => bg.name));
        const urls = new Set(ALL_CURATED_BACKGROUNDS.map((bg) => bg.url));
        const thumbnails = new Set(ALL_CURATED_BACKGROUNDS.map((bg) => bg.thumbnail));

        expect(ids.size).toBe(60);
        expect(names.size).toBe(60);
        expect(urls.size).toBe(60);
        expect(thumbnails.size).toBe(60);

        for (const bg of ASCII_BACKGROUNDS) {
            expect(bg.photographer).toBe(ALIM_DESIGNER_CREDIT.name);
            expect(bg.profileUrl).toBe(ALIM_DESIGNER_CREDIT.websiteUrl);
            expect(isAsciiWallpaperUrl(bg.url)).toBe(true);
            expect(isHalftoneWallpaperUrl(bg.url)).toBe(false);
            expect(isArtistWallpaperUrl(bg.url)).toBe(true);
            expect(bg.url).toMatch(/^https:\/\/images4\.imgbox\.com\/[a-z0-9]{2}\/[a-z0-9]{2}\/[A-Za-z0-9]+_o\.jpg$/);
            expect(bg.thumbnail).toMatch(/^https:\/\/thumbs4\.imgbox\.com\/[a-z0-9]{2}\/[a-z0-9]{2}\/[A-Za-z0-9]+_b\.jpg$/);
        }

        for (const bg of HALFTONE_BACKGROUNDS) {
            expect(bg.photographer).toBe(ALIM_DESIGNER_CREDIT.name);
            expect(bg.profileUrl).toBe(ALIM_DESIGNER_CREDIT.websiteUrl);
            expect(isHalftoneWallpaperUrl(bg.url)).toBe(true);
            expect(isAsciiWallpaperUrl(bg.url)).toBe(false);
            expect(isArtistWallpaperUrl(bg.url)).toBe(true);
            expect(bg.url).toMatch(/^https:\/\/images4\.imgbox\.com\/[a-z0-9]{2}\/[a-z0-9]{2}\/[A-Za-z0-9]+_o\.jpg$/);
            expect(bg.thumbnail).toMatch(/^https:\/\/thumbs4\.imgbox\.com\/[a-z0-9]{2}\/[a-z0-9]{2}\/[A-Za-z0-9]+_b\.jpg$/);
        }

        expect(fs.existsSync(path.join(ROOT_DIR, "public/wallpapers/ascii"))).toBe(false);
        expect(resolveCuratedWallpaperUrl("/wallpapers/ascii/amber-archway.jpg")).toBe(ASCII_BACKGROUNDS[0].url);
    });

    it("resolves extracted accents immediately for ASCII and Halftone wallpapers", async () => {
        const asciiAccent = await extractAccentFromImage(ASCII_BACKGROUNDS[0].url);
        expect(asciiAccent.dark).toMatch(/^#[0-9a-f]{6}$/i);

        for (const bg of HALFTONE_BACKGROUNDS) {
            const accent = await extractAccentFromImage(bg.url);
            expect(accent.dark).toMatch(/^#[0-9a-f]{6}$/i);
        }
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

    it("auto-cycles within Halftone Art when a halftone wallpaper is active and supports cycling across all artwork", () => {
        applyCuratedWallpaper(HALFTONE_BACKGROUNDS[0], 1000);
        const next = cycleActiveWallpaper({ direction: 1, pool: "auto", now: 2000 });
        expect(next.id).toBe(HALFTONE_BACKGROUNDS[1].id);
        expect(settings.get("bg-curated-url")).toBe(HALFTONE_BACKGROUNDS[1].url);

        const wrapped = cycleActiveWallpaper({
            direction: -1,
            pool: "halftone",
            now: 3000,
        });
        expect(wrapped.id).toBe(HALFTONE_BACKGROUNDS[0].id);

        const fromAll = cycleActiveWallpaper({
            direction: -1,
            pool: "all",
            now: 4000,
        });
        // Stepping back from HALFTONE_BACKGROUNDS[0] in ALL_CURATED_BACKGROUNDS lands on last ASCII item
        expect(fromAll.id).toBe(ASCII_BACKGROUNDS[ASCII_BACKGROUNDS.length - 1].id);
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
