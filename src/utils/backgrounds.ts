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
    collection?: "curated" | "ascii";
    theme?: "day" | "night";
}

export const CURATED_BACKGROUNDS: CuratedBackground[] = [
    {
        id: "tokyo",
        name: "Tokyo Dusk",
        url: "https://images.unsplash.com/photo-1513407030348-c983a97b98d8?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1513407030348-c983a97b98d8?auto=format&fit=crop&w=240&q=80",
        photographer: "Louie Martinez",
        profileUrl: "https://unsplash.com/@louiemartinez",
        collection: "curated",
    },
    {
        id: "newyork",
        name: "Manhattan Sunset",
        url: "https://images.unsplash.com/photo-1546436836-07a91091f160?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1546436836-07a91091f160?auto=format&fit=crop&w=240&q=80",
        photographer: "Emiliano Bar",
        profileUrl: "https://unsplash.com/@emilianobar",
        collection: "curated",
    },
    {
        id: "singapore",
        name: "Marina Bay Sands",
        url: "https://images.unsplash.com/flagged/photo-1562503542-2a1e6f03b16b?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/flagged/photo-1562503542-2a1e6f03b16b?auto=format&fit=crop&w=240&q=80",
        photographer: "Swapnil Bapat",
        profileUrl: "https://unsplash.com/@swapnilsbapat",
        collection: "curated",
    },
    {
        id: "paris",
        name: "Paris Twilight",
        url: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=240&q=80",
        photographer: "Chris Karidis",
        profileUrl: "https://unsplash.com/@chriskaridis",
        collection: "curated",
    },
    {
        id: "london",
        name: "London Thames",
        url: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=240&q=80",
        photographer: "Benjamin Davies",
        profileUrl: "https://unsplash.com/@bendavisual",
        collection: "curated",
    },
    {
        id: "goldengate",
        name: "Golden Gate Bridge",
        url: "https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=240&q=80",
        photographer: "Maarten van den Heuvel",
        profileUrl: "https://unsplash.com/@mvdheuvel",
        collection: "curated",
    },
    {
        id: "rome",
        name: "Rome Colosseum",
        url: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=240&q=80",
        photographer: "David K\u00f6hler",
        profileUrl: "https://unsplash.com/@davidk",
        collection: "curated",
    },
    {
        id: "istanbul",
        name: "Galata Horizon",
        url: "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=240&q=80",
        photographer: "Anna Berdnik",
        profileUrl: "https://unsplash.com/@annaberdnik",
        collection: "curated",
    },
    {
        id: "mountains",
        name: "Foggy Highlands",
        url: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=240&q=80",
        photographer: "Eberhard Grossgasteiger",
        profileUrl: "https://unsplash.com/@eberhardg",
        collection: "curated",
    },
    {
        id: "forest",
        name: "Forest Pathway",
        url: "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=240&q=80",
        photographer: "Dave Hoefler",
        profileUrl: "https://unsplash.com/@davehoefler",
        collection: "curated",
    },
    {
        id: "alpine",
        name: "Starry Alpine Peaks",
        url: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=240&q=80",
        photographer: "Benjamin Voros",
        profileUrl: "https://unsplash.com/@vorosbenis711",
        collection: "curated",
    },
    {
        id: "mistypines",
        name: "Sunlit Pine Woods",
        url: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=240&q=80",
        photographer: "Kalen Emsley",
        profileUrl: "https://unsplash.com/@kalenemsley",
        collection: "curated",
    },
    {
        id: "beach",
        name: "Tranquil Shore",
        url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=240&q=80",
        photographer: "Sean Oulashin",
        profileUrl: "https://unsplash.com/@seanoulashin",
        collection: "curated",
    },
    {
        id: "castle",
        name: "Misty Castle",
        url: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=240&q=80",
        photographer: "Vincentiu Solomon",
        profileUrl: "https://unsplash.com/@vincentiusolomon",
        collection: "curated",
    },
    {
        id: "lonetree",
        name: "Solitary Tree",
        url: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=240&q=80",
        photographer: "Sarah Dorweiler",
        profileUrl: "https://unsplash.com/@sarahdorweiler",
        collection: "curated",
    },
    {
        id: "stillwater",
        name: "Cosmic Reflection",
        url: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1200&q=80",
        thumbnail: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=240&q=80",
        photographer: "Alexander Andrews",
        profileUrl: "https://unsplash.com/@alexanderandrews",
        collection: "curated",
    },
];

const ASCII_ART_ENTRIES: readonly { slug: string; name: string; theme: "day" | "night" }[] = [
    { slug: "amber-archway", name: "Amber Archway", theme: "day" },
    { slug: "ivory-colonnade", name: "Ivory Colonnade", theme: "day" },
    { slug: "crimson-spire", name: "Crimson Spire", theme: "day" },
    { slug: "gilded-dune", name: "Gilded Dune", theme: "day" },
    { slug: "coral-horizon", name: "Coral Horizon", theme: "day" },
    { slug: "terracotta-pillar", name: "Terracotta Pillar", theme: "day" },
    { slug: "indigo-portico", name: "Indigo Portico", theme: "day" },
    { slug: "ochre-dawn", name: "Ochre Dawn", theme: "day" },
    { slug: "slate-facade", name: "Slate Facade", theme: "day" },
    { slug: "rose-sanctuary", name: "Rose Sanctuary", theme: "day" },
    { slug: "solar-bust", name: "Solar Bust", theme: "day" },
    { slug: "cobalt-beacon", name: "Cobalt Beacon", theme: "day" },
    { slug: "apricot-crest", name: "Apricot Crest", theme: "day" },
    { slug: "copper-portal", name: "Copper Portal", theme: "day" },
    { slug: "azure-temple", name: "Azure Temple", theme: "day" },
    { slug: "lavender-pillars", name: "Lavender Pillars", theme: "day" },
    { slug: "plum-alcove", name: "Plum Alcove", theme: "day" },
    { slug: "vermilion-bluff", name: "Vermilion Bluff", theme: "day" },
    { slug: "obsidian-obelisk", name: "Obsidian Obelisk", theme: "day" },
    { slug: "silver-ridge", name: "Silver Ridge", theme: "day" },
    { slug: "nocturne-lantern", name: "Nocturne Lantern", theme: "night" },
    { slug: "sapphire-moon", name: "Sapphire Moon", theme: "night" },
    { slug: "midnight-arcade", name: "Midnight Arcade", theme: "night" },
    { slug: "twilight-moon", name: "Twilight Moon", theme: "night" },
    { slug: "dusk-sentinel", name: "Dusk Sentinel", theme: "night" },
    { slug: "ruby-orb", name: "Ruby Orb", theme: "night" },
    { slug: "eclipse-halo", name: "Eclipse Halo", theme: "night" },
    { slug: "ember-horizon", name: "Ember Horizon", theme: "night" },
    { slug: "lunar-mist", name: "Lunar Mist", theme: "night" },
    { slug: "silver-beacon", name: "Silver Beacon", theme: "night" },
    { slug: "steel-headland", name: "Steel Headland", theme: "night" },
    { slug: "ash-moon", name: "Ash Moon", theme: "night" },
    { slug: "bronze-dusk", name: "Bronze Dusk", theme: "night" },
    { slug: "sandstone-night", name: "Sandstone Night", theme: "night" },
    { slug: "amber-shrine", name: "Amber Shrine", theme: "night" },
    { slug: "mauve-nebula", name: "Mauve Nebula", theme: "night" },
    { slug: "vesper-pillars", name: "Vesper Pillars", theme: "night" },
    { slug: "garnet-flame", name: "Garnet Flame", theme: "night" },
    { slug: "teal-pagoda", name: "Teal Pagoda", theme: "night" },
    { slug: "violet-crescent", name: "Violet Crescent", theme: "night" },
];

export const ASCII_BACKGROUNDS: CuratedBackground[] = ASCII_ART_ENTRIES.map((entry) => ({
    id: `ascii-${entry.slug}`,
    name: entry.name,
    url: `/wallpapers/ascii/${entry.slug}.jpg`,
    thumbnail: `/wallpapers/ascii/thumbs/${entry.slug}.jpg`,
    photographer: ALIM_DESIGNER_CREDIT.name,
    profileUrl: ALIM_DESIGNER_CREDIT.websiteUrl,
    collection: "ascii",
    theme: entry.theme,
}));

export const ALL_CURATED_BACKGROUNDS: CuratedBackground[] = [
    ...CURATED_BACKGROUNDS,
    ...ASCII_BACKGROUNDS,
];

export function isAsciiWallpaperUrl(url: string): boolean {
    if (!url)
        return false;
    return url.startsWith("/wallpapers/ascii/") || ASCII_BACKGROUNDS.some((bg) => bg.url === url);
}

export function findCuratedWallpaperByUrl(url: string): CuratedBackground | undefined {
    if (!url)
        return undefined;
    return ALL_CURATED_BACKGROUNDS.find((bg) => bg.url === url);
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
    const currentIndex = pool.findIndex((bg) => bg.url === currentUrl);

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
