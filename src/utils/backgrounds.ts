export interface WallpaperArtistCredit {
    name: string;
    handle: string;
    role: string;
    websiteUrl: string;
    xUrl: string;
}

export const ALIM_DESIGNER_CREDIT: WallpaperArtistCredit = {
    name: "Alim Joldaspayev",
    handle: "@alimdesigner_",
    role: "Design Partner",
    websiteUrl: "https://alimdesigner.com",
    xUrl: "https://x.com/alimdesigner_",
};

export interface CuratedBackground {
    id: string;
    name: string;
    url: string;
    thumbnail: string;
    photographer: string;
    profileUrl: string;
    collection: "ascii" | "halftone";
    theme: "day" | "night";
}

const ASCII_ART_ENTRIES: readonly { slug: string; name: string; theme: "day" | "night"; imgbox: string }[] = [
    { slug: "amber-archway", name: "Amber Archway", theme: "day", imgbox: "d5/fd/H1aguD5P" },
    { slug: "ivory-colonnade", name: "Ivory Colonnade", theme: "day", imgbox: "c5/fa/pFvM0kn3" },
    { slug: "crimson-spire", name: "Crimson Spire", theme: "day", imgbox: "3e/90/GhHtbbgW" },
    { slug: "gilded-dune", name: "Gilded Dune", theme: "day", imgbox: "98/2b/vsLmcurB" },
    { slug: "coral-horizon", name: "Coral Horizon", theme: "day", imgbox: "89/77/afWHgB4J" },
    { slug: "terracotta-pillar", name: "Terracotta Pillar", theme: "day", imgbox: "22/d1/dt8qdste" },
    { slug: "indigo-portico", name: "Indigo Portico", theme: "day", imgbox: "f7/74/NwEknzD6" },
    { slug: "ochre-dawn", name: "Ochre Dawn", theme: "day", imgbox: "d8/ec/YoYgdSlS" },
    { slug: "slate-facade", name: "Slate Facade", theme: "day", imgbox: "c0/5c/SmWTiqVO" },
    { slug: "rose-sanctuary", name: "Rose Sanctuary", theme: "day", imgbox: "13/6e/ChtDcCsZ" },
    { slug: "solar-bust", name: "Solar Bust", theme: "day", imgbox: "69/dc/G3BIA4oy" },
    { slug: "cobalt-beacon", name: "Cobalt Beacon", theme: "day", imgbox: "aa/9c/x4Py5OQV" },
    { slug: "apricot-crest", name: "Apricot Crest", theme: "day", imgbox: "4d/5a/ShJYKj9t" },
    { slug: "copper-portal", name: "Copper Portal", theme: "day", imgbox: "82/53/1U89X31u" },
    { slug: "azure-temple", name: "Azure Temple", theme: "day", imgbox: "5d/f2/ba8kOBAq" },
    { slug: "lavender-pillars", name: "Lavender Pillars", theme: "day", imgbox: "31/07/L9szrNEz" },
    { slug: "plum-alcove", name: "Plum Alcove", theme: "day", imgbox: "49/d4/y6IRK92G" },
    { slug: "vermilion-bluff", name: "Vermilion Bluff", theme: "day", imgbox: "83/44/gZGHt8Iv" },
    { slug: "obsidian-obelisk", name: "Obsidian Obelisk", theme: "day", imgbox: "3b/d5/Z0Dd1jD2" },
    { slug: "silver-ridge", name: "Silver Ridge", theme: "day", imgbox: "00/d3/GHTFtq4K" },
    { slug: "nocturne-lantern", name: "Nocturne Lantern", theme: "night", imgbox: "2c/3c/V72r8vsv" },
    { slug: "sapphire-moon", name: "Sapphire Moon", theme: "night", imgbox: "bd/c0/r0PBUUwt" },
    { slug: "midnight-arcade", name: "Midnight Arcade", theme: "night", imgbox: "97/c9/oYCLk00C" },
    { slug: "twilight-moon", name: "Twilight Moon", theme: "night", imgbox: "a5/38/dmHkLFgG" },
    { slug: "dusk-sentinel", name: "Dusk Sentinel", theme: "night", imgbox: "b7/ae/FswEjb7W" },
    { slug: "ruby-orb", name: "Ruby Orb", theme: "night", imgbox: "de/d6/7IT9ARLA" },
    { slug: "eclipse-halo", name: "Eclipse Halo", theme: "night", imgbox: "c8/df/e5FZgahA" },
    { slug: "ember-horizon", name: "Ember Horizon", theme: "night", imgbox: "e5/cd/zsDKgVSv" },
    { slug: "lunar-mist", name: "Lunar Mist", theme: "night", imgbox: "27/5a/AXKEFL41" },
    { slug: "silver-beacon", name: "Silver Beacon", theme: "night", imgbox: "c4/af/hZ8yo8qf" },
    { slug: "steel-headland", name: "Steel Headland", theme: "night", imgbox: "62/75/eFJbnDYu" },
    { slug: "ash-moon", name: "Ash Moon", theme: "night", imgbox: "4d/d4/HfZsoBy0" },
    { slug: "bronze-dusk", name: "Bronze Dusk", theme: "night", imgbox: "64/ae/7sqoAsjJ" },
    { slug: "sandstone-night", name: "Sandstone Night", theme: "night", imgbox: "61/da/di4vfeV9" },
    { slug: "amber-shrine", name: "Amber Shrine", theme: "night", imgbox: "31/40/guJWwKsU" },
    { slug: "mauve-nebula", name: "Mauve Nebula", theme: "night", imgbox: "ff/25/cyKznmYY" },
    { slug: "vesper-pillars", name: "Vesper Pillars", theme: "night", imgbox: "6f/ed/yNwOungw" },
    { slug: "garnet-flame", name: "Garnet Flame", theme: "night", imgbox: "dc/3c/9aUyeFaH" },
    { slug: "teal-pagoda", name: "Teal Pagoda", theme: "night", imgbox: "9c/15/2mYBlmc9" },
    { slug: "violet-crescent", name: "Violet Crescent", theme: "night", imgbox: "9d/61/19l6t44U" },
];

const HALFTONE_ART_ENTRIES: readonly { slug: string; name: string; theme: "day" | "night"; imgbox: string }[] = [
    { slug: "cobalt-cascade", name: "Cobalt Cascade", theme: "day", imgbox: "e1/ff/1BGqg7rr" },
    { slug: "apricot-glow", name: "Apricot Glow", theme: "day", imgbox: "4f/c8/NKdED8zs" },
    { slug: "citrine-haze", name: "Citrine Haze", theme: "day", imgbox: "c5/69/dTFoPMdX" },
    { slug: "violet-veil", name: "Violet Veil", theme: "day", imgbox: "e6/ad/wKkc4M5e" },
    { slug: "crimson-ember", name: "Crimson Ember", theme: "night", imgbox: "82/f2/lFyHrfAp" },
    { slug: "obsidian-beacon", name: "Obsidian Beacon", theme: "night", imgbox: "9f/5d/ksUL38xX" },
    { slug: "rosewood-ridge", name: "Rosewood Ridge", theme: "day", imgbox: "4b/2f/SSNqatai" },
    { slug: "magenta-dusk", name: "Magenta Dusk", theme: "night", imgbox: "fc/fc/2i1unOIX" },
    { slug: "graphite-drift", name: "Graphite Drift", theme: "day", imgbox: "67/62/i0AB66qF" },
    { slug: "tangerine-flare", name: "Tangerine Flare", theme: "night", imgbox: "be/99/yKguh1SQ" },
    { slug: "amethyst-night", name: "Amethyst Night", theme: "night", imgbox: "25/5c/QZJ9Dsks" },
    { slug: "periwinkle-dawn", name: "Periwinkle Dawn", theme: "day", imgbox: "71/4f/1b9yHFez" },
    { slug: "indigo-crest", name: "Indigo Crest", theme: "day", imgbox: "63/75/fk7CWcOJ" },
    { slug: "blush-bloom", name: "Blush Bloom", theme: "day", imgbox: "95/41/dkRoZIp4" },
    { slug: "cerulean-tide", name: "Cerulean Tide", theme: "night", imgbox: "1e/68/ZY50g0fZ" },
    { slug: "midnight-grain", name: "Midnight Grain", theme: "night", imgbox: "2e/42/pVMfjfjL" },
    { slug: "umber-silhouette", name: "Umber Silhouette", theme: "night", imgbox: "b9/00/TyrB018V" },
    { slug: "solstice-horizon", name: "Solstice Horizon", theme: "day", imgbox: "3e/8c/rUky3hL7" },
    { slug: "ochre-beam", name: "Ochre Beam", theme: "night", imgbox: "59/98/aid3o4jR" },
    { slug: "terracotta-dawn", name: "Terracotta Dawn", theme: "day", imgbox: "80/f3/khbzWWI4" },
];

export const ASCII_BACKGROUNDS: CuratedBackground[] = ASCII_ART_ENTRIES.map((entry) => ({
    id: `ascii-${entry.slug}`,
    name: entry.name,
    url: `https://images4.imgbox.com/${entry.imgbox}_o.jpg`,
    thumbnail: `https://thumbs4.imgbox.com/${entry.imgbox}_b.jpg`,
    photographer: ALIM_DESIGNER_CREDIT.name,
    profileUrl: ALIM_DESIGNER_CREDIT.websiteUrl,
    collection: "ascii",
    theme: entry.theme,
}));

export const HALFTONE_BACKGROUNDS: CuratedBackground[] = HALFTONE_ART_ENTRIES.map((entry) => ({
    id: `halftone-${entry.slug}`,
    name: entry.name,
    url: `https://images4.imgbox.com/${entry.imgbox}_o.jpg`,
    thumbnail: `https://thumbs4.imgbox.com/${entry.imgbox}_b.jpg`,
    photographer: ALIM_DESIGNER_CREDIT.name,
    profileUrl: ALIM_DESIGNER_CREDIT.websiteUrl,
    collection: "halftone",
    theme: entry.theme,
}));

export const ALL_CURATED_BACKGROUNDS: CuratedBackground[] = [
    ...ASCII_BACKGROUNDS,
    ...HALFTONE_BACKGROUNDS,
];

export function resolveCuratedWallpaperUrl(url: string): string {
    if (!url)
        return url;
    const legacyAsciiMatch = url.match(/^\/wallpapers\/ascii\/([a-z0-9-]+)\.jpg$/i);
    if (legacyAsciiMatch) {
        const entry = ASCII_BACKGROUNDS.find((bg) => bg.id === `ascii-${legacyAsciiMatch[1]}`);
        if (entry)
            return entry.url;
    }
    return url;
}

export function isAsciiWallpaperUrl(url: string): boolean {
    if (!url)
        return false;
    return url.startsWith("/wallpapers/ascii/") || ASCII_BACKGROUNDS.some((bg) => bg.url === url);
}

export function isHalftoneWallpaperUrl(url: string): boolean {
    if (!url)
        return false;
    return HALFTONE_BACKGROUNDS.some((bg) => bg.url === url);
}

export function isArtistWallpaperUrl(url: string): boolean {
    return isAsciiWallpaperUrl(url) || isHalftoneWallpaperUrl(url);
}

export function findCuratedWallpaperByUrl(url: string): CuratedBackground | undefined {
    if (!url)
        return undefined;
    const resolved = resolveCuratedWallpaperUrl(url);
    return ALL_CURATED_BACKGROUNDS.find((bg) => bg.url === resolved);
}

export function getNextCycledWallpaper(
    currentUrl: string,
    options: {
        direction?: 1 | -1 | "random";
        order?: "sequential" | "shuffle";
        pool?: readonly CuratedBackground[];
    } = {},
): CuratedBackground {
    const pool = options.pool && options.pool.length > 0 ? options.pool : ASCII_BACKGROUNDS;
    const direction = options.direction ?? 1;
    const order = options.order ?? "sequential";
    const resolvedCurrentUrl = resolveCuratedWallpaperUrl(currentUrl);
    const currentIndex = pool.findIndex((bg) => bg.url === resolvedCurrentUrl);

    if (direction === "random" || order === "shuffle") {
        if (pool.length === 1)
            return pool[0];
        let nextIndex = Math.floor(Math.random() * pool.length);
        if (nextIndex === currentIndex) {
            nextIndex = (currentIndex + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
        }
        return pool[nextIndex];
    }

    if (currentIndex === -1) {
        return direction === -1 ? pool[pool.length - 1] : pool[0];
    }
    const nextIndex = (currentIndex + direction + pool.length) % pool.length;
    return pool[nextIndex];
}
