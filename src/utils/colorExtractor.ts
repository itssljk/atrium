import { hslToHex } from "./accent";
import { settings } from "./settings";
import { getBackgroundBlob } from "./backgroundDb";
import { getCachedBingWallpaper } from "./bingWallpaper";
import { ALL_CURATED_BACKGROUNDS } from "./backgrounds";
import { sanitizeHttpUrl } from "./url";

export interface ExtractedAccent {
    dark: string;
}

export const DEFAULT_AUTO_ACCENT: ExtractedAccent = {
    dark: "#7ca38e",
};

const CURATED_ACCENTS: Record<string, ExtractedAccent> = {
    "ascii-amber-archway": { dark: "#c78943" },
    "ascii-ivory-colonnade": { dark: "#c2ae8e" },
    "ascii-crimson-spire": { dark: "#d43a35" },
    "ascii-gilded-dune": { dark: "#cc9f6b" },
    "ascii-coral-horizon": { dark: "#c84155" },
    "ascii-terracotta-pillar": { dark: "#b85551" },
    "ascii-indigo-portico": { dark: "#6c77c6" },
    "ascii-ochre-dawn": { dark: "#d46d35" },
    "ascii-slate-facade": { dark: "#94a3b8" },
    "ascii-rose-sanctuary": { dark: "#bd4c7b" },
    "ascii-solar-bust": { dark: "#d79e42" },
    "ascii-cobalt-beacon": { dark: "#437cc7" },
    "ascii-apricot-crest": { dark: "#dc8f5b" },
    "ascii-copper-portal": { dark: "#d46a35" },
    "ascii-azure-temple": { dark: "#3678d3" },
    "ascii-lavender-pillars": { dark: "#ac8ec2" },
    "ascii-plum-alcove": { dark: "#a9608e" },
    "ascii-vermilion-bluff": { dark: "#dd745f" },
    "ascii-obsidian-obelisk": { dark: "#9d60a9" },
    "ascii-silver-ridge": { dark: "#94a3b8" },
    "ascii-nocturne-lantern": { dark: "#d08c39" },
    "ascii-sapphire-moon": { dark: "#3a76cf" },
    "ascii-midnight-arcade": { dark: "#4b7bbe" },
    "ascii-twilight-moon": { dark: "#6a60a9" },
    "ascii-dusk-sentinel": { dark: "#5966b1" },
    "ascii-ruby-orb": { dark: "#c14d49" },
    "ascii-eclipse-halo": { dark: "#bf944a" },
    "ascii-ember-horizon": { dark: "#ce763b" },
    "ascii-lunar-mist": { dark: "#6081a9" },
    "ascii-silver-beacon": { dark: "#94a3b8" },
    "ascii-steel-headland": { dark: "#6083a9" },
    "ascii-ash-moon": { dark: "#94a3b8" },
    "ascii-bronze-dusk": { dark: "#94a3b8" },
    "ascii-sandstone-night": { dark: "#ba7c4f" },
    "ascii-amber-shrine": { dark: "#b68d54" },
    "ascii-mauve-nebula": { dark: "#a96064" },
    "ascii-vesper-pillars": { dark: "#d46d35" },
    "ascii-garnet-flame": { dark: "#ad5c7e" },
    "ascii-teal-pagoda": { dark: "#439bc7" },
    "ascii-violet-crescent": { dark: "#8960a9" },
    "halftone-cobalt-cascade": { dark: "#354dd4" },
    "halftone-apricot-glow": { dark: "#d27e51" },
    "halftone-citrine-haze": { dark: "#cac186" },
    "halftone-violet-veil": { dark: "#7d3acf" },
    "halftone-crimson-ember": { dark: "#cf3a41" },
    "halftone-obsidian-beacon": { dark: "#94a3b8" },
    "halftone-rosewood-ridge": { dark: "#bf6d63" },
    "halftone-magenta-dusk": { dark: "#c7437c" },
    "halftone-graphite-drift": { dark: "#94a3b8" },
    "halftone-tangerine-flare": { dark: "#d45f35" },
    "halftone-amethyst-night": { dark: "#7a35d4" },
    "halftone-periwinkle-dawn": { dark: "#607da9" },
    "halftone-indigo-crest": { dark: "#4f62ba" },
    "halftone-blush-bloom": { dark: "#ce6f95" },
    "halftone-cerulean-tide": { dark: "#4ea9bc" },
    "halftone-midnight-grain": { dark: "#94a3b8" },
    "halftone-umber-silhouette": { dark: "#a98860" },
    "halftone-solstice-horizon": { dark: "#5063c3" },
    "halftone-ochre-beam": { dark: "#b28957" },
    "halftone-terracotta-dawn": { dark: "#ca9086" },
};

function rgbToHsl(r: number, g: number, b: number): {
    h: number;
    s: number;
    l: number;
} {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r:
                h = (g - b) / d + (g < b ? 6 : 0);
                break;
            case g:
                h = (b - r) / d + 2;
                break;
            case b:
                h = (r - g) / d + 4;
                break;
        }
        h /= 6;
    }
    return {
        h: Math.round(h * 360),
        s: Math.round(s * 100),
        l: Math.round(l * 100),
    };
}

function setBoundedMap<V>(map: Map<string, V>, max: number, key: string, value: V): void {
    if (!map.has(key) && map.size >= max) {
        const oldest = map.keys().next().value;
        if (oldest !== undefined)
            map.delete(oldest);
    }
    map.set(key, value);
}

const safeSourceInFlight = new Map<string, Promise<string | Blob>>();
async function toAnalysisSafeSource(imageSource: string | Blob): Promise<string | Blob> {
    if (typeof imageSource !== "string")
        return imageSource;
    if (!/^https?:\/\//i.test(imageSource))
        return imageSource;
    const existing = safeSourceInFlight.get(imageSource);
    if (existing)
        return existing;
    const promise = (async (): Promise<string | Blob> => {
        try {
            const res = await fetch(imageSource, { mode: "cors" });
            if (res.ok)
                return await res.blob();
        }
        catch {
        }
        return imageSource;
    })().finally(() => {
        safeSourceInFlight.delete(imageSource);
    });
    safeSourceInFlight.set(imageSource, promise);
    return promise;
}

const accentCacheByUrl = new Map<string, Promise<ExtractedAccent>>();
const accentCacheByBlob = new WeakMap<Blob, Promise<ExtractedAccent>>();
const ACCENT_CACHE_MAX = 24;

export function extractAccentFromImage(imageSource: string | Blob): Promise<ExtractedAccent> {
    if (typeof imageSource === "string") {
        const cached = accentCacheByUrl.get(imageSource);
        if (cached)
            return cached;
        const promise = extractAccentFromImageUncached(imageSource, () => {
            if (accentCacheByUrl.get(imageSource) === promise) {
                accentCacheByUrl.delete(imageSource);
            }
        });
        setBoundedMap(accentCacheByUrl, ACCENT_CACHE_MAX, imageSource, promise);
        promise.catch(() => accentCacheByUrl.delete(imageSource));
        return promise;
    }
    const cached = accentCacheByBlob.get(imageSource);
    if (cached)
        return cached;
    const promise = extractAccentFromImageUncached(imageSource, () => {
        if (accentCacheByBlob.get(imageSource) === promise) {
            accentCacheByBlob.delete(imageSource);
        }
    });
    accentCacheByBlob.set(imageSource, promise);
    return promise;
}

async function extractAccentFromImageUncached(imageSource: string | Blob, onTransientFailure?: () => void): Promise<ExtractedAccent> {
    if (typeof window === "undefined")
        return DEFAULT_AUTO_ACCENT;
    if (typeof imageSource === "string") {
        if (Object.prototype.hasOwnProperty.call(CURATED_ACCENTS, imageSource)) {
            return CURATED_ACCENTS[imageSource];
        }
        const sourceBase = imageSource.split("?")[0];
        const match = ALL_CURATED_BACKGROUNDS.find((bg) => bg.url === imageSource || bg.url.split("?")[0] === sourceBase);
        if (match && CURATED_ACCENTS[match.id]) {
            return CURATED_ACCENTS[match.id];
        }
    }
    const safeSource = await toAnalysisSafeSource(imageSource);
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        let objectUrlToRevoke: string | null = null;
        let timer: ReturnType<typeof setTimeout> | null = null;
        const cleanup = () => {
            if (timer)
                clearTimeout(timer);
            img.onload = null;
            img.onerror = null;
            if (objectUrlToRevoke) {
                URL.revokeObjectURL(objectUrlToRevoke);
                objectUrlToRevoke = null;
            }
        };
        timer = setTimeout(() => {
            cleanup();
            onTransientFailure?.();
            resolve(DEFAULT_AUTO_ACCENT);
        }, 3000);
        img.onload = () => {
            try {
                const canvas = document.createElement("canvas");
                const size = 48;
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext("2d", { willReadFrequently: true });
                if (!ctx) {
                    cleanup();
                    resolve(DEFAULT_AUTO_ACCENT);
                    return;
                }
                ctx.drawImage(img, 0, 0, size, size);
                const imageData = ctx.getImageData(0, 0, size, size);
                const data = imageData.data;
                interface Bucket {
                    count: number;
                    hSum: number;
                    sSum: number;
                    lSum: number;
                }
                const buckets: Bucket[] = Array.from({ length: 24 }, () => ({
                    count: 0,
                    hSum: 0,
                    sSum: 0,
                    lSum: 0,
                }));
                let totalChromaticPixels = 0;
                for (let i = 0; i < data.length; i += 4) {
                    const r = data[i];
                    const g = data[i + 1];
                    const b = data[i + 2];
                    const a = data[i + 3];
                    if (a < 128)
                        continue;
                    const { h, s, l } = rgbToHsl(r, g, b);
                    if (s < 18 || l < 18 || l > 88)
                        continue;
                    const bucketIdx = Math.min(23, Math.floor(h / 15));
                    const bucket = buckets[bucketIdx];
                    bucket.count += 1;
                    bucket.hSum += h;
                    bucket.sSum += s;
                    bucket.lSum += l;
                    totalChromaticPixels += 1;
                }
                cleanup();
                if (totalChromaticPixels < 40) {
                    const neutralAccent: ExtractedAccent = {
                        dark: "#94A3B8",
                    };
                    resolve(neutralAccent);
                    return;
                }
                let bestBucket: Bucket | null = null;
                let highestScore = -1;
                for (const bucket of buckets) {
                    if (bucket.count === 0)
                        continue;
                    const avgS = bucket.sSum / bucket.count;
                    const avgL = bucket.lSum / bucket.count;
                    const satWeight = Math.max(0.2, 1 - Math.abs(avgS - 60) / 60);
                    const lightWeight = Math.max(0.1, 1 - Math.abs(avgL - 55) / 45);
                    const score = bucket.count * satWeight * lightWeight;
                    if (score > highestScore) {
                        highestScore = score;
                        bestBucket = bucket;
                    }
                }
                if (!bestBucket) {
                    resolve(DEFAULT_AUTO_ACCENT);
                    return;
                }
                const avgH = Math.round(bestBucket.hSum / bestBucket.count);
                const avgS = Math.round(bestBucket.sSum / bestBucket.count);
                const avgL = Math.round(bestBucket.lSum / bestBucket.count);
                const finalDarkL = Math.max(52, Math.min(avgL, 66));
                const finalDarkS = Math.max(30, Math.min(avgS, 65));
                const darkHex = hslToHex(avgH, finalDarkS, finalDarkL);
                resolve({ dark: darkHex });
            }
            catch (err) {
                console.warn("Auto accent extraction fallback:", err);
                cleanup();
                resolve(DEFAULT_AUTO_ACCENT);
            }
        };
        img.onerror = () => {
            cleanup();
            onTransientFailure?.();
            resolve(DEFAULT_AUTO_ACCENT);
        };
        if (safeSource instanceof Blob) {
            objectUrlToRevoke = URL.createObjectURL(safeSource);
            img.src = objectUrlToRevoke;
        }
        else {
            img.src = safeSource;
        }
    });
}

export async function getActiveBackgroundAccent(): Promise<ExtractedAccent> {
    if (typeof window === "undefined")
        return DEFAULT_AUTO_ACCENT;
    const bgType = settings.get("bg-type", "default");
    if (bgType === "default") {
        return DEFAULT_AUTO_ACCENT;
    }
    if (bgType === "curated") {
        const url = settings.get("bg-curated-url", "");
        if (!url)
            return DEFAULT_AUTO_ACCENT;
        return extractAccentFromImage(url);
    }
    if (bgType === "upload") {
        try {
            const blob = await getBackgroundBlob();
            if (!blob)
                return DEFAULT_AUTO_ACCENT;
            return extractAccentFromImage(blob);
        }
        catch {
            return DEFAULT_AUTO_ACCENT;
        }
    }
    if (bgType === "bing") {
        const cached = getCachedBingWallpaper();
        if (cached?.url) {
            return extractAccentFromImage(cached.url);
        }
        return DEFAULT_AUTO_ACCENT;
    }
    if (bgType === "url") {
        const url = sanitizeHttpUrl(settings.get("bg-url-link", ""), false);
        if (!url)
            return DEFAULT_AUTO_ACCENT;
        return extractAccentFromImage(url);
    }
    return DEFAULT_AUTO_ACCENT;
}

export type RGB = readonly [number, number, number];

export interface ImageBrightnessAnalysis {
    overallLuminance: number;
    upperLuminance: number;
    isBright: boolean;
    topColor?: RGB;
}

export const DEFAULT_BRIGHTNESS: ImageBrightnessAnalysis = {
    overallLuminance: 0.2,
    upperLuminance: 0.2,
    isBright: false,
};

const brightnessCacheByUrl = new Map<string, Promise<ImageBrightnessAnalysis>>();
const brightnessCacheByBlob = new WeakMap<Blob, Promise<ImageBrightnessAnalysis>>();
const BRIGHTNESS_CACHE_MAX = 12;

export function analyzeImageBrightness(imageSource: string | Blob): Promise<ImageBrightnessAnalysis> {
    if (typeof imageSource === "string") {
        const cached = brightnessCacheByUrl.get(imageSource);
        if (cached)
            return cached;
        const promise = analyzeImageBrightnessUncached(imageSource, () => {
            if (brightnessCacheByUrl.get(imageSource) === promise) {
                brightnessCacheByUrl.delete(imageSource);
            }
        });
        setBoundedMap(brightnessCacheByUrl, BRIGHTNESS_CACHE_MAX, imageSource, promise);
        promise.catch(() => brightnessCacheByUrl.delete(imageSource));
        return promise;
    }
    const cached = brightnessCacheByBlob.get(imageSource);
    if (cached)
        return cached;
    const promise = analyzeImageBrightnessUncached(imageSource, () => {
        if (brightnessCacheByBlob.get(imageSource) === promise) {
            brightnessCacheByBlob.delete(imageSource);
        }
    });
    brightnessCacheByBlob.set(imageSource, promise);
    return promise;
}

async function analyzeImageBrightnessUncached(imageSource: string | Blob, onTransientFailure?: () => void): Promise<ImageBrightnessAnalysis> {
    if (typeof window === "undefined")
        return DEFAULT_BRIGHTNESS;
    const safeSource = await toAnalysisSafeSource(imageSource);
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        let objectUrlToRevoke: string | null = null;
        let timer: ReturnType<typeof setTimeout> | null = null;
        const cleanup = () => {
            if (timer)
                clearTimeout(timer);
            img.onload = null;
            img.onerror = null;
            if (objectUrlToRevoke) {
                URL.revokeObjectURL(objectUrlToRevoke);
                objectUrlToRevoke = null;
            }
        };
        timer = setTimeout(() => {
            cleanup();
            onTransientFailure?.();
            resolve(DEFAULT_BRIGHTNESS);
        }, 3000);
        img.onload = () => {
            try {
                const canvas = document.createElement("canvas");
                const size = 48;
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext("2d", { willReadFrequently: true });
                if (!ctx) {
                    cleanup();
                    resolve(DEFAULT_BRIGHTNESS);
                    return;
                }
                ctx.drawImage(img, 0, 0, size, size);
                const imageData = ctx.getImageData(0, 0, size, size);
                const data = imageData.data;
                let totalLuminance = 0;
                let totalCount = 0;
                let upperLuminanceSum = 0;
                let upperCount = 0;
                const topColor: [number, number, number] = [0, 0, 0];
                let topWeight = 0;
                const halfHeight = Math.floor(size / 2);
                for (let y = 0; y < size; y++) {
                    for (let x = 0; x < size; x++) {
                        const idx = (y * size + x) * 4;
                        const r = data[idx];
                        const g = data[idx + 1];
                        const b = data[idx + 2];
                        const a = data[idx + 3];
                        // Sample the upper center of the photo using the existing canvas read.
                        if (y < size / 4 && x >= size / 4 && x < 3 * size / 4) {
                            const weight = a / 255;
                            topColor[0] += r * weight;
                            topColor[1] += g * weight;
                            topColor[2] += b * weight;
                            topWeight += weight;
                        }
                        if (a < 128)
                            continue;
                        const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
                        totalLuminance += lum;
                        totalCount++;
                        if (y < halfHeight) {
                            upperLuminanceSum += lum;
                            upperCount++;
                        }
                    }
                }
                cleanup();
                const overall = totalCount > 0 ? totalLuminance / totalCount : 0.2;
                const upper = upperCount > 0 ? upperLuminanceSum / upperCount : overall;
                const isBright = upper >= 0.42 || overall >= 0.40;
                resolve({
                    overallLuminance: overall,
                    upperLuminance: upper,
                    isBright,
                    topColor: topWeight > 0
                        ? [topColor[0] / topWeight, topColor[1] / topWeight, topColor[2] / topWeight]
                        : undefined,
                });
            }
            catch (err) {
                console.warn("Image brightness analysis fallback:", err);
                cleanup();
                resolve(DEFAULT_BRIGHTNESS);
            }
        };
        img.onerror = () => {
            cleanup();
            onTransientFailure?.();
            resolve(DEFAULT_BRIGHTNESS);
        };
        if (safeSource instanceof Blob) {
            objectUrlToRevoke = URL.createObjectURL(safeSource);
            img.src = objectUrlToRevoke;
        }
        else {
            img.src = safeSource;
        }
    });
}

export async function getActiveBackgroundBrightness(): Promise<ImageBrightnessAnalysis> {
    if (typeof window === "undefined")
        return DEFAULT_BRIGHTNESS;
    const bgType = settings.get("bg-type", "default");
    if (bgType === "default")
        return DEFAULT_BRIGHTNESS;
    if (bgType === "curated") {
        const url = settings.get("bg-curated-url", "");
        if (!url)
            return DEFAULT_BRIGHTNESS;
        return analyzeImageBrightness(url);
    }
    if (bgType === "upload") {
        try {
            const blob = await getBackgroundBlob();
            if (!blob)
                return DEFAULT_BRIGHTNESS;
            return analyzeImageBrightness(blob);
        }
        catch {
            return DEFAULT_BRIGHTNESS;
        }
    }
    if (bgType === "bing") {
        const cached = getCachedBingWallpaper();
        if (cached?.url) {
            return analyzeImageBrightness(cached.url);
        }
        return DEFAULT_BRIGHTNESS;
    }
    if (bgType === "url") {
        const url = sanitizeHttpUrl(settings.get("bg-url-link", ""), false);
        if (!url)
            return DEFAULT_BRIGHTNESS;
        return analyzeImageBrightness(url);
    }
    return DEFAULT_BRIGHTNESS;
}
