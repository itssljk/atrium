"use client";
import {
    Suspense,
    lazy,
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
    type PointerEvent as ReactPointerEvent,
} from "react";
import X from "@/components/icons/x.svg?react";
import ChevronLeft from "@/components/icons/chevron-left.svg?react";
import Search from "@/components/icons/search.svg?react";
import AppearancePane from "@/components/settings/AppearancePane";
import MainOverview from "@/components/settings/MainOverview";
import type { SettingsPane } from "@/utils/useSettingsDrawer";
import type { SettingEntry } from "@/utils/settingsSearch";
import { useAppearanceManager } from "@/utils/useAppearanceManager";
import { useBackgroundManager } from "@/utils/useBackgroundManager";
import { useSearchManager } from "@/utils/useSearchManager";
import { useQuicklinksManager } from "@/utils/useQuicklinksManager";
import { useGeneralManager } from "@/utils/useGeneralManager";
import { PANE_TITLES } from "@/components/settings/types";

const importBackgroundPane = () => import("@/components/settings/BackgroundPane");
const importSearchPane = () => import("@/components/settings/SearchPane");
const importQuicklinksPane = () => import("@/components/settings/QuicklinksPane");
const importGeneralPane = () => import("@/components/settings/GeneralPane");
const importSupportPane = () => import("@/components/settings/SupportPane");
const importSettingsSearch = () => import("@/components/widgets/SettingsSearch");

const BackgroundPane = lazy(importBackgroundPane);
const SearchPane = lazy(importSearchPane);
const QuicklinksPane = lazy(importQuicklinksPane);
const GeneralPane = lazy(importGeneralPane);
const SupportPane = lazy(importSupportPane);
const SettingsSearch = lazy(importSettingsSearch);

function prefetchPane(pane: SettingsPane) {
    switch (pane) {
        case "appearance":
        case "layout":
            break;
        case "background":
            void importBackgroundPane();
            break;
        case "search":
            void importSearchPane();
            break;
        case "quicklinks":
            void importQuicklinksPane();
            break;
        case "general":
            void importGeneralPane();
            break;
        case "support":
            void importSupportPane();
            break;
    }
}

function prefetchSettingsSearch() {
    void importSettingsSearch();
}

interface PreferencesDrawerProps {
    isOpen: boolean;
    activePane: SettingsPane;
    setActivePane: (pane: SettingsPane) => void;
    close: () => void;
}

const tabStopSelector = "a[href], button, input, select, textarea, [tabindex], [contenteditable=true]";

function PaneFallback() {
    return (
      <div className="flex flex-col divide-y divide-[var(--divider)] border-y border-[var(--divider)]">
        <div className="h-14" />
        <div className="h-14" />
        <div className="h-14" />
      </div>
    );
}

export default function PreferencesDrawer({ isOpen, activePane, setActivePane, close }: PreferencesDrawerProps) {
    const titleId = useId();
    const titleRef = useRef<HTMLHeadingElement>(null);
    const drawerRef = useRef<HTMLDivElement>(null);
    const mainPaneRef = useRef<HTMLDivElement>(null);
    const subPaneRef = useRef<HTMLDivElement>(null);
    const searchTriggerRef = useRef<HTMLButtonElement>(null);
    const searchPopupRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const [displayedSubpane, setDisplayedSubpane] = useState<SettingsPane>(() =>
        activePane !== "main" ? activePane : "appearance"
    );

    // Mobile swipe-down-to-dismiss state on header/handle
    const dragStartYRef = useRef<number | null>(null);
    const [dragOffsetY, setDragOffsetY] = useState(0);

    useEffect(() => {
        if (activePane !== "main") {
            setDisplayedSubpane(activePane);
        }
    }, [activePane]);

    const isSubpaneActive = activePane !== "main";
    const [subpaneMounted, setSubpaneMounted] = useState(false);

    // Only mount the category pane when it is (or just was) on screen. The
    // offscreen pane used to render on every open, pulling in a whole extra
    // chunk and React tree before the overview could paint.
    useEffect(() => {
        if (isSubpaneActive) {
            setSubpaneMounted(true);
            return;
        }
        const timer = setTimeout(() => setSubpaneMounted(false), 360);
        return () => clearTimeout(timer);
    }, [isSubpaneActive]);

    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [hasOpenedSearch, setHasOpenedSearch] = useState(false);
    const [settingsQuery, setSettingsQuery] = useState("");
    const [isAccentExpanded, setIsAccentExpanded] = useState(false);
    const [showCustomPicker, setShowCustomPicker] = useState(false);
    const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const scrollObserverRef = useRef<MutationObserver | null>(null);
    const observerTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const clearSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const drawerResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const focusSearchFrameRef = useRef<number | null>(null);

    const clearPendingScroll = useCallback(() => {
        if (scrollTimerRef.current) {
            clearTimeout(scrollTimerRef.current);
            scrollTimerRef.current = null;
        }
        if (scrollObserverRef.current) {
            scrollObserverRef.current.disconnect();
            scrollObserverRef.current = null;
        }
        if (observerTimeoutRef.current) {
            clearTimeout(observerTimeoutRef.current);
            observerTimeoutRef.current = null;
        }
    }, []);

    const isBackgroundPaneActive = isOpen && (activePane === "background" || displayedSubpane === "background");
    const appearance = useAppearanceManager();
    const background = useBackgroundManager(isBackgroundPaneActive);
    const search = useSearchManager();
    const quicklinksManager = useQuicklinksManager();
    const general = useGeneralManager();

    useEffect(() => {
        return () => {
            if (flashTimerRef.current)
                clearTimeout(flashTimerRef.current);
            if (clearSearchTimerRef.current)
                clearTimeout(clearSearchTimerRef.current);
            if (drawerResetTimerRef.current)
                clearTimeout(drawerResetTimerRef.current);
            if (focusSearchFrameRef.current !== null)
                cancelAnimationFrame(focusSearchFrameRef.current);
            clearPendingScroll();
        };
    }, [clearPendingScroll]);

    // Settings search is split out of the drawer chunk; warm it once the
    // drawer has painted so `Ctrl/Cmd+K` and `/` stay instant.
    useEffect(() => {
        let idleId: number | null = null;
        let timeoutId: ReturnType<typeof setTimeout> | null = null;
        const run = () => prefetchSettingsSearch();
        const idle = (window as Window & {
            requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number;
        }).requestIdleCallback;
        if (typeof idle === "function") {
            idleId = idle(run, { timeout: 1500 });
        }
        else {
            timeoutId = setTimeout(run, 400);
        }
        return () => {
            const cancelIdle = (window as Window & {
                cancelIdleCallback?: (id: number) => void;
            }).cancelIdleCallback;
            if (idleId !== null && typeof cancelIdle === "function")
                cancelIdle(idleId);
            if (timeoutId !== null)
                clearTimeout(timeoutId);
        };
    }, []);

    const openSearchPopup = useCallback(() => {
        setHasOpenedSearch(true);
        prefetchSettingsSearch();
        if (clearSearchTimerRef.current) {
            clearTimeout(clearSearchTimerRef.current);
            clearSearchTimerRef.current = null;
        }
        setIsSearchOpen(true);
        if (focusSearchFrameRef.current !== null)
            cancelAnimationFrame(focusSearchFrameRef.current);
        focusSearchFrameRef.current = requestAnimationFrame(() => {
            focusSearchFrameRef.current = null;
            searchInputRef.current?.focus({ preventScroll: true });
        });
    }, []);

    const closeSearchPopup = useCallback((restoreFocus = true) => {
        if (focusSearchFrameRef.current !== null) {
            cancelAnimationFrame(focusSearchFrameRef.current);
            focusSearchFrameRef.current = null;
        }
        setIsSearchOpen(false);
        if (clearSearchTimerRef.current)
            clearTimeout(clearSearchTimerRef.current);
        const reducedMotion = typeof document !== "undefined" && document.documentElement.dataset.perf === "true";
        clearSearchTimerRef.current = setTimeout(() => {
            clearSearchTimerRef.current = null;
            setSettingsQuery("");
        }, reducedMotion ? 0 : 210);
        if (restoreFocus) {
            requestAnimationFrame(() => {
                (searchTriggerRef.current ?? titleRef.current)?.focus({ preventScroll: true });
            });
        }
    }, []);

    useLayoutEffect(() => {
        if (isOpen)
            titleRef.current?.focus({ preventScroll: true });
    }, [isOpen, activePane]);

    useEffect(() => {
        if (isOpen) {
            if (drawerResetTimerRef.current) {
                clearTimeout(drawerResetTimerRef.current);
                drawerResetTimerRef.current = null;
            }
            return;
        }
        setDragOffsetY(0);
        dragStartYRef.current = null;
        setIsSearchOpen(false);
        const reducedMotion = typeof document !== "undefined" && document.documentElement.dataset.perf === "true";
        drawerResetTimerRef.current = setTimeout(() => {
            drawerResetTimerRef.current = null;
            setSettingsQuery("");
            setIsAccentExpanded(false);
            setShowCustomPicker(false);
        }, reducedMotion ? 0 : 350);
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen)
            return;
        const handleKey = (e: KeyboardEvent) => {
            const searchDialog = document.querySelector("[data-preferences-search-dialog]");
            if (e.key === "Tab") {
                const scope = searchDialog ?? (isSearchOpen ? searchPopupRef.current : drawerRef.current);
                if (!scope)
                    return;
                const stops = Array.from(scope.querySelectorAll<HTMLElement>(tabStopSelector))
                    .filter((element) => element.tabIndex >= 0 && !element.matches(":disabled") &&
                        !element.closest("[inert]") && element.getClientRects().length > 0 &&
                        getComputedStyle(element).visibility === "visible");
                const boundary = e.shiftKey ? stops[0] : stops.at(-1);
                if (document.activeElement === boundary || !stops.some((stop) => stop === document.activeElement)) {
                    e.preventDefault();
                    const next = e.shiftKey ? stops.at(-1) : stops[0];
                    (next ?? titleRef.current)?.focus();
                }
                return;
            }
            if (searchDialog)
                return;
            if (e.key === "Escape") {
                if (isSearchOpen) {
                    e.preventDefault();
                    closeSearchPopup(true);
                    return;
                }
                if (activePane !== "main") {
                    setActivePane("main");
                    return;
                }
                close();
                return;
            }
            if (!isSearchOpen) {
                const target = e.target as HTMLElement | null;
                const isEditable = target && (
                    target.tagName === "INPUT" ||
                    target.tagName === "TEXTAREA" ||
                    target.tagName === "SELECT" ||
                    target.isContentEditable
                );
                if (!isEditable && (e.key === "/" || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k"))) {
                    e.preventDefault();
                    openSearchPopup();
                }
            }
        };
        document.addEventListener("keydown", handleKey);
        return () => document.removeEventListener("keydown", handleKey);
    }, [isOpen, isSearchOpen, activePane, close, setActivePane, openSearchPopup, closeSearchPopup]);

    useEffect(() => {
        if (activePane === "main" && mainPaneRef.current) {
            mainPaneRef.current.scrollTop = 0;
        }
        else if (subPaneRef.current) {
            subPaneRef.current.scrollTop = 0;
        }
    }, [activePane]);

    const flashElement = (el: Element) => {
        el.classList.remove("setting-flash");
        void el.getBoundingClientRect();
        el.classList.add("setting-flash");
        if (flashTimerRef.current)
            clearTimeout(flashTimerRef.current);
        flashTimerRef.current = setTimeout(() => el.classList.remove("setting-flash"), 1400);
    };

    const scrollToElement = (el: Element) => {
        const reducedMotion = document.documentElement.dataset.perf === "true";
        el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
    };

    const selectSetting = useCallback((entry: SettingEntry) => {
        closeSearchPopup(false);
        clearPendingScroll();
        if (entry.pane !== "main") {
            prefetchPane(entry.pane);
            setActivePane(entry.pane);
            const { anchor, fallbackAnchor } = entry;
            if (anchor) {
                const findTarget = (scope: HTMLElement | null) =>
                    scope?.querySelector(`[data-anchor="${anchor}"]`) ??
                    (fallbackAnchor ? scope?.querySelector(`[data-anchor="${fallbackAnchor}"]`) : undefined);

                scrollTimerRef.current = setTimeout(() => {
                    const scope = subPaneRef.current;
                    const el = findTarget(scope);
                    if (el) {
                        flashElement(el);
                        scrollToElement(el);
                        return;
                    }
                    if (!scope || typeof MutationObserver === "undefined")
                        return;
                    const observer = new MutationObserver(() => {
                        const target = findTarget(scope);
                        if (target) {
                            clearPendingScroll();
                            flashElement(target);
                            scrollToElement(target);
                        }
                    });
                    scrollObserverRef.current = observer;
                    observer.observe(scope, { childList: true, subtree: true });
                    observerTimeoutRef.current = setTimeout(clearPendingScroll, 3000);
                }, 420);
            }
        }
        else {
            const needsPaneSwitch = activePane !== "main";
            if (needsPaneSwitch) {
                setActivePane("main");
            }
            if (entry.anchor === "accent") {
                setIsAccentExpanded(true);
            }
            if (entry.anchor) {
                const delay = needsPaneSwitch ? 420 : entry.anchor === "accent" ? 60 : 0;
                scrollTimerRef.current = setTimeout(() => {
                    const el = mainPaneRef.current?.querySelector(`[data-block="${entry.anchor}"]`);
                    if (el) {
                        flashElement(el);
                        scrollToElement(el);
                    }
                }, delay);
            }
            else if (mainPaneRef.current) {
                mainPaneRef.current.scrollTop = 0;
            }
        }
    }, [activePane, setActivePane, clearPendingScroll, closeSearchPopup]);

    const handleDragPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
        if (e.pointerType === "mouse" && e.button !== 0)
            return;
        dragStartYRef.current = e.clientY;
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        }
        catch {
        }
    };

    const handleDragPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
        if (dragStartYRef.current === null)
            return;
        const delta = Math.max(0, e.clientY - dragStartYRef.current);
        setDragOffsetY(delta);
    };

    const handleDragPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
        if (dragStartYRef.current === null)
            return;
        const delta = e.clientY - dragStartYRef.current;
        dragStartYRef.current = null;
        try {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }
        catch { }
        setDragOffsetY(0);
        if (delta > 88) {
            close();
        }
    };

    const activeSubpaneType = activePane !== "main" ? activePane : displayedSubpane;
    const currentMeta = PANE_TITLES[activeSubpaneType] || PANE_TITLES.main;

    return (
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full h-full flex flex-col relative overflow-hidden"
        style={dragOffsetY > 0 ? { transform: `translate3d(0, ${dragOffsetY}px, 0)` } : undefined}
      >
        {/* Mobile bottom-sheet drag handle */}
        <div
          aria-hidden="true"
          onPointerDown={handleDragPointerDown}
          onPointerMove={handleDragPointerMove}
          onPointerUp={handleDragPointerUp}
          onPointerCancel={handleDragPointerUp}
          className="sm:hidden flex items-center justify-center pt-2.5 pb-1 shrink-0 touch-none cursor-grab active:cursor-grabbing"
        >
          <div className="w-9 h-1 rounded-full bg-[var(--foreground)]/20" />
        </div>

        {/* Flush Header — no stacked backdrop-filter */}
        <header className="px-5 sm:px-6 pt-2 sm:pt-5 pb-3.5 border-b border-[var(--divider)] flex items-center justify-between gap-3 shrink-0 select-none z-20">
          <div className="flex items-center gap-2 min-w-0">
            {isSubpaneActive && (
              <button
                type="button"
                onClick={() => setActivePane("main")}
                aria-label="Back to Preferences"
                className="w-9 h-9 sm:w-7 sm:h-7 -ml-1.5 rounded-full flex items-center justify-center text-[var(--accent)] hover:bg-[var(--sheet-hover)] active:scale-90 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              >
                <ChevronLeft className="w-4.5 h-4.5 sm:w-4 sm:h-4" />
              </button>
            )}

            <div className="flex flex-col min-w-0">
              <h2
                ref={titleRef}
                id={titleId}
                tabIndex={-1}
                className="text-[15px] font-semibold tracking-tight text-[var(--foreground)] leading-tight truncate focus:outline-none"
              >
                {isSubpaneActive ? currentMeta.title : "Preferences"}
              </h2>
              <p className="text-[11px] text-[var(--foreground)]/45 leading-tight mt-0.5 truncate">
                {isSubpaneActive ? currentMeta.subtitle : "Customize Atrium"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 -mr-1.5 shrink-0">
            <button
              ref={searchTriggerRef}
              type="button"
              onClick={() => (isSearchOpen ? closeSearchPopup(true) : openSearchPopup())}
              aria-label="Search preferences"
              aria-expanded={isSearchOpen}
              aria-haspopup="dialog"
              title="Search preferences ( / )"
              onPointerEnter={prefetchSettingsSearch}
              onPointerDown={prefetchSettingsSearch}
              className={`w-9 h-9 sm:w-8 sm:h-8 rounded-full flex items-center justify-center active:scale-90 transition-[background-color,color,transform] duration-200 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                isSearchOpen
                  ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                  : "text-[var(--foreground)]/55 hover:text-[var(--foreground)] hover:bg-[var(--sheet-hover)]"
              }`}
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={close}
              className="w-9 h-9 sm:w-8 sm:h-8 rounded-full flex items-center justify-center hover:bg-[var(--sheet-hover)] text-[var(--foreground)]/55 hover:text-[var(--foreground)] active:scale-90 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              title="Close"
              aria-label="Close preferences"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Flush sliding viewport */}
        <div className="flex-1 w-full overflow-hidden relative">
          <div
            className="flex w-[200%] h-full transition-transform duration-350 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ transform: isSubpaneActive ? "translate3d(-50%, 0, 0)" : "translate3d(0, 0, 0)" }}
          >
            {/* Overview pane */}
            <div
              ref={mainPaneRef}
              inert={isSubpaneActive || isSearchOpen}
              className="w-1/2 h-full overflow-y-auto overscroll-contain px-5 sm:px-6 py-4 pb-[max(1.5rem,var(--safe-area-bottom))] custom-scrollbar"
            >
              <MainOverview
                appearance={appearance}
                background={background}
                search={search}
                quicklinksManager={quicklinksManager}
                general={general}
                onNavigate={setActivePane}
                onPrefetchPane={prefetchPane}
                isAccentExpanded={isAccentExpanded}
                setIsAccentExpanded={setIsAccentExpanded}
                showCustomPicker={showCustomPicker}
                setShowCustomPicker={setShowCustomPicker}
              />
            </div>

            {/* Category sub-pane */}
            <div
              ref={subPaneRef}
              inert={!isSubpaneActive || isSearchOpen}
              className="w-1/2 h-full overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 pb-[max(1.5rem,var(--safe-area-bottom))] custom-scrollbar"
            >
              {(isSubpaneActive || subpaneMounted) && (
                <Suspense fallback={<PaneFallback />}>
                  {(activeSubpaneType === "appearance" || activeSubpaneType === "layout") && (
                    <AppearancePane search={search} appearance={appearance} />
                  )}

                  {activeSubpaneType === "background" && (
                    <BackgroundPane background={background} appearance={appearance} />
                  )}

                  {activeSubpaneType === "search" && (
                    <SearchPane search={search} drawerOpen={isOpen && isSubpaneActive} />
                  )}

                  {activeSubpaneType === "quicklinks" && (
                    <QuicklinksPane quicklinksManager={quicklinksManager} />
                  )}

                  {activeSubpaneType === "general" && (
                    <GeneralPane general={general} />
                  )}

                  {activeSubpaneType === "support" && (
                    <SupportPane onNavigate={setActivePane} />
                  )}
                </Suspense>
              )}
            </div>
          </div>

          {/* Hover Search Scrim & Floating Popup */}
          <div
            aria-hidden="true"
            onClick={() => closeSearchPopup(true)}
            className={`absolute inset-0 z-30 bg-[#030307]/60 transition-opacity duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isSearchOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            }`}
          />

          <div
            ref={searchPopupRef}
            role="dialog"
            aria-modal="true"
            aria-label="Search preferences"
            inert={!isSearchOpen}
            aria-hidden={!isSearchOpen}
            style={
              isSearchOpen
                ? {
                    transition: "opacity 260ms cubic-bezier(0.16, 1, 0.3, 1), transform 260ms cubic-bezier(0.16, 1, 0.3, 1), visibility 0ms linear 0ms",
                  }
                : {
                    transition: "opacity 200ms cubic-bezier(0.16, 1, 0.3, 1), transform 200ms cubic-bezier(0.16, 1, 0.3, 1), visibility 0ms linear 200ms",
                  }
            }
            className={`absolute top-2.5 inset-x-3 sm:top-3 sm:inset-x-4 z-40 rounded-2xl bg-[var(--solid-bg-dropdown)] border border-[var(--sheet-border)] shadow-[0_24px_56px_-12px_rgba(0,0,0,0.78),0_4px_16px_rgba(0,0,0,0.45),inset_0_1px_0_0_rgba(255,255,255,0.07)] overflow-hidden origin-top-right ${
              isSearchOpen
                ? "opacity-100 translate-y-0 scale-100 visible pointer-events-auto"
                : "opacity-0 -translate-y-2.5 scale-[0.95] invisible pointer-events-none"
            }`}
          >
            <Suspense fallback={null}>
              {(isSearchOpen || hasOpenedSearch) && (
                <SettingsSearch
                  query={settingsQuery}
                  onQueryChange={setSettingsQuery}
                  onSelect={selectSetting}
                  onClose={() => closeSearchPopup(true)}
                  isOpen={isSearchOpen}
                  inputRef={searchInputRef}
                  appearance={appearance}
                  background={background}
                  search={search}
                  quicklinks={quicklinksManager}
                  general={general}
                />
              )}
            </Suspense>
          </div>
        </div>
      </div>
    );
}
