"use client";
import { useEffect, useState, useRef } from "react";
import ChevronLeft from "@/components/icons/chevron-left.svg?react";
import ChevronRight from "@/components/icons/chevron-right.svg?react";
import { getBackgroundBlob, DEFAULT_BG_SETTINGS } from "@/utils/backgroundDb";
import { findCuratedWallpaperByUrl, isArtistWallpaperUrl, resolveCuratedWallpaperUrl } from "@/utils/backgrounds";
import { settings } from "@/utils/settings";
import { fetchBingWallpaper, getCachedBingWallpaper } from "@/utils/bingWallpaper";
import { analyzeImageBrightness, type RGB } from "@/utils/colorExtractor";
import { DEFAULT_WALLPAPER_TINT, getWallpaperTint } from "@/utils/wallpaperTint";
import { cycleActiveWallpaper, maybeRunAutoCycle } from "@/utils/wallpaperCycle";
import { sanitizeCssUrl, sanitizeHttpUrl, sanitizeUrl } from "@/utils/url";

interface Credits {
    name: string;
    url: string;
}

interface BackgroundOverlayProps {
    /** Hide the wallpaper credit badge (e.g. on legal pages where it overlaps copy). */
    showCredits?: boolean;
}

export default function BackgroundOverlay({ showCredits = true }: BackgroundOverlayProps) {
    const [mounted, setMounted] = useState(false);
    const [bgType, setBgType] = useState<string>("default");
    const [imageUrl, setImageUrl] = useState<string>("");
    const [cycleMode, setCycleMode] = useState<string>("off");
    const [opacity, setOpacity] = useState<number>(DEFAULT_BG_SETTINGS.opacity);
    const [blur, setBlur] = useState<number>(DEFAULT_BG_SETTINGS.blur);
    const [dim, setDim] = useState<number>(DEFAULT_BG_SETTINGS.dim);
    const [smartReadability, setSmartReadability] = useState<boolean>(true);
    const [isBright, setIsBright] = useState<boolean>(false);
    const [upperLuminance, setUpperLuminance] = useState<number>(0);
    const [dimTouched, setDimTouched] = useState<boolean>(false);
    const [credits, setCredits] = useState<Credits | null>(null);
    const [wallpaperSample, setWallpaperSample] = useState<{ url: string; color: RGB } | null>(null);
    const objectUrlRef = useRef<string>("");
    const isMountedRef = useRef<boolean>(true);
    const requestCounterRef = useRef<number>(0);
    const activeSourceKeyRef = useRef<string>("");
    const activeSourceRef = useRef<string | Blob | null>(null);
    const activeImageUrlRef = useRef<string>("");
    const activeReadabilityRef = useRef<boolean | null>(null);

    const runBrightnessAnalysis = (source: string | Blob, resolvedUrl: string, requestId: number) => {
        document.documentElement.dataset.bgReadability = "true";
        analyzeImageBrightness(source).then((res) => {
            if (!isMountedRef.current || requestCounterRef.current !== requestId)
                return;
            setIsBright(res.isBright);
            setUpperLuminance(res.upperLuminance);
            setWallpaperSample(res.topColor ? { url: resolvedUrl, color: res.topColor } : null);
            if (res.isBright) {
                document.documentElement.dataset.bgBright = "true";
            }
            else {
                delete document.documentElement.dataset.bgBright;
            }
        });
    };

    const clearBrightnessState = () => {
        delete document.documentElement.dataset.bgReadability;
        delete document.documentElement.dataset.bgBright;
        setIsBright(false);
        setUpperLuminance(0);
        setWallpaperSample(null);
    };

    const loadSettings = async (changedKey?: string) => {
        if (typeof window === "undefined")
            return;

        if (changedKey === "bg-cycle-mode" || changedKey === "bg-cycle-order" || changedKey === "bg-cycle-last") {
            if (isMountedRef.current) {
                setCycleMode(settings.getValue("bg-cycle-mode"));
            }
            return;
        }

        const savedOpacity = settings.getValue("bg-opacity");
        const savedBlur = settings.getValue("bg-blur");
        const savedDim = settings.getValue("bg-dim");
        const savedDimTouched = settings.get("bg-dim-touched") === "true";

        if (changedKey === "bg-opacity" || changedKey === "bg-blur" || changedKey === "bg-dim" || changedKey === "bg-dim-touched") {
            if (isMountedRef.current) {
                setOpacity(savedOpacity);
                setBlur(savedBlur);
                setDim(savedDim);
                setDimTouched(savedDimTouched);
            }
            return;
        }

        const type = settings.getValue("bg-type");
        const isReadabilityOn = settings.get("settings-bg-readability") !== "false";
        const savedCycleMode = settings.getValue("bg-cycle-mode");

        if (isMountedRef.current) {
            setBgType(type);
            setCycleMode(savedCycleMode);
            setOpacity(savedOpacity);
            setBlur(savedBlur);
            setDim(savedDim);
            setDimTouched(savedDimTouched);
            setSmartReadability(isReadabilityOn);
        }

        const sourceKey =
            type === "curated" ? `curated:${settings.get("bg-curated-url")}` :
                type === "url" ? `url:${settings.get("bg-url-link")}` :
                    type === "bing" ? "bing" :
                        type === "upload" ? "upload" :
                            "default";

        if (changedKey === "settings-bg-readability" && activeSourceKeyRef.current === sourceKey && activeReadabilityRef.current !== isReadabilityOn) {
            activeReadabilityRef.current = isReadabilityOn;
            if (type === "default" || !activeSourceRef.current) {
                clearBrightnessState();
                return;
            }
            if (isReadabilityOn) {
                const requestId = ++requestCounterRef.current;
                runBrightnessAnalysis(activeSourceRef.current, activeImageUrlRef.current, requestId);
            }
            else {
                clearBrightnessState();
            }
            return;
        }

        const currentRequestId = ++requestCounterRef.current;
        activeSourceKeyRef.current = sourceKey;
        activeReadabilityRef.current = isReadabilityOn;

        if (type !== "upload" && objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
            objectUrlRef.current = "";
        }

        let url = "";
        let creditsData: Credits | null = null;
        let sourceToAnalyze: string | Blob | null = null;

        if (type === "curated") {
            url = resolveCuratedWallpaperUrl(sanitizeUrl(settings.get("bg-curated-url") || "", { allowRelative: true }) ?? "");
            sourceToAnalyze = url || null;
            const savedCredits = settings.get("bg-curated-credits");
            if (savedCredits) {
                try {
                    const parsed = JSON.parse(savedCredits) as { name?: unknown; url?: unknown };
                    if (parsed && typeof parsed.name === "string") {
                        const safeCreditUrl = typeof parsed.url === "string" ? (sanitizeHttpUrl(parsed.url, false) ?? "") : "";
                        creditsData = { name: parsed.name, url: safeCreditUrl };
                    }
                }
                catch {
                    creditsData = null;
                }
            }
        }
        else if (type === "url") {
            url = sanitizeUrl(settings.get("bg-url-link") || "", { allowRelative: true }) ?? "";
            sourceToAnalyze = url || null;
        }
        else if (type === "bing") {
            const cached = getCachedBingWallpaper();
            if (cached?.url) {
                url = sanitizeUrl(cached.url, { allowRelative: true }) ?? "";
                sourceToAnalyze = url || null;
                creditsData = {
                    name: cached.title || cached.copyright,
                    url: sanitizeHttpUrl(cached.copyrightLink, false) ?? "",
                };
            }
            fetchBingWallpaper(false).then((data) => {
                if (!isMountedRef.current || requestCounterRef.current !== currentRequestId)
                    return;
                const safeDataUrl = data?.url ? sanitizeUrl(data.url, { allowRelative: true }) : null;
                if (safeDataUrl) {
                    activeSourceRef.current = safeDataUrl;
                    activeImageUrlRef.current = safeDataUrl;
                    setImageUrl(safeDataUrl);
                    setCredits({
                        name: data.title || data.copyright,
                        url: sanitizeHttpUrl(data.copyrightLink, false) ?? "",
                    });
                    document.documentElement.dataset.bgCustom = "true";
                    if (activeReadabilityRef.current) {
                        runBrightnessAnalysis(safeDataUrl, safeDataUrl, currentRequestId);
                    }
                    else {
                        clearBrightnessState();
                    }
                }
            }).catch((err) => {
                console.warn("BackgroundOverlay: Bing fetch failed", err);
            });
        }
        else if (type === "upload") {
            const blob = await getBackgroundBlob();
            if (currentRequestId !== requestCounterRef.current || !isMountedRef.current) {
                return;
            }
            if (blob) {
                sourceToAnalyze = blob;
                const oldUrl = objectUrlRef.current;
                const objUrl = URL.createObjectURL(blob);
                objectUrlRef.current = objUrl;
                url = objUrl;
                if (oldUrl) {
                    URL.revokeObjectURL(oldUrl);
                }
            }
        }

        if (currentRequestId !== requestCounterRef.current || !isMountedRef.current) {
            return;
        }

        activeSourceRef.current = sourceToAnalyze;
        activeImageUrlRef.current = url;
        setImageUrl(url);
        setCredits(creditsData);
        if (type !== "default" && url) {
            document.documentElement.dataset.bgCustom = "true";
            if (activeReadabilityRef.current && sourceToAnalyze) {
                runBrightnessAnalysis(sourceToAnalyze, url, currentRequestId);
            }
            else {
                clearBrightnessState();
            }
        }
        else {
            clearBrightnessState();
            delete document.documentElement.dataset.bgCustom;
        }
    };

    useEffect(() => {
        isMountedRef.current = true;
        maybeRunAutoCycle();
        void loadSettings();
        setMounted(true);
        const unsubscribe = settings.subscribe((key) => {
            if (key === "theme" || key.startsWith("bg-") || key === "settings-bg-readability") {
                void loadSettings(key);
            }
        });
        const handleVisibility = () => {
            if (document.visibilityState === "visible") {
                const mode = settings.getValue("bg-cycle-mode");
                if (mode === "hourly" || mode === "daily") {
                    maybeRunAutoCycle();
                }
            }
        };
        document.addEventListener("visibilitychange", handleVisibility);
        return () => {
            isMountedRef.current = false;
            delete document.documentElement.dataset.bgBright;
            delete document.documentElement.dataset.bgReadability;
            delete document.documentElement.dataset.bgCustom;
            unsubscribe();
            document.removeEventListener("visibilitychange", handleVisibility);
            if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
            }
        };
    }, []);

    const ASSIST_START = 0.35;
    const ASSIST_FULL = 0.75;
    const ASSIST_CEILING = 70;
    let effectiveDim = dim;
    if (smartReadability && !dimTouched && upperLuminance > ASSIST_START) {
        const assistStrength = Math.min(1, Math.max(0, (upperLuminance - ASSIST_START) / (ASSIST_FULL - ASSIST_START)));
        const autoAssist = Math.round(ASSIST_CEILING * assistStrength);
        effectiveDim = Math.max(dim, autoAssist);
    }

    const VEIL_START = 0.45;
    const VEIL_FULL = 0.85;
    const VEIL_CEILING = 35;
    const BRIGHTNESS_FLOOR = 0.7;
    let veil = 0;
    let imageBrightness = 1;
    if (smartReadability && upperLuminance > VEIL_START) {
        const t = Math.min(1, Math.max(0, (upperLuminance - VEIL_START) / (VEIL_FULL - VEIL_START)));
        veil = Math.round(VEIL_CEILING * t);
        imageBrightness = 1 - (1 - BRIGHTNESS_FLOOR) * t;
    }

    const totalDim = Math.min(92, effectiveDim + veil);
    const topOverlayOpacity = smartReadability ? (isBright ? 1 : 0.4) : 0;
    const tint = mounted && bgType !== "default" && smartReadability && wallpaperSample?.url === imageUrl
        ? getWallpaperTint(wallpaperSample.color, opacity, totalDim, imageBrightness, 0.35 * topOverlayOpacity)
        : DEFAULT_WALLPAPER_TINT;

    useEffect(() => {
        const root = document.documentElement;
        const themeColor = document.querySelector('meta[name="theme-color"]');
        // The tint only drives browser chrome. Debounce it so dragging the
        // opacity/dim sliders doesn't rewrite the root background and
        // theme-color meta on every frame.
        const timer = setTimeout(() => {
            if (tint === DEFAULT_WALLPAPER_TINT) {
                root.style.removeProperty("--browser-tint");
                themeColor?.setAttribute("content", DEFAULT_WALLPAPER_TINT);
                return;
            }
            root.style.setProperty("--browser-tint", tint);
            themeColor?.setAttribute("content", tint);
        }, 120);
        return () => clearTimeout(timer);
    }, [tint]);

    useEffect(() => () => {
        document.documentElement.style.removeProperty("--browser-tint");
        document.querySelector('meta[name="theme-color"]')?.setAttribute("content", DEFAULT_WALLPAPER_TINT);
    }, []);

    const safeCssUrl = imageUrl ? sanitizeCssUrl(imageUrl) : null;
    if (!mounted || bgType === "default" || !safeCssUrl)
        return null;

    const imageFilter = `${imageBrightness < 1 ? `brightness(${imageBrightness.toFixed(2)}) ` : ""}${blur > 0 ? `blur(${blur}px)` : "none"}`;
    const safeCreditHref = credits?.url ? sanitizeHttpUrl(credits.url, false) : null;
    const creditHref = safeCreditHref
        ? (safeCreditHref.includes("?")
            ? `${safeCreditHref}&utm_source=atrium&utm_medium=referral`
            : `${safeCreditHref}?utm_source=atrium&utm_medium=referral`)
        : null;
    const isArtistWork = bgType === "curated" && isArtistWallpaperUrl(imageUrl);
    const activeWallpaperMeta = bgType === "curated" ? findCuratedWallpaperByUrl(imageUrl) : undefined;
    const showQuickCycle = bgType === "curated" && (isArtistWork || cycleMode !== "off");
    const creditText = credits
        ? (bgType === "bing"
            ? credits.name
            : isArtistWork
                ? `Art by ${credits.name}`
                : `Photo by ${credits.name}`)
        : "";

    return (<>

      <div className="fixed inset-0 pointer-events-none -z-21 bg-[#030307]"/>

      <div className="fixed inset-0 pointer-events-none -z-20 bg-cover bg-center bg-visual-layer" style={{
            backgroundImage: `url("${safeCssUrl}")`,
            opacity: opacity / 100,
            filter: imageFilter,
            transform: blur > 0 ? "scale(1.03) translateZ(0)" : "translateZ(0)",
        }}/>

      <div className="fixed inset-0 pointer-events-none -z-19 bg-[#030307] bg-visual-layer" style={{
            opacity: totalDim / 100,
            transform: "translateZ(0)",
        }}/>

      <div className="fixed inset-0 pointer-events-none -z-18 bg-[radial-gradient(circle_at_center,transparent_55%,rgba(3,3,7,0.12)_80%,rgba(3,3,7,0.28)_100%)] bg-visual-layer" style={{
            opacity: opacity > 0 ? (totalDim === 0 && !smartReadability ? 0.2 : 0.75) : 0,
            transform: "translateZ(0)",
        }}/>

      <div className="fixed inset-0 pointer-events-none -z-17 bg-gradient-to-b from-[#030307]/35 via-[#030307]/12 to-transparent bg-visual-layer" style={{
            opacity: topOverlayOpacity,
            transform: "translateZ(0)",
        }}/>

      {((showCredits && credits) || showQuickCycle) && (
        <div className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 mb-[var(--safe-area-bottom)] ml-[var(--safe-area-left)] z-10 pointer-events-auto animate-fade-in-up flex items-center gap-1.5">
          {showCredits && credits && (creditHref ? (
            <a
              href={creditHref}
              target="_blank"
              rel="noopener noreferrer"
              title={activeWallpaperMeta ? `${activeWallpaperMeta.name} — ${creditText}` : creditText}
              className="inline-flex items-center px-2.5 py-1.5 sm:py-1 rounded-full bg-[var(--glass-bg)] hover:bg-[var(--glass-bg-dropdown)] border border-[var(--glass-border)]/70 backdrop-blur-sm text-[11px] font-normal leading-tight text-[var(--foreground)]/75 hover:text-[var(--foreground)] transition-all duration-200 select-none shadow-sm focus-visible:outline-none focus-visible:ring-1.5 focus-visible:ring-[var(--accent)]"
            >
              <span className="truncate max-w-[160px] sm:max-w-[340px]">
                {creditText}
              </span>
            </a>
          ) : (
            <span
              title={activeWallpaperMeta ? `${activeWallpaperMeta.name} — ${creditText}` : creditText}
              className="inline-flex items-center px-2.5 py-1.5 sm:py-1 rounded-full bg-[var(--glass-bg)] border border-[var(--glass-border)]/70 backdrop-blur-sm text-[11px] font-normal leading-tight text-[var(--foreground)]/75 select-none shadow-sm"
            >
              <span className="truncate max-w-[160px] sm:max-w-[340px]">
                {creditText}
              </span>
            </span>
          ))}

          {showQuickCycle && (
            <div className="inline-flex items-center rounded-full bg-[var(--glass-bg)] border border-[var(--glass-border)]/70 backdrop-blur-sm shadow-sm overflow-hidden">
              <button
                type="button"
                aria-label="Previous wallpaper"
                title="Previous wallpaper"
                onClick={() => cycleActiveWallpaper({ direction: -1, order: "sequential", pool: "auto" })}
                className="p-1.5 sm:p-1 text-[var(--foreground)]/70 hover:text-[var(--foreground)] hover:bg-[var(--glass-bg-dropdown)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1.5 focus-visible:ring-[var(--accent)]"
              >
                <ChevronLeft className="w-3.5 h-3.5"/>
              </button>
              <span aria-hidden="true" className="w-px h-3 bg-[var(--glass-border)]/70"/>
              <button
                type="button"
                aria-label="Next wallpaper"
                title="Next wallpaper"
                onClick={() => cycleActiveWallpaper({ direction: 1, order: "sequential", pool: "auto" })}
                className="p-1.5 sm:p-1 text-[var(--foreground)]/70 hover:text-[var(--foreground)] hover:bg-[var(--glass-bg-dropdown)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1.5 focus-visible:ring-[var(--accent)]"
              >
                <ChevronRight className="w-3.5 h-3.5"/>
              </button>
            </div>
          )}
        </div>
      )}
    </>);
}
