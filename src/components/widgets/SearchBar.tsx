"use client";
import { useEffect, useId, useRef, useState, useCallback, useMemo } from "react";
import type { CSSProperties, KeyboardEvent, MouseEvent } from "react";
import Check from "@/components/icons/check.svg?react";
import ChevronDown from "@/components/icons/chevron-down.svg?react";
import ChevronRight from "@/components/icons/chevron-right.svg?react";
import Search from "@/components/icons/search.svg?react";
import SlidersHorizontal from "@/components/icons/sliders-horizontal.svg?react";
import X from "@/components/icons/x.svg?react";
import { openSettingsDrawer } from "@/utils/useSettingsDrawer";
import { settings } from "@/utils/settings";
import { ENGINES, getEngines, fetchSuggestionsForEngine, supportsRemoteSuggestions, faviconUrl, parseSearchQuery, detectBang, getBangSuggestions, loadCustomBangs, loadDeletedBangs, DEFAULT_WEB_ENGINE_ID, type SearchEngine } from "@/config/searchEngines";
import type { CustomBang } from "@/settings/types";
import { ACCENT_PRESETS } from "@/utils/accent";
import type { SearchBarShape, SearchBarStyle, SearchBarColor } from "@/utils/useSearchManager";
import { sanitizeHexColor, sanitizeHttpUrl } from "@/utils/url";

export type SuggestionItem = {
    type: "query";
    text: string;
} | {
    type: "bang";
    bang: string;
    name: string;
    domain: string;
    isCustom?: boolean;
};

function hasOpenModalDialog(): boolean {
    if (typeof document === "undefined")
        return false;
    const dialogs = document.querySelectorAll('[role="dialog"], dialog[open]');
    for (const el of dialogs) {
        if (!el.closest("[inert]"))
            return true;
    }
    return false;
}

export default function SearchBar() {
    const listboxId = useId();
    const engineListboxId = useId();
    const [query, setQuery] = useState("");
    const [isMounted, setIsMounted] = useState(false);
    const [selectedEngineId, setSelectedEngineId] = useState(DEFAULT_WEB_ENGINE_ID);
    const [faviconError, setFaviconError] = useState(false);
    const [bangFaviconError, setBangFaviconError] = useState(false);
    const [failedFavicons, setFailedFavicons] = useState<Record<string, boolean>>({});
    const [shape, setShape] = useState<SearchBarShape>(() => {
        if (typeof window === "undefined")
            return "pill";
        const saved = settings.get("search-bar-shape");
        return saved === "rounded" || saved === "sharp" ? saved : "pill";
    });
    const [searchStyle, setSearchStyle] = useState<SearchBarStyle>(() => {
        if (typeof window === "undefined")
            return "glass";
        const saved = settings.get("search-bar-style");
        return saved === "solid" ? "solid" : "glass";
    });
    const [searchColor, setSearchColor] = useState<SearchBarColor>(() => {
        if (typeof window === "undefined")
            return "default";
        const saved = settings.get("search-bar-color");
        const valid: SearchBarColor[] = ["default", "accent", "sage", "violet", "amber", "rose", "cyan", "custom"];
        if (saved && valid.includes(saved as SearchBarColor))
            return saved as SearchBarColor;
        return "default";
    });
    const [customColor, setCustomColor] = useState<string>(() => {
        if (typeof window === "undefined")
            return "#7ca38e";
        return sanitizeHexColor(settings.get("search-bar-custom-color", "#7ca38e"), "#7ca38e");
    });
    const [engines, setEngines] = useState<SearchEngine[]>(() => {
        if (typeof window === "undefined")
            return ENGINES;
        return getEngines();
    });
    const [customBangs, setCustomBangs] = useState<CustomBang[]>(() => {
        if (typeof window === "undefined")
            return [];
        return loadCustomBangs();
    });
    const [deletedBangs, setDeletedBangs] = useState<string[]>(() => {
        if (typeof window === "undefined")
            return [];
        return loadDeletedBangs();
    });

    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const engineOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);
    const suggestTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const suggestAbortRef = useRef<AbortController | null>(null);
    const suggestRequestIdRef = useRef(0);
    const dismissedRef = useRef(false);
    const [suggestionState, setSuggestionState] = useState<{
        key: string;
        items: SuggestionItem[];
    }>({ key: "", items: [] });
    const [activeIndex, setActiveIndex] = useState(-1);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [isEngineMenuOpen, setIsEngineMenuOpen] = useState(false);
    const [engineMenuIndex, setEngineMenuIndex] = useState(0);
    const [isSearchFocused, setIsSearchFocused] = useState(() => {
        if (typeof window === "undefined")
            return false;
        return settings.get("settings-search-autofocus") !== "false" && !hasOpenModalDialog();
    });

    const activeEngine = engines.find((item) => item.id === selectedEngineId) || engines[0];
    const trimmedQuery = query.trim();
    const activeSuggestionKey = `${activeEngine.id}\0${trimmedQuery}`;
    const activeSuggestions = suggestionState.key === activeSuggestionKey ? suggestionState.items : [];
    const detectedBang = useMemo(() => {
        return detectBang(query, engines, customBangs, deletedBangs);
    }, [query, engines, customBangs, deletedBangs]);
    const [shortcutLabel, setShortcutLabel] = useState("/");

    const cancelPendingSuggestions = useCallback(() => {
        if (suggestTimer.current !== undefined) {
            clearTimeout(suggestTimer.current);
            suggestTimer.current = undefined;
        }
        if (suggestAbortRef.current) {
            suggestAbortRef.current.abort();
            suggestAbortRef.current = null;
        }
        suggestRequestIdRef.current += 1;
    }, []);

    const closeSuggestions = useCallback(() => {
        setShowSuggestions(false);
        setActiveIndex(-1);
    }, []);

    const dismissSuggestions = useCallback(() => {
        dismissedRef.current = true;
        cancelPendingSuggestions();
        closeSuggestions();
    }, [cancelPendingSuggestions, closeSuggestions]);

    useEffect(() => {
        if (!isMounted)
            return;
        cancelPendingSuggestions();
        if (dismissedRef.current)
            return;
        let active = true;
        const requestId = suggestRequestIdRef.current;
        const trimmed = trimmedQuery;
        if (trimmed.startsWith("!") && !trimmed.includes(" ")) {
            const bangMatches = getBangSuggestions(trimmed, 6, customBangs, deletedBangs);
            if (bangMatches.length > 0) {
                setSuggestionState({
                    key: activeSuggestionKey,
                    items: bangMatches.map((b) => ({ type: "bang" as const, ...b })),
                });
                setShowSuggestions(true);
                setActiveIndex(-1);
            }
            else {
                setSuggestionState({ key: "", items: [] });
                setShowSuggestions(false);
                setActiveIndex(-1);
            }
            return;
        }
        if (trimmed.startsWith("!") || detectedBang?.isTrailing) {
            setSuggestionState({ key: "", items: [] });
            setShowSuggestions(false);
            setActiveIndex(-1);
            return;
        }
        if (!trimmed || trimmed.length < 2) {
            setSuggestionState({ key: "", items: [] });
            setShowSuggestions(false);
            setActiveIndex(-1);
            return;
        }
        if (!activeEngine || !supportsRemoteSuggestions(activeEngine)) {
            setSuggestionState({ key: "", items: [] });
            setShowSuggestions(false);
            setActiveIndex(-1);
            return;
        }
        setSuggestionState((prev) => (prev.key === activeSuggestionKey ? prev : { key: "", items: [] }));
        setActiveIndex(-1);
        setShowSuggestions(false);
        const controller = new AbortController();
        suggestAbortRef.current = controller;
        suggestTimer.current = setTimeout(async () => {
            suggestTimer.current = undefined;
            if (!active || controller.signal.aborted || requestId !== suggestRequestIdRef.current || dismissedRef.current)
                return;
            try {
                const parsed = await fetchSuggestionsForEngine(activeEngine, trimmed, controller.signal);
                if (!active || controller.signal.aborted || requestId !== suggestRequestIdRef.current || dismissedRef.current)
                    return;
                const items = parsed.map((text) => ({ type: "query" as const, text }));
                setSuggestionState({ key: activeSuggestionKey, items });
                setActiveIndex(-1);
                setShowSuggestions(items.length > 0 && (containerRef.current?.contains(document.activeElement) ?? false));
            }
            catch {
                if (!active || controller.signal.aborted || requestId !== suggestRequestIdRef.current)
                    return;
                setSuggestionState({ key: "", items: [] });
                setShowSuggestions(false);
                setActiveIndex(-1);
            }
            finally {
                if (suggestAbortRef.current === controller) {
                    suggestAbortRef.current = null;
                }
            }
        }, 250);
        return () => {
            active = false;
            cancelPendingSuggestions();
        };
    }, [activeSuggestionKey, trimmedQuery, activeEngine, isMounted, detectedBang, customBangs, deletedBangs, cancelPendingSuggestions]);

    const navigateToUrl = (rawUrl: string, resetAfter: boolean) => {
        const finalUrl = sanitizeHttpUrl(rawUrl, false);
        if (!finalUrl)
            return;
        if (settings.get("settings-search-new-tab") === "true") {
            window.open(finalUrl, "_blank", "noopener,noreferrer");
            if (resetAfter) {
                inputRef.current?.focus();
                setQuery("");
            }
        }
        else {
            window.location.href = finalUrl;
        }
    };

    const selectSuggestion = (item: SuggestionItem) => {
        if (item.type === "bang") {
            dismissedRef.current = false;
            inputRef.current?.focus();
            setQuery(`${item.bang} `);
            closeSuggestions();
            return;
        }
        const { url: finalUrl } = parseSearchQuery(item.text.trim(), activeEngine, engines, customBangs, deletedBangs);
        cancelPendingSuggestions();
        if (settings.get("settings-search-new-tab") !== "true") {
            setQuery(item.text);
        }
        navigateToUrl(finalUrl, true);
        closeSuggestions();
    };

    const handleSuggestionKeys = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.nativeEvent.isComposing || isEngineMenuOpen)
            return;
        if (event.key === "Escape") {
            const wasOpen = suggestionsVisible;
            const hadPending = suggestTimer.current !== undefined || suggestAbortRef.current !== null;
            dismissSuggestions();
            if (wasOpen || hadPending) {
                event.preventDefault();
            }
            if (wasOpen && document.activeElement !== inputRef.current) {
                inputRef.current?.focus();
            }
            return;
        }
        if (!suggestionsVisible || activeSuggestions.length === 0)
            return;
        // A focused button handles Enter and Space through its native click.
        if (event.target !== inputRef.current)
            return;
        if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((index) => (index + 1) % activeSuggestions.length);
        }
        if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((index) => index > 0 ? index - 1 : activeSuggestions.length - 1);
        }
        if (event.key === "Enter" && activeSuggestions[activeIndex]) {
            event.preventDefault();
            selectSuggestion(activeSuggestions[activeIndex]);
        }
    };

    const keepInputFocusOnMouseDown = (event: MouseEvent<HTMLButtonElement>) => {
        // Some browsers blur the input without focusing a button on pointer press.
        if (event.button === 0)
            event.preventDefault();
    };

    useEffect(() => {
        setFaviconError(false);
    }, [activeEngine.id, activeEngine.domain]);

    useEffect(() => {
        setBangFaviconError(false);
    }, [detectedBang?.domain]);

    const closeEngineMenu = useCallback((restoreTriggerFocus = false) => {
        setIsEngineMenuOpen(false);
        if (restoreTriggerFocus) {
            requestAnimationFrame(() => triggerRef.current?.focus());
        }
    }, []);

    const openEngineMenu = useCallback(() => {
        setShowSuggestions(false);
        setActiveIndex(-1);
        const currentIdx = Math.max(0, engines.findIndex((e) => e.id === activeEngine.id));
        setEngineMenuIndex(currentIdx);
        setIsEngineMenuOpen(true);
        requestAnimationFrame(() => {
            engineOptionRefs.current[currentIdx]?.focus({ preventScroll: true });
        });
    }, [engines, activeEngine.id]);

    const toggleEngineMenu = useCallback(() => {
        if (isEngineMenuOpen) {
            closeEngineMenu(false);
        }
        else {
            openEngineMenu();
        }
    }, [isEngineMenuOpen, closeEngineMenu, openEngineMenu]);

    const selectEngine = useCallback((engine: SearchEngine) => {
        setSelectedEngineId(engine.id);
        settings.set("search-engine-id", engine.id);
        setIsEngineMenuOpen(false);
        inputRef.current?.focus();
    }, []);

    const handleOpenSearchSettings = useCallback(() => {
        setIsEngineMenuOpen(false);
        setShowSuggestions(false);
        setActiveIndex(-1);
        openSettingsDrawer("search", triggerRef.current ?? undefined);
    }, []);

    const handleEngineMenuKeys = (event: KeyboardEvent<HTMLDivElement>) => {
        if (!isEngineMenuOpen || event.nativeEvent.isComposing)
            return;
        if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            closeEngineMenu(true);
            return;
        }
        if (engines.length === 0)
            return;
        const focusOption = (nextIdx: number) => {
            setEngineMenuIndex(nextIdx);
            engineOptionRefs.current[nextIdx]?.focus({ preventScroll: true });
        };
        if (event.key === "ArrowDown") {
            event.preventDefault();
            focusOption((engineMenuIndex + 1) % engines.length);
        }
        else if (event.key === "ArrowUp") {
            event.preventDefault();
            focusOption((engineMenuIndex - 1 + engines.length) % engines.length);
        }
        else if (event.key === "Home") {
            event.preventDefault();
            focusOption(0);
        }
        else if (event.key === "End") {
            event.preventDefault();
            focusOption(engines.length - 1);
        }
    };

    useEffect(() => {
        if (!isEngineMenuOpen)
            return;
        const onKeyDown = (e: globalThis.KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault();
                closeEngineMenu(true);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isEngineMenuOpen, closeEngineMenu]);

    useEffect(() => {
        setIsMounted(true);
        const savedEngineId = settings.get("search-engine-id");
        const enginesList = getEngines();
        setEngines(enginesList);
        if (savedEngineId && enginesList.some((e) => e.id === savedEngineId)) {
            setSelectedEngineId(savedEngineId);
        }
        else if (enginesList.length > 0) {
            setSelectedEngineId(enginesList[0].id);
        }
        const isMac = typeof window !== "undefined" &&
            (/Mac|iPod|iPhone|iPad/.test(navigator.platform) || navigator.userAgent.includes("Mac"));
        setShortcutLabel(isMac ? "\u2318K" : "Ctrl+K");
        const shouldAutoFocus = settings.get("settings-search-autofocus") !== "false" && !hasOpenModalDialog();
        if (shouldAutoFocus) {
            inputRef.current?.focus({ preventScroll: true });
        }
        else {
            setIsSearchFocused(false);
        }
        const handleKeyDown = (e: globalThis.KeyboardEvent) => {
            if (e.isComposing || hasOpenModalDialog())
                return;
            const activeEl = document.activeElement;
            const tag = activeEl?.tagName;
            const isEditable = tag === "INPUT" ||
                tag === "TEXTAREA" ||
                tag === "SELECT" ||
                (activeEl instanceof HTMLElement && activeEl.isContentEditable) ||
                activeEl?.getAttribute("contenteditable") === "true";
            const isSlash = e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !isEditable;
            const isCmdK = (e.ctrlKey || e.metaKey) && !e.altKey && e.key?.toLowerCase() === "k";
            if (isSlash || isCmdK) {
                e.preventDefault();
                setIsEngineMenuOpen(false);
                inputRef.current?.focus();
            }
        };
        const handleClickOutside = (event: globalThis.MouseEvent) => {
            if (!containerRef.current?.contains(event.target as Node)) {
                closeSuggestions();
                setIsEngineMenuOpen(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        document.addEventListener("mousedown", handleClickOutside);
        const handleEngineUpdate = () => {
            const engineId = settings.get("search-engine-id");
            const list = getEngines();
            setEngines(list);
            setFailedFavicons({});
            if (engineId && list.some((e) => e.id === engineId)) {
                setSelectedEngineId(engineId);
            }
            else if (list.length > 0) {
                setSelectedEngineId(list[0].id);
            }
        };
        const unsubscribeEngine = settings.subscribe((key) => {
            if (key === "search-engine-id" || key === "deleted-engines" || key === "custom-engines") {
                handleEngineUpdate();
            }
            if (key === "custom-bangs") {
                setCustomBangs(loadCustomBangs());
            }
            if (key === "deleted-bangs") {
                setDeletedBangs(loadDeletedBangs());
            }
            if (key === "search-bar-shape") {
                const saved = settings.get("search-bar-shape");
                setShape(saved === "rounded" || saved === "sharp" ? saved : "pill");
            }
            if (key === "search-bar-style") {
                const saved = settings.get("search-bar-style");
                setSearchStyle(saved === "solid" ? "solid" : "glass");
            }
            if (key === "search-bar-color") {
                const saved = settings.get("search-bar-color");
                const valid: SearchBarColor[] = ["default", "accent", "sage", "violet", "amber", "rose", "cyan", "custom"];
                setSearchColor(saved && valid.includes(saved as SearchBarColor) ? (saved as SearchBarColor) : "default");
            }
            if (key === "search-bar-custom-color") {
                setCustomColor(sanitizeHexColor(settings.get("search-bar-custom-color", "#7ca38e"), "#7ca38e"));
            }
        });
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("mousedown", handleClickOutside);
            unsubscribeEngine();
        };
    }, []);

    const inputRadiusClass = shape === "rounded"
        ? "rounded-2xl"
        : shape === "sharp"
            ? "rounded-xl"
            : "rounded-full";
    const engineBtnRadiusClass = shape === "rounded"
        ? "rounded-xl"
        : shape === "sharp"
            ? "rounded-lg"
            : "rounded-full";
    const clearBtnRadiusClass = shape === "rounded"
        ? "rounded-xl"
        : shape === "sharp"
            ? "rounded-lg"
            : "rounded-full";
    const dropdownRadiusClass = shape === "sharp"
        ? "rounded-xl"
        : "rounded-2xl";

    const tintColor = (() => {
        if (searchColor === "default")
            return null;
        if (searchColor === "accent")
            return "var(--accent)";
        const preset = ACCENT_PRESETS.find((p) => p.id === searchColor);
        if (preset)
            return preset.color;
        if (searchColor === "custom")
            return customColor;
        return null;
    })();

    const suggestionsVisible = showSuggestions && activeSuggestions.length > 0 && !isEngineMenuOpen;
    // The shortcut hint is only rendered while the search surface is idle. It is mounted and
    // unmounted instead of fading with opacity so focus moves inside the bar (engine switch,
    // suggestion list, dropdown close) can never briefly paint it at the right edge.
    const showShortcutHint = !query && !isEngineMenuOpen && !isSearchFocused;
    const activeOptionId = suggestionsVisible && activeIndex >= 0 && activeIndex < activeSuggestions.length
        ? `${listboxId}-option-${activeIndex}`
        : undefined;

    const searchSurfaceStyle: CSSProperties & { "--search-tint"?: string } = {
        "--search-tint": tintColor ?? undefined,
        zIndex: suggestionsVisible || isEngineMenuOpen ? 50 : undefined,
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim())
            return;
        const { url: finalUrl } = parseSearchQuery(query.trim(), activeEngine, engines, customBangs, deletedBangs);
        cancelPendingSuggestions();
        closeSuggestions();
        navigateToUrl(finalUrl, true);
    };

    const handleClear = () => {
        dismissedRef.current = false;
        cancelPendingSuggestions();
        setSuggestionState({ key: "", items: [] });
        closeSuggestions();
        setQuery("");
        inputRef.current?.focus();
    };

    return (<div data-search-style={searchStyle} data-search-color={searchColor} className="w-full max-w-lg mx-auto flex flex-col gap-4 relative" style={searchSurfaceStyle}>
      <div ref={containerRef} onKeyDown={handleSuggestionKeys} onFocus={() => setIsSearchFocused(true)} onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
                setIsSearchFocused(false);
                closeSuggestions();
                setIsEngineMenuOpen(false);
            }
        }} className="w-full flex flex-col gap-4 relative">
        <form onSubmit={handleSubmit} className="w-full transition-all duration-300 relative animate-fade-in-up">
          <div className="relative flex items-center">
            <button
              ref={triggerRef}
              type="button"
              onClick={toggleEngineMenu}
              onKeyDown={(e) => {
                  if (!isEngineMenuOpen && e.key === "ArrowDown") {
                      e.preventDefault();
                      openEngineMenu();
                  }
              }}
              aria-haspopup="listbox"
              aria-expanded={isEngineMenuOpen}
              aria-controls={isEngineMenuOpen ? engineListboxId : undefined}
              title={detectedBang
                  ? `Routing to ${detectedBang.name} via ${detectedBang.bangToken}`
                  : `Search engine: ${activeEngine.name} (Click to switch)`}
              aria-label={detectedBang
                  ? `Routing to ${detectedBang.name} via ${detectedBang.bangToken}`
                  : `Search engine: ${activeEngine.name}. Switch engine`}
              className={`search-action absolute left-2 sm:left-2.5 m-1 px-2 py-2 sm:py-1.5 ${engineBtnRadiusClass} active:scale-95 transition-all duration-250 ease-[cubic-bezier(0.34,1.4,0.64,1)] cursor-pointer flex items-center justify-center gap-1 z-20 hover:bg-[var(--foreground)]/8 ${isEngineMenuOpen ? "bg-[var(--foreground)]/10" : ""} group/engine`}
            >
              <span className="flex items-center justify-center">
                {isMounted && detectedBang && !bangFaviconError ? (<img key={`bang-${detectedBang.domain}`} src={faviconUrl(detectedBang.domain, 32)} alt={detectedBang.name} decoding="async" className="w-5 h-5 object-contain filter dark:brightness-95 select-none transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)] group-hover/engine:scale-110" onError={() => setBangFaviconError(true)}/>) : isMounted && !detectedBang && activeEngine.domain && !faviconError ? (<img key={`${activeEngine.id}:${activeEngine.domain}`} src={faviconUrl(activeEngine.domain)} alt="" decoding="async" className="w-5 h-5 object-contain filter dark:brightness-90 select-none transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)] group-hover/engine:scale-110" onError={() => setFaviconError(true)}/>) : (<Search className="w-4 h-4"/>)}
              </span>
              <ChevronDown
                aria-hidden="true"
                className={`w-3 h-3 opacity-50 group-hover/engine:opacity-85 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${isEngineMenuOpen ? "rotate-180 opacity-90 text-[var(--accent)]" : ""}`}
              />
            </button>

            <input ref={inputRef} type="text" role="combobox" aria-label="Search the web" aria-expanded={suggestionsVisible} aria-controls={suggestionsVisible ? listboxId : undefined} aria-autocomplete="list" aria-activedescendant={activeOptionId} inputMode="search" enterKeyHint="search" value={query} onChange={(e) => {
            dismissedRef.current = false;
            setQuery(e.target.value);
        }} onFocus={() => {
            setIsEngineMenuOpen(false);
            if (!dismissedRef.current && activeSuggestions.length > 0)
                setShowSuggestions(true);
        }} placeholder={!isMounted
            ? "Search..."
            : detectedBang
                ? `Search ${detectedBang.name}...`
                : `Search ${activeEngine.name}...`} className={`search-input w-full h-[54px] sm:h-[52px] pl-16 sm:pl-[4.25rem] pr-12 ${inputRadiusClass} ${searchStyle === "solid" ? "solid-input" : "glass-input"} text-base tracking-wide`} autoComplete="off" spellCheck="false"/>

            {showShortcutHint && (<kbd className="hidden sm:inline-block absolute right-4 px-1.5 py-0.5 rounded border border-[var(--foreground)]/25 text-[10px] text-[var(--search-secondary-text)] pointer-events-none uppercase font-sans">
                {shortcutLabel}
              </kbd>)}

            <button type="button" onClick={handleClear} aria-label="Clear search" disabled={!query} className={`search-action absolute right-2.5 sm:right-4 m-1 p-2 sm:p-1 ${clearBtnRadiusClass} hover:bg-[var(--foreground)]/5 cursor-pointer transition-all duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)] active:scale-90 ${query ? "opacity-100 scale-100 rotate-0 pointer-events-auto" : "opacity-0 scale-50 -rotate-90 pointer-events-none"}`}>
              <X className="w-4 h-4 sm:w-3.5 sm:h-3.5"/>
            </button>
          </div>
        </form>

        {isEngineMenuOpen && (
          <div
            onKeyDown={handleEngineMenuKeys}
            className="absolute left-0 top-[calc(100%+6px)] z-40 w-[248px] animate-liquid-drop max-sm:fixed max-sm:left-3 max-sm:right-3 max-sm:top-auto max-sm:bottom-[max(1rem,var(--safe-area-bottom))] max-sm:w-auto"
          >
            <div
              className={`search-suggestions ${dropdownRadiusClass} ${searchStyle === "solid" ? "solid-dropdown" : "glass-dropdown"} overflow-hidden p-1 max-sm:shadow-2xl`}
            >
              <div className="sm:hidden flex items-center justify-between px-3 py-2 border-b border-[var(--divider)] mb-1">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--foreground)]/60">
                  Search Engine
                </span>
                <button
                  type="button"
                  onClick={() => closeEngineMenu(true)}
                  aria-label="Close engine selector"
                  className="p-1.5 -mr-1 rounded-lg text-[var(--foreground)]/60 hover:text-[var(--foreground)] hover:bg-[var(--foreground)]/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                id={engineListboxId}
                role="listbox"
                aria-label="Search engines"
                className="flex flex-col max-h-[min(280px,50dvh)] overflow-y-auto custom-scrollbar"
              >
                {engines.map((engine, i) => {
                  const isSelected = engine.id === activeEngine.id;
                  const isHighlighted = i === engineMenuIndex;
                  const hasImg = Boolean(engine.domain) && !failedFavicons[engine.id];
                  return (
                    <button
                      key={engine.id}
                      ref={(el) => {
                          engineOptionRefs.current[i] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      data-active={isHighlighted}
                      onClick={() => selectEngine(engine)}
                      onMouseEnter={() => setEngineMenuIndex(i)}
                      className="engine-option w-full flex items-center gap-2.5 pl-3.5 pr-3 max-sm:py-3 py-2 rounded-xl text-left text-[13px] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.985] cursor-pointer"
                    >
                      {hasImg ? (
                        <img
                          src={faviconUrl(engine.domain, 32)}
                          alt=""
                          decoding="async"
                          className="w-4 h-4 object-contain shrink-0"
                          onError={() => setFailedFavicons((prev) => ({ ...prev, [engine.id]: true }))}
                        />
                      ) : (
                        <Search className="w-3.5 h-3.5 shrink-0 opacity-60" />
                      )}
                      <span className={`truncate flex-1 ${isSelected ? "font-semibold" : "font-medium"}`}>
                        {engine.name}
                      </span>
                      {engine.privacyLevel === "custom" && !isSelected && (
                        <span className="text-[10px] font-mono text-[var(--search-secondary-text)] opacity-60 shrink-0">
                          Custom
                        </span>
                      )}
                      {isSelected && (
                        <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="my-1 h-[1px] bg-[var(--divider)] mx-2" />

              <button
                type="button"
                onClick={handleOpenSearchSettings}
                className="w-full flex items-center justify-between gap-2 px-3 max-sm:py-3 py-2 rounded-xl text-left text-xs text-[var(--foreground)]/70 hover:text-[var(--foreground)] hover:bg-[var(--foreground)]/[0.06] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--foreground)]"
              >
                <span className="flex items-center gap-2">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span className="font-medium">Manage engines&hellip;</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 opacity-55" />
              </button>
            </div>
          </div>
        )}

        {suggestionsVisible && (<div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 animate-liquid-drop max-sm:fixed max-sm:left-3 max-sm:right-3 max-sm:top-auto max-sm:bottom-[max(1rem,var(--safe-area-bottom))]">
            <div id={listboxId} role="listbox" aria-label="Search suggestions" className={`search-suggestions ${dropdownRadiusClass} ${searchStyle === "solid" ? "solid-dropdown" : "glass-dropdown"} overflow-hidden py-1 px-1 max-sm:shadow-2xl`}>
              {activeSuggestions.map((item, i) => {
                const isActive = i === activeIndex;
                const optionId = `${listboxId}-option-${i}`;
                if (item.type === "bang") {
                    return (<button key={`bang-${item.bang}`} id={optionId} type="button" role="option" aria-selected={isActive} data-active={isActive} onMouseDown={keepInputFocusOnMouseDown} onClick={() => selectSuggestion(item)} onMouseEnter={() => setActiveIndex(i)} className="search-suggestion w-full flex items-center gap-2.5 px-3 max-sm:py-3 py-2 rounded-xl text-left text-sm transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.985] cursor-pointer">
                      <img src={faviconUrl(item.domain, 32)} alt="" className="w-4 h-4 object-contain shrink-0 transition-transform duration-200" onError={(e) => {
                            (e.target as HTMLElement).style.opacity = "0.3";
                        }}/>
                      <span className="font-mono text-xs font-semibold bg-[var(--foreground)]/8 px-1.5 py-0.5 rounded">
                        {item.bang}
                      </span>
                      <span className="truncate font-medium">
                        {item.name}
                      </span>
                      {item.isCustom && (<span className="text-[9px] font-mono text-[var(--search-secondary-text)] bg-[var(--foreground)]/8 px-1 py-0.5 rounded font-medium shrink-0">
                          Custom
                        </span>)}
                      <span className="ml-auto text-[11px] font-mono text-[var(--search-secondary-text)] truncate hidden sm:inline">
                        {item.domain}
                      </span>
                    </button>);
                }
                return (<button key={`query-${item.text}-${i}`} id={optionId} type="button" role="option" aria-selected={isActive} data-active={isActive} onMouseDown={keepInputFocusOnMouseDown} onClick={() => selectSuggestion(item)} onMouseEnter={() => setActiveIndex(i)} className="search-suggestion w-full flex items-center gap-3 px-3 max-sm:py-3.5 py-2.5 rounded-xl text-left text-sm transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.985] cursor-pointer">
                    <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0 text-[var(--search-icon)]"/>
                    <span className="truncate font-medium">{item.text}</span>
                  </button>);
            })}
            </div>
          </div>)}
      </div>
    </div>);
}
