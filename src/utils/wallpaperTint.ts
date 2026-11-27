import type { RGB } from "./colorExtractor";

export const DEFAULT_WALLPAPER_TINT = "#030307";
const canvasColor: RGB = [3, 3, 7];

export function getWallpaperTint(sample: RGB, opacity: number, dim: number, brightness: number, topShade: number): string {
    const safeOpacity = Math.max(0, Math.min(100, opacity));
    const safeDim = Math.max(0, Math.min(100, dim));
    const safeBrightness = Math.max(0, brightness);
    const safeTopShade = Math.max(0, Math.min(1, topShade));
    const visibleImage = (safeOpacity / 100) * (1 - safeDim / 100) * (1 - safeTopShade);
    const channels = canvasColor.map((base, index) => {
        const raw = Math.round(base + (sample[index] * safeBrightness - base) * visibleImage);
        const channel = Math.max(0, Math.min(255, raw));
        return channel.toString(16).padStart(2, "0");
    });
    return `#${channels.join("")}`;
}
