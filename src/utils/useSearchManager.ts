import { useState, useCallback, useEffect } from "react";
import { ENGINES, type SearchEngine } from "@/config/searchEngines";
import { settings } from "./settings";
import { SETTINGS_SCHEMA } from "./settingsSchema";
import { CUSTOM_ENGINE_MAX, CUSTOM_BANGS_MAX, type CustomEngine, type CustomBang } from "@/settings/types";
import { sanitizeHexColor, sanitizeHttpUrl } from "./url";

export type SearchBarShape = "pill" | "rounded" | "sharp";
export type SearchBarStyle = "glass" | "solid";
export type SearchBarColor = "default" | "accent" | "sage" | "violet" | "amber" | "rose" | "cyan" | "custom";

function generateUniqueId(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function toSearchEngine(custom: CustomEngine): SearchEngine {
    return {
        ...custom,
        privacyLabel: custom.privacyLabel || "Custom",
        privacyLevel: custom.privacyLevel || "custom",
        privacyDetail: custom.privacyDetail || "Custom search provider",
    };
}

export function useSearchManager() {
    const [searchEngineId, setSearchEngineIdState] = useState(() => {
        if (typeof window === "undefined")
            return "google";
        return settings.get("search-engine-id", "google");
    });
    const [openInNewTab, setOpenInNewTabState] = useState(() => {
        if (typeof window === "undefined")
            return false;
        return settings.get("settings-search-new-tab") === "true";
    });
    const [autoFocus, setAutoFocusState] = useState(() => {
        if (typeof window === "undefined")
            return true;
        return settings.get("settings-search-autofocus") !== "false";
    });
    const [searchBarShape, setSearchBarShapeState] = useState<SearchBarShape>(() => {
        if (typeof window === "undefined")
            return "pill";
        return settings.getValue("search-bar-shape");
    });
    const [searchBarStyle, setSearchBarStyleState] = useState<SearchBarStyle>(() => {
        if (typeof window === "undefined")
            return "glass";
        return settings.getValue("search-bar-style");
    });
    const [searchBarColor, setSearchBarColorState] = useState<SearchBarColor>(() => {
        if (typeof window === "undefined")
            return "default";
        return settings.getValue("search-bar-color");
    });
    const [searchBarCustomColor, setSearchBarCustomColorState] = useState<string>(() => {
        if (typeof window === "undefined")
            return "#7ca38e";
        return settings.getValue("search-bar-custom-color");
    });
    const [customEngines, setCustomEngines] = useState<CustomEngine[]>(() => {
        if (typeof window === "undefined")
            return [];
        return settings.getValue("custom-engines");
    });
    const [customBangs, setCustomBangs] = useState<CustomBang[]>(() => {
        if (typeof window === "undefined")
            return [];
        return settings.getValue("custom-bangs");
    });
    const [deletedEngineIds, setDeletedEngineIds] = useState<string[]>(() => {
        if (typeof window === "undefined")
            return [];
        try {
            const saved = settings.get("deleted-engines");
            if (saved)
                return SETTINGS_SCHEMA["deleted-engines"].parse(saved);
            const oldDisabled = settings.get("disabled-engines");
            if (oldDisabled) {
                const parsed = SETTINGS_SCHEMA["deleted-engines"].parse(oldDisabled);
                settings.set("deleted-engines", JSON.stringify(parsed));
                settings.remove("disabled-engines");
                return parsed;
            }
        }
        catch { }
        return [];
    });
    const [deletedBangs, setDeletedBangs] = useState<string[]>(() => {
        if (typeof window === "undefined")
            return [];
        return settings.getValue("deleted-bangs");
    });

    useEffect(() => {
        const handleUpdate = () => {
            setSearchEngineIdState(settings.get("search-engine-id", "google"));
            setOpenInNewTabState(settings.get("settings-search-new-tab") === "true");
            setAutoFocusState(settings.get("settings-search-autofocus") !== "false");
            setSearchBarShapeState(settings.getValue("search-bar-shape"));
            setSearchBarStyleState(settings.getValue("search-bar-style"));
            setSearchBarColorState(settings.getValue("search-bar-color"));
            setSearchBarCustomColorState(settings.getValue("search-bar-custom-color"));
            setCustomEngines(settings.getValue("custom-engines"));
            setCustomBangs(settings.getValue("custom-bangs"));
            setDeletedEngineIds(settings.getValue("deleted-engines"));
            setDeletedBangs(settings.getValue("deleted-bangs"));
        };
        const unsubscribe = settings.subscribe((key) => {
            if (key === "search-engine-id" ||
                key === "settings-search-new-tab" ||
                key === "settings-search-autofocus" ||
                key === "search-bar-shape" ||
                key === "search-bar-style" ||
                key === "search-bar-color" ||
                key === "search-bar-custom-color" ||
                key === "custom-engines" ||
                key === "custom-bangs" ||
                key === "deleted-engines" ||
                key === "deleted-bangs") {
                handleUpdate();
            }
        });
        return unsubscribe;
    }, []);

    const setSearchBarShape = useCallback((shape: SearchBarShape) => {
        setSearchBarShapeState(shape);
        settings.set("search-bar-shape", shape);
    }, []);
    const setSearchBarStyle = useCallback((style: SearchBarStyle) => {
        setSearchBarStyleState(style);
        settings.set("search-bar-style", style);
    }, []);
    const setSearchBarColor = useCallback((color: SearchBarColor) => {
        setSearchBarColorState(color);
        settings.set("search-bar-color", color);
    }, []);
    const setSearchBarCustomColor = useCallback((hex: string) => {
        const safe = sanitizeHexColor(hex, "#7ca38e");
        setSearchBarCustomColorState(safe);
        settings.set("search-bar-custom-color", safe);
    }, []);
    const setSearchEngineId = useCallback((id: string) => {
        setSearchEngineIdState(id);
        settings.set("search-engine-id", id);
    }, []);
    const setOpenInNewTab = useCallback((val: boolean) => {
        setOpenInNewTabState(val);
        settings.set("settings-search-new-tab", val ? "true" : "false");
    }, []);
    const setAutoFocus = useCallback((val: boolean) => {
        setAutoFocusState(val);
        settings.set("settings-search-autofocus", val ? "true" : "false");
    }, []);
    const saveCustomEnginesList = useCallback((updated: CustomEngine[]): boolean => {
        if (!settings.set("custom-engines", JSON.stringify(updated)))
            return false;
        setCustomEngines(updated);
        return true;
    }, []);
    const deleteEngine = useCallback((id: string) => {
        const currentEngines = typeof window === "undefined" ? customEngines : settings.getValue("custom-engines");
        const currentDeleted = typeof window === "undefined" ? deletedEngineIds : settings.getValue("deleted-engines");
        if (!ENGINES.some((e) => e.id === id)) {
            const updatedCustom = currentEngines.filter((e) => e.id !== id);
            if (!saveCustomEnginesList(updatedCustom))
                return;
        }
        else {
            const updatedDeleted = Array.from(new Set([...currentDeleted, id]));
            if (!settings.set("deleted-engines", JSON.stringify(updatedDeleted)))
                return;
            setDeletedEngineIds(updatedDeleted);
        }
        if (searchEngineId === id) {
            const remaining = [...ENGINES, ...currentEngines.map(toSearchEngine)].filter((e) => e.id !== id && !currentDeleted.includes(e.id));
            if (remaining.length > 0) {
                setSearchEngineId(remaining[0].id);
            }
            else {
                setSearchEngineId("google");
            }
        }
    }, [searchEngineId, customEngines, deletedEngineIds, setSearchEngineId, saveCustomEnginesList]);
    const restoreDefaultEngines = useCallback(() => {
        setDeletedEngineIds([]);
        settings.remove("deleted-engines");
    }, []);
    const saveCustomEngine = useCallback((name: string, url: string, editingId?: string | null): {
        success: boolean;
        error?: string;
    } => {
        if (!name.trim())
            return { success: false, error: "Engine name cannot be empty." };
        if (!url.trim())
            return { success: false, error: "Search URL cannot be empty." };
        const formattedUrl = sanitizeHttpUrl(url, true);
        if (!formattedUrl)
            return { success: false, error: "Please enter a valid http:// or https:// search URL." };
        let domain = "";
        try {
            domain = new URL(formattedUrl).hostname;
        }
        catch {
            domain = "example.com";
        }
        const currentEngines = typeof window === "undefined" ? customEngines : settings.getValue("custom-engines");
        let updated: CustomEngine[];
        if (editingId) {
            updated = currentEngines.map((e) => e.id === editingId
                ? { ...e, name: name.trim(), url: formattedUrl, domain }
                : e);
        }
        else {
            if (currentEngines.length >= CUSTOM_ENGINE_MAX)
                return { success: false, error: `Maximum of ${CUSTOM_ENGINE_MAX} custom engines reached.` };
            const newEngine: CustomEngine = {
                id: generateUniqueId("custom"),
                name: name.trim(),
                url: formattedUrl,
                domain,
            };
            updated = [...currentEngines, newEngine];
        }
        if (!saveCustomEnginesList(updated)) {
            return {
                success: false,
                error: "Could not save custom search engine. Browser storage may be full or unavailable. Free up space and try again.",
            };
        }
        return { success: true };
    }, [customEngines, saveCustomEnginesList]);
    const moveCustomEngine = useCallback((index: number, direction: "up" | "down") => {
        const currentEngines = typeof window === "undefined" ? customEngines : settings.getValue("custom-engines");
        const updated = [...currentEngines];
        const targetIdx = direction === "up" ? index - 1 : index + 1;
        if (index < 0 || index >= updated.length || targetIdx < 0 || targetIdx >= updated.length)
            return;
        const temp = updated[index];
        updated[index] = updated[targetIdx];
        updated[targetIdx] = temp;
        saveCustomEnginesList(updated);
    }, [customEngines, saveCustomEnginesList]);
    const saveCustomBangsList = useCallback((updated: CustomBang[]): boolean => {
        if (!settings.set("custom-bangs", JSON.stringify(updated)))
            return false;
        setCustomBangs(updated);
        return true;
    }, []);
    const saveCustomBang = useCallback((bang: string, name: string, url: string, editingId?: string | null): {
        success: boolean;
        error?: string;
    } => {
        const cleanBang = bang.trim().toLowerCase();
        const normalizedBang = cleanBang.startsWith("!") ? cleanBang : `!${cleanBang}`;
        if (normalizedBang.length <= 1) {
            return { success: false, error: "Shortcut trigger cannot be empty." };
        }
        if (/\s/.test(normalizedBang)) {
            return { success: false, error: "Shortcut trigger cannot contain spaces." };
        }
        if (!name.trim()) {
            return { success: false, error: "Name cannot be empty." };
        }
        if (!url.trim()) {
            return { success: false, error: "Search URL cannot be empty." };
        }
        const formattedUrl = sanitizeHttpUrl(url, true);
        if (!formattedUrl) {
            return { success: false, error: "Please enter a valid http:// or https:// search URL." };
        }
        let domain = "";
        try {
            domain = new URL(formattedUrl).hostname;
        }
        catch {
            domain = "example.com";
        }
        const currentBangs = typeof window === "undefined" ? customBangs : settings.getValue("custom-bangs");
        const isDuplicate = currentBangs.some((b) => b.bang.toLowerCase() === normalizedBang && b.id !== editingId);
        if (isDuplicate) {
            return { success: false, error: `A custom bang with trigger ${normalizedBang} already exists.` };
        }
        let updated: CustomBang[];
        if (editingId) {
            updated = currentBangs.map((b) => b.id === editingId
                ? { ...b, bang: normalizedBang, name: name.trim(), url: formattedUrl, domain }
                : b);
        }
        else {
            if (currentBangs.length >= CUSTOM_BANGS_MAX) {
                return { success: false, error: `Maximum of ${CUSTOM_BANGS_MAX} custom bangs reached.` };
            }
            const newBang: CustomBang = {
                id: generateUniqueId("bang"),
                bang: normalizedBang,
                name: name.trim(),
                url: formattedUrl,
                domain,
            };
            updated = [...currentBangs, newBang];
        }
        if (!saveCustomBangsList(updated)) {
            return {
                success: false,
                error: "Could not save custom bang. Browser storage may be full or unavailable. Free up space and try again.",
            };
        }
        return { success: true };
    }, [customBangs, saveCustomBangsList]);
    const deleteCustomBang = useCallback((id: string) => {
        const currentBangs = typeof window === "undefined" ? customBangs : settings.getValue("custom-bangs");
        const updated = currentBangs.filter((b) => b.id !== id);
        saveCustomBangsList(updated);
    }, [customBangs, saveCustomBangsList]);
    const deleteDefaultBang = useCallback((bangToken: string, aliases: string[] = []) => {
        const lower = bangToken.toLowerCase();
        const aliasLowers = aliases.map((a) => a.toLowerCase());
        const toAdd = [lower, ...aliasLowers];
        const currentDeleted = typeof window === "undefined" ? deletedBangs : settings.getValue("deleted-bangs");
        const updated = Array.from(new Set([...currentDeleted, ...toAdd]));
        if (!settings.set("deleted-bangs", JSON.stringify(updated)))
            return;
        setDeletedBangs(updated);
    }, [deletedBangs]);
    const restoreDefaultBangs = useCallback(() => {
        setDeletedBangs([]);
        settings.remove("deleted-bangs");
    }, []);
    const availableEngines: SearchEngine[] = [...ENGINES, ...customEngines.map(toSearchEngine)].filter((e) => !deletedEngineIds.includes(e.id));

    return {
        searchEngineId,
        setSearchEngineId,
        openInNewTab,
        setOpenInNewTab,
        autoFocus,
        setAutoFocus,
        searchBarShape,
        setSearchBarShape,
        searchBarStyle,
        setSearchBarStyle,
        searchBarColor,
        setSearchBarColor,
        searchBarCustomColor,
        setSearchBarCustomColor,
        customEngines,
        customBangs,
        deletedEngineIds,
        deletedBangs,
        availableEngines,
        deleteEngine,
        restoreDefaultEngines,
        saveCustomEngine,
        moveCustomEngine,
        saveCustomBang,
        deleteCustomBang,
        deleteDefaultBang,
        restoreDefaultBangs,
    };
}
