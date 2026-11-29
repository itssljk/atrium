import { useEffect, useState, useCallback, useRef, type ChangeEvent } from "react";
import { saveBackgroundBlob, clearBackgroundBlob, getBackgroundBlob, DEFAULT_BG_SETTINGS } from "./backgroundDb";
import { settings } from "./settings";
import type { BgCycleMode, BgCycleOrder } from "./settingsSchema";
import { fetchBingWallpaper, getCachedBingWallpaper, type BingWallpaperData } from "./bingWallpaper";
import { ASCII_BACKGROUNDS, HALFTONE_BACKGROUNDS, isAsciiWallpaperUrl, isHalftoneWallpaperUrl } from "./backgrounds";
import { cycleActiveWallpaper, applyCuratedWallpaper, type WallpaperCyclePool } from "./wallpaperCycle";
import { sanitizeHttpUrl } from "./url";

export type BgType = "default" | "curated" | "upload" | "url" | "bing";
export type CuratedCollection = "all" | "ascii" | "halftone";

const MAX_WALLPAPER_BYTES = 25 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = new Set([
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
    "image/gif",
    "image/avif",
]);

export function useBackgroundManager(isBackgroundPaneActive = true) {
    const [bgType, setBgTypeState] = useState<BgType>(() => {
        if (typeof window === "undefined")
            return DEFAULT_BG_SETTINGS.type;
        return settings.getValue("bg-type");
    });
    const [bgCuratedUrl, setBgCuratedUrlState] = useState(() => {
        if (typeof window === "undefined")
            return DEFAULT_BG_SETTINGS.curatedUrl;
        return settings.getValue("bg-curated-url");
    });
    const [bgCycleMode, setBgCycleModeState] = useState<BgCycleMode>(() => {
        if (typeof window === "undefined")
            return "off";
        return settings.getValue("bg-cycle-mode");
    });
    const [bgCycleOrder, setBgCycleOrderState] = useState<BgCycleOrder>(() => {
        if (typeof window === "undefined")
            return "sequential";
        return settings.getValue("bg-cycle-order");
    });
    const [bgUrlLink, setBgUrlLinkState] = useState(() => {
        if (typeof window === "undefined")
            return DEFAULT_BG_SETTINGS.urlLink;
        return settings.getValue("bg-url-link");
    });
    const [bgOpacity, setBgOpacityState] = useState(() => {
        if (typeof window === "undefined")
            return DEFAULT_BG_SETTINGS.opacity;
        return settings.getValue("bg-opacity");
    });
    const [bgBlur, setBgBlurState] = useState(() => {
        if (typeof window === "undefined")
            return DEFAULT_BG_SETTINGS.blur;
        return settings.getValue("bg-blur");
    });
    const [bgDim, setBgDimState] = useState(() => {
        if (typeof window === "undefined")
            return DEFAULT_BG_SETTINGS.dim;
        return settings.getValue("bg-dim");
    });
    const [bgDimTouched, setBgDimTouchedState] = useState(() => {
        if (typeof window === "undefined")
            return false;
        return settings.get("bg-dim-touched") === "true";
    });
    const [smartReadability, setSmartReadabilityState] = useState(() => {
        if (typeof window === "undefined")
            return true;
        return settings.get("settings-bg-readability") !== "false";
    });
    const [hasUpload, setHasUpload] = useState(false);
    const [uploadPreview, setUploadPreview] = useState<string | null>(null);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [curatedCollection, setCuratedCollection] = useState<CuratedCollection>(() => {
        if (typeof window === "undefined")
            return "all";
        const current = settings.getValue("bg-curated-url");
        if (isHalftoneWallpaperUrl(current))
            return "halftone";
        if (isAsciiWallpaperUrl(current))
            return "ascii";
        return "all";
    });
    const [bingData, setBingData] = useState<BingWallpaperData | null>(() => getCachedBingWallpaper());
    const [bingLoading, setBingLoading] = useState(false);
    const [bingError, setBingError] = useState<string | null>(null);

    const mountedRef = useRef(true);
    const loadedUploadRef = useRef(false);

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
        };
    }, []);

    useEffect(() => {
        return settings.subscribe((key) => {
            switch (key) {
                case "bg-type":
                    setBgTypeState(settings.getValue("bg-type"));
                    break;
                case "bg-curated-url": {
                    const nextUrl = settings.getValue("bg-curated-url");
                    setBgCuratedUrlState(nextUrl);
                    break;
                }
                case "bg-cycle-mode":
                    setBgCycleModeState(settings.getValue("bg-cycle-mode"));
                    break;
                case "bg-cycle-order":
                    setBgCycleOrderState(settings.getValue("bg-cycle-order"));
                    break;
                case "bg-url-link":
                    setBgUrlLinkState(settings.getValue("bg-url-link"));
                    break;
                case "bg-opacity":
                    setBgOpacityState(settings.getValue("bg-opacity"));
                    break;
                case "bg-blur":
                    setBgBlurState(settings.getValue("bg-blur"));
                    break;
                case "bg-dim":
                    setBgDimState(settings.getValue("bg-dim"));
                    break;
                case "bg-dim-touched":
                    setBgDimTouchedState(settings.get("bg-dim-touched") === "true");
                    break;
                case "settings-bg-readability":
                    setSmartReadabilityState(settings.get("settings-bg-readability") !== "false");
                    break;
            }
        });
    }, []);

    useEffect(() => {
        return () => {
            if (uploadPreview) {
                URL.revokeObjectURL(uploadPreview);
            }
        };
    }, [uploadPreview]);

    useEffect(() => {
        if (typeof window === "undefined" || loadedUploadRef.current)
            return;
        if (!isBackgroundPaneActive && bgType !== "upload")
            return;
        loadedUploadRef.current = true;
        let active = true;
        let finished = false;
        getBackgroundBlob().then((blob) => {
            finished = true;
            if (!active || !blob)
                return;
            setHasUpload(true);
            setUploadPreview(URL.createObjectURL(blob));
        }).catch(() => {
            if (!active) {
                loadedUploadRef.current = false;
            }
        });
        return () => {
            active = false;
            if (!finished) {
                loadedUploadRef.current = false;
            }
        };
    }, [isBackgroundPaneActive, bgType]);

    const setBgType = useCallback((type: BgType) => {
        setBgTypeState(type);
        settings.set("bg-type", type);
    }, []);

    const selectCurated = useCallback((url: string, photographer: string, profileUrl: string) => {
        setBgCuratedUrlState(url);
        settings.set("bg-curated-url", url);
        const safeProfileUrl = sanitizeHttpUrl(profileUrl, false) ?? "";
        const credits = JSON.stringify({ name: photographer, url: safeProfileUrl });
        settings.set("bg-curated-credits", credits);
        settings.set("bg-cycle-last", String(Date.now()));
        setBgType("curated");
    }, [setBgType]);

    const cycleWallpaper = useCallback((direction: 1 | -1 | "random" = 1, pool: WallpaperCyclePool = "auto") => {
        const next = cycleActiveWallpaper({
            direction,
            order: direction === "random" ? "shuffle" : "sequential",
            pool,
        });
        setBgCuratedUrlState(next.url);
        setBgTypeState("curated");
        return next;
    }, []);

    const setBgCycleMode = useCallback((mode: BgCycleMode) => {
        setBgCycleModeState(mode);
        settings.set("bg-cycle-mode", mode);
        if (mode !== "off") {
            settings.set("bg-cycle-last", String(Date.now()));
            const currentUrl = settings.getValue("bg-curated-url");
            if (settings.getValue("bg-type") !== "curated" || !currentUrl) {
                const seed = curatedCollection === "halftone" ? HALFTONE_BACKGROUNDS[0] : ASCII_BACKGROUNDS[0];
                applyCuratedWallpaper(seed);
                setBgCuratedUrlState(seed.url);
                setBgTypeState("curated");
            }
        }
    }, [curatedCollection]);

    const setBgCycleOrder = useCallback((order: BgCycleOrder) => {
        setBgCycleOrderState(order);
        settings.set("bg-cycle-order", order);
    }, []);

    const setUrlLink = useCallback((url: string) => {
        setBgUrlLinkState(url);
        if (url === "") {
            settings.set("bg-url-link", "");
            return;
        }
        const safeUrl = sanitizeHttpUrl(url, false);
        if (safeUrl) {
            settings.set("bg-url-link", safeUrl);
        }
    }, []);

    const setOpacity = useCallback((val: number) => {
        const clamped = Math.max(10, Math.min(100, Math.round(val)));
        setBgOpacityState(clamped);
        settings.set("bg-opacity", clamped.toString());
    }, []);

    const setBlur = useCallback((val: number) => {
        const clamped = Math.max(0, Math.min(20, Math.round(val)));
        setBgBlurState(clamped);
        settings.set("bg-blur", clamped.toString());
    }, []);

    const setDim = useCallback((val: number) => {
        const clamped = Math.max(0, Math.min(90, Math.round(val)));
        setBgDimState(clamped);
        settings.set("bg-dim", clamped.toString());
        if (!bgDimTouched) {
            setBgDimTouchedState(true);
            settings.set("bg-dim-touched", "true");
        }
    }, [bgDimTouched]);

    const setSmartReadability = useCallback((val: boolean) => {
        setSmartReadabilityState(val);
        settings.set("settings-bg-readability", val ? "true" : "false");
    }, []);

    const uploadFile = useCallback(async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.currentTarget.value = "";
        if (!file)
            return;
        setUploadError(null);
        if (file.type === "image/svg+xml" || !ALLOWED_UPLOAD_TYPES.has(file.type)) {
            setUploadError("Please upload a PNG, JPG, WEBP, AVIF, or GIF image.");
            return;
        }
        if (file.size > MAX_WALLPAPER_BYTES) {
            setUploadError("Image is too large (max 25 MB).");
            return;
        }
        try {
            const savedBlob = await saveBackgroundBlob(file);
            if (!mountedRef.current)
                return;
            loadedUploadRef.current = true;
            setHasUpload(true);
            setUploadPreview(URL.createObjectURL(savedBlob));
            setBgType("upload");
        }
        catch (err) {
            console.error("Error saving background:", err);
            if (mountedRef.current) {
                setUploadError("Failed to save background image locally.");
            }
        }
    }, [setBgType]);

    const removeUpload = useCallback(async () => {
        try {
            await clearBackgroundBlob();
            if (!mountedRef.current)
                return;
            setHasUpload(false);
            setUploadPreview(null);
            if (bgType === "upload") {
                setBgType("default");
            }
        }
        catch (err) {
            console.error("Error clearing background:", err);
        }
    }, [bgType, setBgType]);

    const loadBingWallpaper = useCallback(async (forceRefresh = false) => {
        setBingLoading(true);
        setBingError(null);
        try {
            const data = await fetchBingWallpaper(forceRefresh);
            if (mountedRef.current) {
                setBingData(data);
            }
        }
        catch (err) {
            console.error("Failed to load Bing wallpaper:", err);
            if (mountedRef.current) {
                const msg = err instanceof Error ? err.message : "Failed to load Bing Daily Wallpaper.";
                setBingError(msg);
            }
        }
        finally {
            if (mountedRef.current) {
                setBingLoading(false);
            }
        }
    }, []);

    const selectBing = useCallback(async () => {
        setBgType("bing");
        if (!bingData) {
            await loadBingWallpaper(false);
        }
    }, [setBgType, bingData, loadBingWallpaper]);

    useEffect(() => {
        if (bgType === "bing" && !bingData) {
            void loadBingWallpaper(false);
        }
    }, [bgType, bingData, loadBingWallpaper]);

    return {
        bgType,
        setBgType,
        bgCuratedUrl,
        selectCurated,
        bgCycleMode,
        setBgCycleMode,
        bgCycleOrder,
        setBgCycleOrder,
        cycleWallpaper,
        bgUrlLink,
        setUrlLink,
        bgOpacity,
        setOpacity,
        bgBlur,
        setBlur,
        bgDim,
        setDim,
        bgDimTouched,
        smartReadability,
        setSmartReadability,
        hasUpload,
        uploadPreview,
        uploadError,
        uploadFile,
        removeUpload,
        curatedCollection,
        setCuratedCollection,
        bingData,
        bingLoading,
        bingError,
        loadBingWallpaper,
        selectBing,
    };
}
