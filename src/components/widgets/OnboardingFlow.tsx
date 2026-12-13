"use client";
import {
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type CSSProperties,
    type KeyboardEvent as ReactKeyboardEvent,
    type ReactNode,
} from "react";
import {
    ArrowLeft,
    ArrowRight,
    AtSign,
    Check,
    Compass,
    Loader2,
    MapPin,
    Plus,
    Shuffle,
} from "lucide-react";
import X from "@/components/icons/x.svg?react";
import Pencil from "@/components/icons/pencil.svg?react";
import Search from "@/components/icons/search.svg?react";
import SlidersHorizontal from "@/components/icons/sliders-horizontal.svg?react";
import { AccentSwatches, SettingsSegmented, SettingsSwitch } from "@/components/settings/primitives";
import AtriumLogo from "@/components/shared/AtriumLogo";
import Favicon from "@/components/shared/Favicon";
import {
    ALIM_DESIGNER_CREDIT,
    ALL_CURATED_BACKGROUNDS,
    findCuratedWallpaperByUrl,
} from "@/utils/backgrounds";
import { contributors } from "@/config/contributors";
import { getGreetingPool } from "@/config/greetings";
import { ACCENT_PRESETS, hexToHsl } from "@/utils/accent";
import { getDomain, type Quicklink } from "@/utils/quicklinks";
import { searchCities, type GeoCityResult } from "@/utils/weather";
import { sanitizeUrl } from "@/utils/url";
import { useAppearanceManager } from "@/utils/useAppearanceManager";
import { useBackgroundManager } from "@/utils/useBackgroundManager";
import { useSearchManager } from "@/utils/useSearchManager";
import { useQuicklinksManager } from "@/utils/useQuicklinksManager";
import { MAIL_PROVIDERS, useGeneralManager, type MailService } from "@/utils/useGeneralManager";
import type { GreetingGradientStart } from "@/utils/settingsSchema";
import { openSettingsDrawer } from "@/utils/useSettingsDrawer";
import { settings } from "@/utils/settings";

interface OnboardingFlowProps {
    isRetake: boolean;
    onFinish: () => void;
    openerRef?: React.RefObject<HTMLElement | null>;
}

const TOTAL_STEPS = 6;
const STEP_LABELS = ["Welcome", "Header", "Canvas", "Search", "Widgets", "Ready"] as const;

const FEATURED_WALLPAPER_IDS = [
    "ascii-amber-archway",
    "ascii-sapphire-moon",
    "halftone-apricot-glow",
    "halftone-cerulean-tide",
] as const;

const GREETING_GRADIENT_ANGLES: Record<GreetingGradientStart, string> = {
    left: "90deg",
    right: "270deg",
    top: "180deg",
    bottom: "0deg",
};

const CORE_FEATURES = [
    {
        title: "Ambient canvas",
        description: "Obsidian backdrop, curated ASCII & halftone art, or daily wallpapers with adaptive accents.",
    },
    {
        title: "Fast search & shortcuts",
        description: "Switch engines, type !bangs, and open pinned sites with keys 1\u20139.",
    },
    {
        title: "Private & open source",
        description: "Settings stay local on your device with zero tracking or analytics.",
    },
] as const;

interface StarterShortcut {
    id: string;
    title: string;
    url: string;
    matchHosts: string[];
}

const STARTER_SHORTCUTS: readonly StarterShortcut[] = [
    { id: "starter-youtube", title: "YouTube", url: "https://www.youtube.com", matchHosts: ["youtube.com", "www.youtube.com"] },
    { id: "starter-github", title: "GitHub", url: "https://github.com", matchHosts: ["github.com"] },
    { id: "starter-gmail", title: "Gmail", url: "https://mail.google.com", matchHosts: ["mail.google.com"] },
    { id: "starter-reddit", title: "Reddit", url: "https://www.reddit.com", matchHosts: ["reddit.com", "www.reddit.com"] },
    { id: "starter-wikipedia", title: "Wikipedia", url: "https://www.wikipedia.org", matchHosts: ["wikipedia.org", "www.wikipedia.org", "en.wikipedia.org"] },
    { id: "starter-chatgpt", title: "ChatGPT", url: "https://chatgpt.com", matchHosts: ["chatgpt.com", "chat.openai.com"] },
    { id: "starter-maps", title: "Maps", url: "https://maps.google.com", matchHosts: ["maps.google.com"] },
    { id: "starter-spotify", title: "Spotify", url: "https://open.spotify.com", matchHosts: ["open.spotify.com", "spotify.com"] },
    { id: "starter-notion", title: "Notion", url: "https://www.notion.so", matchHosts: ["notion.so", "www.notion.so"] },
];

const MAIL_PROVIDER_CHOICES: readonly { id: Exclude<MailService, "custom">; label: string }[] = [
    { id: "gmail", label: "Gmail" },
    { id: "outlook", label: "Outlook" },
    { id: "proton", label: "Proton" },
    { id: "icloud", label: "iCloud" },
    { id: "yahoo", label: "Yahoo" },
    { id: "fastmail", label: "Fastmail" },
];

// Some providers serve no (or off-brand) favicons on their mail app domain —
// look those up on their marketing domain instead, where the real mark lives.
const MAIL_ICON_URLS: Partial<Record<MailService, string>> = {
    proton: "https://proton.me",
    fastmail: "https://fastmail.com",
};

const TAB_STOP_SELECTOR = "a[href], button, input, select, textarea, [tabindex], [contenteditable=true]";

const INPUT_CLS = "w-full h-12 px-4 rounded-2xl bg-[var(--foreground)]/[0.045] border border-[var(--glass-border)] text-base sm:text-sm text-[var(--foreground)] placeholder-[var(--foreground)]/35 focus:outline-none focus:border-[var(--accent)] focus:bg-[var(--foreground)]/[0.06] transition-colors backdrop-blur-md";

function normalizeHost(url: string): string {
    return getDomain(url).toLowerCase().replace(/^www\./, "");
}

function shortcutMatchesLink(starter: StarterShortcut, link: Quicklink): boolean {
    const linkHost = normalizeHost(link.url);
    if (!linkHost)
        return false;
    return starter.matchHosts.some((host) => host.replace(/^www\./, "") === linkHost);
}

function OnboardingSubstep({
    index,
    title,
    aside,
    divider = false,
    children,
}: {
    index: string;
    title: string;
    aside?: ReactNode;
    divider?: boolean;
    children: ReactNode;
}) {
    const headingId = useId();
    return (
        <section
            aria-labelledby={headingId}
            className={divider ? "mt-6 border-t border-[var(--divider)] pt-6" : ""}
        >
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-baseline gap-3 min-w-0">
                    <span
                        aria-hidden="true"
                        className="font-mono text-[10px] tracking-[0.14em] tabular-nums text-[var(--accent)]/85"
                    >
                        {index}
                    </span>
                    <h3 id={headingId} className="text-[13px] font-medium text-[var(--foreground)]/95">
                        {title}
                    </h3>
                </div>
                {aside && (
                    <span className="shrink-0 text-[11px] font-medium text-[var(--accent)]/90 truncate max-w-[200px]">
                        {aside}
                    </span>
                )}
            </div>
            <div className="mt-4">
                {children}
            </div>
        </section>
    );
}

export default function OnboardingFlow({ isRetake, onFinish, openerRef }: OnboardingFlowProps) {
    const titleId = useId();
    const fieldId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const scrollBodyRef = useRef<HTMLDivElement>(null);
    const cityBoxRef = useRef<HTMLDivElement>(null);
    const engineRadioRefs = useRef<(HTMLButtonElement | null)[]>([]);

    const [step, setStep] = useState(0);
    const [showCustomPicker, setShowCustomPicker] = useState(false);

    // City search state (Widgets step)
    const [cityQuery, setCityQuery] = useState("");
    const [cityResults, setCityResults] = useState<GeoCityResult[]>([]);
    const [cityLoading, setCityLoading] = useState(false);
    const [cityError, setCityError] = useState<string | null>(null);
    const [citySearched, setCitySearched] = useState(false);
    const [activeCityIndex, setActiveCityIndex] = useState(-1);

    const appearance = useAppearanceManager();
    const background = useBackgroundManager(false);
    const search = useSearchManager();
    const quicklinksManager = useQuicklinksManager();
    const general = useGeneralManager();

    const isMac = useMemo(() => {
        if (typeof window === "undefined")
            return false;
        return /Mac|iPod|iPhone|iPad/.test(navigator.platform) || navigator.userAgent.includes("Mac");
    }, []);

    const salutation = useMemo(() => getGreetingPool(new Date()).salutation, []);

    const creator = contributors[0];
    const coContributors = contributors.slice(1);

    const featuredWallpapers = useMemo(
        () => FEATURED_WALLPAPER_IDS
            .map((id) => ALL_CURATED_BACKGROUNDS.find((bg) => bg.id === id))
            .filter((bg): bg is (typeof ALL_CURATED_BACKGROUNDS)[number] => Boolean(bg)),
        []
    );

    const completeAndRestoreFocus = useCallback((openDrawerAfter = false) => {
        const opener = openerRef?.current ?? null;
        onFinish();
        if (openDrawerAfter) {
            requestAnimationFrame(() => {
                openSettingsDrawer("main");
            });
            return;
        }
        if (opener && opener.isConnected) {
            requestAnimationFrame(() => opener.focus({ preventScroll: true }));
            return;
        }
        if (settings.get("settings-search-autofocus") !== "false") {
            requestAnimationFrame(() => {
                const searchInput = document.querySelector<HTMLInputElement>('input[aria-label="Search the web"]');
                searchInput?.focus({ preventScroll: true });
            });
        }
    }, [onFinish, openerRef]);

    // Focus the step heading when mounting or switching steps and reset scroll position
    useLayoutEffect(() => {
        headingRef.current?.focus({ preventScroll: true });
        if (scrollBodyRef.current) {
            scrollBodyRef.current.scrollTop = 0;
        }
    }, [step]);

    // Trap focus inside dialog & handle Escape
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                if (cityResults.length > 0 || cityError || citySearched) {
                    return;
                }
                e.preventDefault();
                completeAndRestoreFocus(false);
                return;
            }
            if (e.key !== "Tab")
                return;
            const scope = dialogRef.current;
            if (!scope)
                return;
            const stops = Array.from(scope.querySelectorAll<HTMLElement>(TAB_STOP_SELECTOR))
                .filter((el) =>
                    el.tabIndex >= 0 &&
                    !el.matches(":disabled") &&
                    !el.closest("[inert]") &&
                    el.getClientRects().length > 0 &&
                    getComputedStyle(el).visibility === "visible"
                );
            if (stops.length === 0)
                return;
            const boundary = e.shiftKey ? stops[0] : stops.at(-1);
            if (document.activeElement === boundary || !stops.some((stop) => stop === document.activeElement)) {
                e.preventDefault();
                const next = e.shiftKey ? stops.at(-1) : stops[0];
                (next ?? headingRef.current)?.focus();
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [cityResults.length, cityError, citySearched, completeAndRestoreFocus]);

    // Debounced city search
    useEffect(() => {
        if (cityQuery.trim().length < 2)
            return;
        let cancelled = false;
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            setCityLoading(true);
            setCityError(null);
            try {
                const results = await searchCities(cityQuery, controller.signal);
                if (cancelled || controller.signal.aborted)
                    return;
                setCityResults(results);
                setCitySearched(true);
                setActiveCityIndex(results.length > 0 ? 0 : -1);
                setCityLoading(false);
            }
            catch (err) {
                if (cancelled || controller.signal.aborted)
                    return;
                if (err instanceof DOMException && err.name === "AbortError")
                    return;
                setCityResults([]);
                setCitySearched(true);
                setActiveCityIndex(-1);
                setCityLoading(false);
                setCityError(err instanceof Error ? err.message : "Could not search cities right now.");
            }
        }, 320);
        return () => {
            cancelled = true;
            controller.abort();
            clearTimeout(timer);
        };
    }, [cityQuery]);

    useEffect(() => {
        if (cityResults.length === 0 && !cityError && !citySearched)
            return;
        const onPointerDown = (e: PointerEvent) => {
            if (cityBoxRef.current && !cityBoxRef.current.contains(e.target as Node)) {
                setCityResults([]);
                setCitySearched(false);
                setCityError(null);
                setActiveCityIndex(-1);
            }
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [cityResults.length, cityError, citySearched]);

    const handleCityQueryChange = (val: string) => {
        setCityQuery(val);
        setCityResults([]);
        setCityLoading(false);
        setCityError(null);
        setCitySearched(false);
        setActiveCityIndex(-1);
    };

    const handleSelectCity = (city: GeoCityResult) => {
        general.updateManualLocation({
            name: city.name,
            lat: city.lat,
            lon: city.lon,
        });
        handleCityQueryChange("");
    };

    const handleCityKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Escape" && (cityResults.length > 0 || cityError || citySearched)) {
            e.preventDefault();
            e.stopPropagation();
            setCityResults([]);
            setCityError(null);
            setCitySearched(false);
            setActiveCityIndex(-1);
            return;
        }
        if (cityResults.length === 0)
            return;
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveCityIndex((prev) => (prev + 1) % cityResults.length);
        }
        else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveCityIndex((prev) => (prev <= 0 ? cityResults.length - 1 : prev - 1));
        }
        else if (e.key === "Enter" && activeCityIndex >= 0 && cityResults[activeCityIndex]) {
            e.preventDefault();
            handleSelectCity(cityResults[activeCityIndex]);
        }
    };

    const handleEngineKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>, idx: number) => {
        const count = search.availableEngines.length;
        if (count === 0)
            return;
        let nextIdx: number | null = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") {
            nextIdx = (idx + 1) % count;
        }
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
            nextIdx = (idx - 1 + count) % count;
        }
        else if (e.key === "Home") {
            nextIdx = 0;
        }
        else if (e.key === "End") {
            nextIdx = count - 1;
        }
        if (nextIdx !== null) {
            e.preventDefault();
            const targetEngine = search.availableEngines[nextIdx];
            if (targetEngine) {
                search.setSearchEngineId(targetEngine.id);
                engineRadioRefs.current[nextIdx]?.focus();
            }
        }
    };

    const greetingSelection: "both" | "greeting" | "quote" | "off" = general.showGreeting
        ? general.greetingMode
        : "off";

    const handleGreetingSelection = (next: "both" | "greeting" | "quote" | "off") => {
        if (next === "off") {
            general.setShowGreeting(false);
        }
        else {
            if (!general.showGreeting) {
                general.setShowGreeting(true);
            }
            general.setGreetingMode(next);
        }
    };

    const previewGlobalAccent = (hex: string) => {
        document.documentElement.style.setProperty("--custom-accent", hex);
        document.documentElement.setAttribute("data-accent", "custom");
    };

    const toggleStarterShortcut = (starter: StarterShortcut) => {
        const current = settings.getValue("quicklinks");
        const existingIndex = current.findIndex((link) => shortcutMatchesLink(starter, link));
        if (existingIndex >= 0) {
            const updated = current.filter((_, idx) => idx !== existingIndex);
            quicklinksManager.saveLinks(updated);
            return;
        }
        if (current.length >= 12)
            return;
        if (!settings.getValue("settings-quicklinks")) {
            quicklinksManager.setShowQuicklinks(true);
        }
        const newLink: Quicklink = {
            id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            title: starter.title,
            url: starter.url,
            iconType: "auto",
        };
        quicklinksManager.saveLinks([...current, newLink]);
    };

    const ctaTextClass = appearance.accentColor === "custom" && hexToHsl(appearance.customColor).l < 45
        ? "text-[var(--foreground)]"
        : "text-[var(--background)]";

    const activeAccentName = appearance.accentColor === "auto"
        ? "Auto"
        : appearance.accentColor === "custom"
            ? appearance.customColor.toUpperCase()
            : (ACCENT_PRESETS.find((p) => p.id === appearance.accentColor)?.name ?? appearance.accentColor);

    const activeEngine = search.availableEngines.find((e) => e.id === search.searchEngineId) ?? search.availableEngines[0];
    const activeEngineName = activeEngine?.name ?? "Google";
    const activeEngineDomain = activeEngine?.domain ?? "google.com";

    // Full-screen atmospheric backdrop resolved from user's live choice
    const activeBackdrop = useMemo(() => {
        if (background.bgType === "curated") {
            const url = sanitizeUrl(background.bgCuratedUrl, { allowRelative: true });
            const artwork = findCuratedWallpaperByUrl(background.bgCuratedUrl);
            return {
                url,
                artwork: artwork ?? null,
                credit: artwork ? `Art by ${artwork.photographer}` : null,
            };
        }
        if (background.bgType === "bing") {
            const url = background.bingData?.url
                ? sanitizeUrl(background.bingData.url, { allowRelative: true })
                : null;
            return {
                url,
                artwork: null,
                credit: background.bingData?.title || background.bingData?.copyright || null,
            };
        }
        if (background.bgType === "upload") {
            return {
                url: background.uploadPreview,
                artwork: null,
                credit: null,
            };
        }
        if (background.bgType === "url") {
            return {
                url: sanitizeUrl(background.bgUrlLink, { allowRelative: true }),
                artwork: null,
                credit: null,
            };
        }
        return {
            url: null,
            artwork: null,
            credit: null,
        };
    }, [background.bgType, background.bgCuratedUrl, background.bingData, background.uploadPreview, background.bgUrlLink]);

    const backdropAside = background.bgType === "upload"
        ? "Your image"
        : background.bgType === "url"
            ? "Image link"
            : background.bgType === "curated" && activeBackdrop.artwork
                ? activeBackdrop.artwork.name
                : undefined;

    const searchShapePreviewClass = search.searchBarShape === "sharp"
        ? "rounded-lg"
        : search.searchBarShape === "rounded"
            ? "rounded-2xl"
            : "rounded-full";

    const cityListId = `${fieldId}-onboarding-city-list`;
    const showCityDropdown = cityResults.length > 0;
    const isLastStep = step === TOTAL_STEPS - 1;
    const trimmedName = general.username.trim();

    const stepHeading = [
        isRetake ? "Welcome back to Atrium" : "Welcome to Atrium",
        "Style your header",
        "Set your canvas",
        "Search & quick launch",
        "Tune your corners",
        "Ready to focus",
    ][step];

    const stepDescription = [
        "A calm, customizable start page with ambient themes, quicklinks, and widgets for every new tab.",
        "Choose how your greeting and daily quote appear when you open a tab.",
        "Three quick choices: an accent, a backdrop, and a search bar feel.",
        "Pick how you search and pin the sites you open most.",
        "Keep weather and your inbox a glance away, or leave the corners bare.",
        "A few quiet shortcuts to help you move effortlessly.",
    ][step];

    return (
      <div
        data-onboarding-overlay
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="fixed inset-0 z-[90] flex flex-col overflow-hidden bg-[var(--background)] text-[var(--foreground)] text-left animate-fade-in"
      >
        {/* Immersive Full-Screen Atrium Atmosphere */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div
            className="absolute inset-0"
            style={{
                backgroundImage: "radial-gradient(circle at 50% 30%, #0a0b16 0%, #030307 100%)",
            }}
          />
          {activeBackdrop.url && (
            <>
              <img
                src={activeBackdrop.url}
                alt=""
                className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
              />
              <div className="absolute inset-0 bg-[#030307]/64" />
              <div
                className="absolute inset-0"
                style={{
                    background: "radial-gradient(circle at 50% 45%, rgba(3, 3, 7, 0.35) 0%, rgba(3, 3, 7, 0.82) 100%)",
                }}
              />
            </>
          )}
          <div className="absolute top-[38%] left-1/2 w-[360px] h-[360px] sm:w-[620px] sm:h-[620px] rounded-full bg-[var(--accent)]/12 blur-[110px] animate-breathe" />
        </div>

        {/* Quiet Floating Top Bar */}
        <header className="px-5 sm:px-10 pt-[max(1rem,var(--safe-area-top))] pb-3 sm:py-6 flex items-center justify-between gap-4 shrink-0 select-none">
          <div className="flex items-center gap-2.5 min-w-0">
            <AtriumLogo className="w-7 h-7 shrink-0 drop-shadow-sm" />
            <span className="text-xs sm:text-[13px] font-medium tracking-wide text-[var(--foreground)]/85 truncate">
              {isRetake ? "Atrium Setup" : "Atrium"}
            </span>
          </div>

          {/* Minimal Step Bars */}
          <nav
            aria-label="Setup steps"
            className="flex items-center gap-1.5 sm:gap-2"
          >
            {STEP_LABELS.map((label, idx) => {
              const isCurrent = idx === step;
              const isCompleted = idx < step;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(idx)}
                  aria-label={`Step ${idx + 1}: ${label}`}
                  aria-current={isCurrent ? "step" : undefined}
                  className="group py-2.5 px-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm"
                >
                  <span
                    className={`block h-[2.5px] rounded-full transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isCurrent
                        ? "w-8 sm:w-10 bg-[var(--accent)]"
                        : isCompleted
                          ? "w-4 sm:w-6 bg-[var(--accent)]/55 group-hover:bg-[var(--accent)]/80"
                          : "w-4 sm:w-6 bg-[var(--foreground)]/18 group-hover:bg-[var(--foreground)]/38"
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1 shrink-0">
            {!isLastStep && (
              <button
                type="button"
                onClick={() => completeAndRestoreFocus(false)}
                className="h-9 sm:h-8 px-3 rounded-full text-xs font-medium text-[var(--foreground)]/55 hover:text-[var(--foreground)] hover:bg-[var(--foreground)]/[0.06] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              >
                Skip
              </button>
            )}
            <button
              type="button"
              onClick={() => completeAndRestoreFocus(false)}
              aria-label="Close setup"
              className="w-9 h-9 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[var(--foreground)]/50 hover:text-[var(--foreground)] hover:bg-[var(--foreground)]/[0.06] active:scale-90 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Centered Spacious Stage */}
        <div
          ref={scrollBodyRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-10 py-6 custom-scrollbar flex flex-col"
        >
          <div key={step} className="w-full max-w-[500px] mx-auto my-auto flex flex-col gap-7 animate-fade-in">
            {/* Step Intro */}
            <div className="flex flex-col items-center text-center gap-2.5">
              {(step === 0 || isLastStep) && (
                <div className="mb-1 relative">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-2xl blur-xl opacity-55"
                    style={{ background: "var(--accent-glow)" }}
                  />
                  <AtriumLogo className="relative w-12 h-12 sm:w-14 sm:h-14 shadow-lg" decorative />
                </div>
              )}

              <h2
                ref={headingRef}
                id={titleId}
                tabIndex={-1}
                className="text-3xl sm:text-4xl font-light tracking-tight text-[var(--foreground)] leading-tight focus:outline-none"
              >
                {stepHeading}
              </h2>
              <p className="text-sm sm:text-[15px] text-[var(--foreground)]/65 leading-relaxed max-w-md">
                {stepDescription}
              </p>
            </div>

            {/* STEP 1: Welcome, About Atrium, Core Features & Name */}
            {step === 0 && (
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor={`${fieldId}-name`}
                    className="text-xs font-medium text-[var(--foreground)]/75 text-center"
                  >
                    What should we call you? <span className="text-[var(--foreground)]/40 font-normal">(optional)</span>
                  </label>
                  <div className="relative">
                    <input
                      id={`${fieldId}-name`}
                      type="text"
                      value={general.username}
                      onChange={(e) => general.setUsername(e.target.value)}
                      placeholder="e.g. Alex"
                      maxLength={20}
                      autoComplete="given-name"
                      className={`${INPUT_CLS} text-center px-10`}
                    />
                    {general.username && (
                      <button
                        type="button"
                        onClick={() => general.setUsername("")}
                        aria-label="Clear display name"
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--foreground)]/45 hover:text-[var(--foreground)] absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Core Features & Maker */}
                <div className="border-y border-[var(--divider)] divide-y divide-[var(--divider)]">
                  {CORE_FEATURES.map((feature) => (
                    <div key={feature.title} className="py-3 flex flex-col gap-0.5">
                      <span className="text-[13px] font-medium text-[var(--foreground)]/92">
                        {feature.title}
                      </span>
                      <span className="text-xs text-[var(--foreground)]/55 leading-relaxed">
                        {feature.description}
                      </span>
                    </div>
                  ))}
                  {creator && (
                    <div className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[var(--foreground)]/55">
                        Created by{" "}
                        <span className="text-[var(--foreground)]/85 font-medium">{creator.name}</span>{" "}
                        <span className="text-[var(--foreground)]/45">({creator.handle})</span>
                        {coContributors.length > 0 && (
                          <span>
                            {" "}&amp; {coContributors.map((c) => c.name).join(", ")}
                          </span>
                        )}
                      </span>
                      <span className="text-[var(--foreground)]/40">MIT Open Source</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 2: Header Style Customization */}
            {step === 1 && (
              <div className="flex flex-col gap-7">
                {/* Spacious Live Header Preview */}
                <div className="min-h-[88px] flex flex-col items-center justify-center text-center px-2">
                  {general.showGreeting ? (
                    <div
                      data-onboarding-greeting-preview
                      className="flex flex-col items-center text-center select-none"
                    >
                      {general.greetingMode !== "quote" && (
                        <div className="flex items-baseline justify-center gap-0.5 sm:gap-1">
                          <span
                            className="text-3xl sm:text-4xl font-light tracking-tight greeting-gradient"
                            style={{
                                "--greeting-gradient-angle": GREETING_GRADIENT_ANGLES[general.greetingGradientStart],
                                "--greeting-gradient-stop": `${general.greetingGradientStop}%`,
                            } as CSSProperties}
                          >
                            {salutation}
                            {trimmedName ? `, ${trimmedName}` : ""}
                          </span>
                          <span
                            aria-hidden="true"
                            className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[var(--accent)] inline-block align-middle -translate-y-0.5 sm:-translate-y-1 shrink-0"
                          />
                        </div>
                      )}
                      {general.greetingMode !== "greeting" && (
                        <p
                          className={`font-light text-readable text-xs sm:text-sm leading-relaxed text-[var(--foreground)]/70 ${
                            general.greetingMode === "both" ? "mt-2.5" : ""
                          }`}
                        >
                          &ldquo;Simplicity is the ultimate sophistication.&rdquo;
                          <span className="whitespace-nowrap"> &mdash; Leonardo da Vinci</span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-[var(--foreground)]/40">
                      Header hidden on new tabs
                    </span>
                  )}
                </div>

                {/* Header Style Controls */}
                <div className="flex flex-col gap-5 items-center">
                  <div className="w-full flex flex-col gap-2 items-center">
                    <span className="text-xs font-medium text-[var(--foreground)]/75">
                      Header style
                    </span>
                    <SettingsSegmented
                      ariaLabel="Header style"
                      fullWidth
                      value={greetingSelection}
                      onChange={handleGreetingSelection}
                      options={[
                          { id: "both", label: "Both" },
                          { id: "greeting", label: "Greeting" },
                          { id: "quote", label: "Quote" },
                          { id: "off", label: "Hidden" },
                      ]}
                    />
                  </div>

                  {general.showGreeting && general.greetingMode !== "quote" && (
                    <div className="w-full flex flex-col gap-2 items-center animate-fade-in">
                      <span className="text-xs font-medium text-[var(--foreground)]/65">
                        Gradient direction
                      </span>
                      <SettingsSegmented
                        ariaLabel="Gradient direction"
                        fullWidth
                        value={general.greetingGradientStart}
                        onChange={general.setGreetingGradientStart}
                        options={[
                            { id: "left", label: "Left" },
                            { id: "right", label: "Right" },
                            { id: "top", label: "Top" },
                            { id: "bottom", label: "Bottom" },
                        ]}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 3: Canvas (Accent, Backdrop & Search Feel) */}
            {step === 2 && (
              <div className="flex flex-col">
                <OnboardingSubstep
                  index="01"
                  title="Accent"
                >
                  <AccentSwatches
                    selectedId={appearance.accentColor}
                    onSelect={(id) => appearance.setAccent(id)}
                    customColor={appearance.customColor}
                    onCustomPreview={previewGlobalAccent}
                    onCustomColorChange={appearance.saveCustomColor}
                    showPicker={showCustomPicker}
                    setShowPicker={setShowCustomPicker}
                    autoColor={background.bgType !== "default" ? appearance.autoColor : undefined}
                  />
                </OnboardingSubstep>

                <OnboardingSubstep
                  index="02"
                  title="Backdrop"
                  aside={backdropAside}
                  divider
                >
                  <div className="flex flex-col gap-3">
                    {/* Primary Base Modes: Obsidian & Bing Daily */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        aria-pressed={background.bgType === "default"}
                        onClick={() => background.setBgType("default")}
                        className={`group/bg relative h-[68px] rounded-2xl overflow-hidden text-left transition-[border-color,transform,box-shadow] duration-200 active:scale-[0.98] cursor-pointer border bg-[#030307] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                          background.bgType === "default"
                            ? "border-[var(--accent)] ring-1 ring-[var(--accent)]/40 shadow-[0_0_24px_-6px_var(--accent-glow)]"
                            : "border-white/[0.08] hover:border-white/25"
                        }`}
                        style={{
                            backgroundImage: "radial-gradient(circle at 50% 24%, var(--accent-glow) 0%, transparent 74%)",
                        }}
                      >
                        <div className="absolute inset-x-0 bottom-0 px-3 py-2 flex items-center justify-between gap-1">
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-medium text-[var(--foreground)] truncate">
                              Obsidian
                            </span>
                            <span className="text-[10px] text-[var(--foreground)]/45 truncate">
                              Ambient glow
                            </span>
                          </div>
                          {background.bgType === "default" && (
                            <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" strokeWidth={2.5} />
                          )}
                        </div>
                      </button>

                      <button
                        type="button"
                        aria-pressed={background.bgType === "bing"}
                        onClick={() => void background.selectBing()}
                        className={`group/bg relative h-[68px] rounded-2xl overflow-hidden text-left transition-[border-color,transform,box-shadow] duration-200 active:scale-[0.98] cursor-pointer border bg-[var(--foreground)]/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                          background.bgType === "bing"
                            ? "border-[var(--accent)] ring-1 ring-[var(--accent)]/40 shadow-[0_0_24px_-6px_var(--accent-glow)]"
                            : "border-white/[0.08] hover:border-white/25"
                        }`}
                      >
                        {background.bingData?.url && (
                          <img
                            src={background.bingData.url}
                            alt=""
                            loading="lazy"
                            className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover/bg:scale-105 transition-transform duration-500"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#030307]/85 via-[#030307]/25 to-transparent" />
                        <div className="absolute top-2 left-3">
                          {background.bingLoading ? (
                            <Loader2 className="w-3.5 h-3.5 text-[var(--accent)] animate-spin" />
                          ) : (
                            <Compass className="w-3.5 h-3.5 text-[var(--accent)]" strokeWidth={1.75} />
                          )}
                        </div>
                        <div className="absolute inset-x-0 bottom-0 px-3 py-2 flex items-center justify-between gap-1">
                          <span className="text-xs font-medium text-[var(--foreground)] truncate">
                            Bing Daily
                          </span>
                          {background.bgType === "bing" && (
                            <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" strokeWidth={2.5} />
                          )}
                        </div>
                      </button>
                    </div>

                    {/* Curated Artwork by Alim Joldaspayev */}
                    <div className="flex flex-col gap-2 pt-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[var(--foreground)]/55 truncate">
                          Artwork by {ALIM_DESIGNER_CREDIT.name}
                        </span>
                        <button
                          type="button"
                          aria-label="Shuffle Alim Joldaspayev artwork"
                          onClick={() => background.cycleWallpaper("random", "all")}
                          className="h-7 px-2.5 rounded-full border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-[11px] font-medium text-[var(--accent)] inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                        >
                          <Shuffle className="w-3 h-3" />
                          <span>Shuffle</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {featuredWallpapers.map((artwork) => {
                          const isSelected = background.bgType === "curated" && background.bgCuratedUrl === artwork.url;
                          const seriesTag = artwork.collection === "ascii" ? "ASCII" : "Halftone";
                          return (
                            <button
                              key={artwork.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => background.selectCurated(artwork.url, artwork.photographer, artwork.profileUrl)}
                              className={`group/bg flex flex-col overflow-hidden rounded-xl border text-left transition-[border-color,background-color,box-shadow,transform] duration-200 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                                isSelected
                                  ? "border-[var(--accent)]/80 bg-[var(--accent)]/[0.08] shadow-[0_0_20px_-6px_var(--accent-glow)]"
                                  : "border-white/[0.08] bg-[var(--foreground)]/[0.02] hover:border-white/25"
                              }`}
                            >
                              <div className="relative h-[56px] w-full overflow-hidden bg-[#04050b] border-b border-white/[0.06]">
                                <img
                                  src={artwork.thumbnail}
                                  alt=""
                                  loading="lazy"
                                  decoding="async"
                                  className="w-full h-full object-cover opacity-90 group-hover/bg:scale-105 transition-transform duration-500"
                                />
                                <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-[#030307]/75 font-mono text-[8px] uppercase tracking-wider text-[var(--foreground)]/75 leading-none">
                                  {seriesTag}
                                </span>
                                {isSelected && (
                                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[var(--accent)] text-[var(--background)] flex items-center justify-center shadow-xs">
                                    <Check className="w-2.5 h-2.5" strokeWidth={2.75} />
                                  </span>
                                )}
                              </div>
                              <div className="px-2 py-1.5 min-w-0">
                                <span className="block text-[11px] font-medium text-[var(--foreground)]/90 truncate">
                                  {artwork.name}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {background.bgType === "bing" && background.bingError && !background.bingData && (
                      <p role="alert" className="text-xs text-rose-400">
                        {background.bingError}
                      </p>
                    )}
                  </div>
                </OnboardingSubstep>

                <OnboardingSubstep
                  index="03"
                  title="Search bar"
                  divider
                >
                  <div className="flex flex-col gap-3">
                    <div
                      aria-hidden="true"
                      data-onboarding-search-preview
                      className={`w-full h-11 px-4 flex items-center justify-between gap-3 transition-all duration-300 ${searchShapePreviewClass} ${
                        search.searchBarStyle === "solid" ? "solid-input" : "glass-input"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Favicon
                          link={{ id: `preview-${search.searchEngineId}`, title: activeEngineName, url: `https://${activeEngineDomain}`, iconType: "auto" }}
                          size="xs"
                        />
                        <span className="text-xs text-[var(--foreground)]/55 truncate">
                          Search {activeEngineName}...
                        </span>
                      </div>
                      <Search className="w-3.5 h-3.5 text-[var(--foreground)]/40 shrink-0" />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <SettingsSegmented
                        ariaLabel="Search bar material"
                        value={search.searchBarStyle}
                        onChange={search.setSearchBarStyle}
                        options={[
                            { id: "glass", label: "Glassy" },
                            { id: "solid", label: "Solid" },
                        ]}
                      />
                      <SettingsSegmented
                        ariaLabel="Search bar corners"
                        value={search.searchBarShape}
                        onChange={search.setSearchBarShape}
                        options={[
                            { id: "pill", label: "Pill" },
                            { id: "rounded", label: "Rounded" },
                            { id: "sharp", label: "Sharp" },
                        ]}
                      />
                    </div>
                  </div>
                </OnboardingSubstep>
              </div>
            )}

            {/* STEP 4: Search Provider & Starter Shortcuts */}
            {step === 3 && (
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <span id={`${fieldId}-engine-label`} className="text-xs font-medium text-[var(--foreground)]/80">
                    Default search engine
                  </span>
                  <div
                    role="radiogroup"
                    aria-labelledby={`${fieldId}-engine-label`}
                    className="border-y border-[var(--divider)] divide-y divide-[var(--divider)]"
                  >
                    {search.availableEngines.map((engine, idx) => {
                      const isSelected = search.searchEngineId === engine.id;
                      return (
                        <button
                          key={engine.id}
                          ref={(el) => { engineRadioRefs.current[idx] = el; }}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          tabIndex={isSelected ? 0 : -1}
                          onClick={() => search.setSearchEngineId(engine.id)}
                          onKeyDown={(e) => handleEngineKeyDown(e, idx)}
                          className={`w-[calc(100%+1rem)] -mx-2 px-2.5 py-2.5 min-h-[44px] rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)] ${
                            isSelected ? "bg-[var(--accent)]/[0.1]" : "hover:bg-[var(--foreground)]/[0.04]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Favicon
                              link={{ id: `engine-${engine.id}`, title: engine.name, url: `https://${engine.domain}`, iconType: "auto" }}
                              size="xs"
                            />
                            <span className="text-[13px] font-medium text-[var(--foreground)] truncate">
                              {engine.name}
                            </span>
                          </span>
                          <span className="flex items-center gap-2.5 shrink-0">
                            <span className="text-[11px] text-[var(--foreground)]/45">
                              {engine.privacyLabel}
                            </span>
                            <span
                              aria-hidden="true"
                              className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                                isSelected
                                  ? "border-[var(--accent)] bg-[var(--accent)]"
                                  : "border-[var(--foreground)]/25"
                              }`}
                            >
                              {isSelected && (
                                <Check className={`w-2.5 h-2.5 ${ctaTextClass}`} strokeWidth={3} />
                              )}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Starter Shortcuts */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[var(--foreground)]/80">
                      Quick shortcuts
                    </span>
                    <span className="tabular-nums text-[var(--foreground)]/45">
                      {quicklinksManager.quicklinks.length}/12
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {STARTER_SHORTCUTS.map((starter) => {
                      const isPinned = quicklinksManager.quicklinks.some((link) =>
                          shortcutMatchesLink(starter, link)
                      );
                      const atLimit = !isPinned && quicklinksManager.quicklinks.length >= 12;
                      return (
                        <button
                          key={starter.id}
                          type="button"
                          aria-pressed={isPinned}
                          disabled={atLimit}
                          onClick={() => toggleStarterShortcut(starter)}
                          className={`min-h-[38px] sm:min-h-[34px] px-3 rounded-full border text-xs font-medium inline-flex items-center gap-2 transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                            isPinned
                              ? "border-[var(--accent)]/60 bg-[var(--accent)]/14 text-[var(--foreground)]"
                              : "border-white/[0.08] bg-[var(--foreground)]/[0.03] text-[var(--foreground)]/75 hover:text-[var(--foreground)] hover:border-white/20"
                          }`}
                        >
                          <Favicon
                            link={{ id: starter.id, title: starter.title, url: starter.url, iconType: "auto" }}
                            size="xs"
                          />
                          <span>{starter.title}</span>
                          {isPinned ? (
                            <Check className="w-3 h-3 text-[var(--accent)]" strokeWidth={2.5} />
                          ) : (
                            <Plus className="w-3 h-3 text-[var(--foreground)]/40" strokeWidth={2} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: Ambient Corner Widgets */}
            {step === 4 && (
              <div className="border-y border-[var(--divider)] divide-y divide-[var(--divider)]">
                {/* Weather */}
                <div className="py-4 flex flex-col gap-3.5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[13px] font-medium text-[var(--foreground)]/95">
                        Weather
                      </span>
                      <span className="text-xs text-[var(--foreground)]/55">
                        Local conditions &amp; forecast in the top-left corner
                      </span>
                    </div>
                    <SettingsSwitch
                      checked={general.showWeather}
                      onChange={general.setShowWeather}
                      ariaLabel="Toggle weather widget"
                    />
                  </div>

                  {general.showWeather && (
                    <div className="pl-3.5 border-l border-[var(--divider)] flex flex-col gap-3 pt-0.5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-[var(--foreground)]/75">
                          Temperature
                        </span>
                        <SettingsSegmented
                          ariaLabel="Temperature Unit"
                          value={general.tempUnit}
                          onChange={general.setTempUnit}
                          options={[
                              { id: "celsius", label: "\u00b0C" },
                              { id: "fahrenheit", label: "\u00b0F" },
                          ]}
                        />
                      </div>

                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs text-[var(--foreground)]/75">
                            Location
                          </span>
                          <SettingsSegmented
                            ariaLabel="Weather Location Mode"
                            value={general.weatherMode}
                            onChange={general.setWeatherMode}
                            options={[
                                { id: "auto", label: "GPS Auto" },
                                { id: "manual", label: "City" },
                            ]}
                          />
                        </div>

                        {general.weatherMode === "manual" && (
                          <div ref={cityBoxRef} className="relative">
                            {general.manualLocation ? (
                              <div className="flex items-center justify-between px-3 h-10 rounded-xl bg-[var(--foreground)]/[0.04] border border-[var(--glass-border)] text-xs">
                                <span className="truncate font-medium flex items-center gap-2 text-[var(--foreground)]/90">
                                  <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                                  {general.manualLocation.name}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Clear weather city"
                                  onClick={() => general.updateManualLocation(null)}
                                  className="w-8 h-8 -mr-1 flex items-center justify-center rounded-md text-[var(--foreground)]/45 hover:text-rose-400 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="relative">
                                <input
                                  type="text"
                                  role="combobox"
                                  aria-autocomplete="list"
                                  aria-expanded={showCityDropdown}
                                  aria-controls={cityListId}
                                  aria-activedescendant={activeCityIndex >= 0 && cityResults[activeCityIndex] ? `${cityListId}-${activeCityIndex}` : undefined}
                                  aria-label="Search weather city"
                                  placeholder="Search city (London, Tokyo)..."
                                  value={cityQuery}
                                  onChange={(e) => handleCityQueryChange(e.target.value)}
                                  onKeyDown={handleCityKeyDown}
                                  className={`${INPUT_CLS} h-10 pl-9 pr-9 rounded-xl`}
                                />
                                <Search className="w-3.5 h-3.5 text-[var(--foreground)]/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                {cityLoading && (
                                  <Loader2 className="w-3.5 h-3.5 text-[var(--accent)] animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                                )}

                                {showCityDropdown && (
                                  <div
                                    id={cityListId}
                                    role="listbox"
                                    aria-label="City results"
                                    className="mt-1.5 rounded-xl bg-[var(--sheet-bg-solid)] border border-[var(--sheet-border)] overflow-hidden divide-y divide-[var(--divider)]"
                                  >
                                    {cityResults.map((city, idx) => (
                                      <button
                                        key={`${city.lat}-${city.lon}-${idx}`}
                                        id={`${cityListId}-${idx}`}
                                        role="option"
                                        aria-selected={idx === activeCityIndex}
                                        type="button"
                                        onMouseEnter={() => setActiveCityIndex(idx)}
                                        onClick={() => handleSelectCity(city)}
                                        className={`w-full px-3 py-2.5 text-left text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                                          idx === activeCityIndex
                                            ? "text-[var(--accent)] bg-[var(--accent)]/12"
                                            : "text-[var(--foreground)]/85 hover:bg-[var(--sheet-hover)]"
                                        }`}
                                      >
                                        <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                                        <span className="truncate">{city.name}</span>
                                      </button>
                                    ))}
                                  </div>
                                )}

                                {cityError && (
                                  <p role="alert" className="mt-1.5 text-xs text-rose-400">
                                    {cityError}
                                  </p>
                                )}
                                {!cityError && !cityLoading && citySearched && cityResults.length === 0 && (
                                  <p className="mt-1.5 text-xs text-[var(--foreground)]/55">
                                    No matching cities found.
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Email Shortcut */}
                <div className="py-4 flex flex-col gap-3.5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[13px] font-medium text-[var(--foreground)]/95">
                        Inbox shortcut
                      </span>
                      <span className="text-xs text-[var(--foreground)]/55">
                        Quick link to your email in the top-right corner
                      </span>
                    </div>
                    <SettingsSwitch
                      checked={general.showMailButton}
                      onChange={general.setShowMailButton}
                      ariaLabel="Toggle email shortcut"
                    />
                  </div>

                  {general.showMailButton && (
                    <div className="pl-3.5 border-l border-[var(--divider)] flex flex-col gap-1.5 pt-0.5 animate-fade-in">
                      <div className="grid grid-cols-3 gap-1.5">
                        {MAIL_PROVIDER_CHOICES.map((provider) => {
                          const selected = general.mailService === provider.id;
                          const providerUrl = MAIL_ICON_URLS[provider.id] ?? MAIL_PROVIDERS[provider.id].url;
                          return (
                            <button
                              key={provider.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => general.setMailService(provider.id)}
                              className={`group/mail relative min-h-[46px] px-2 rounded-xl border inline-flex items-center justify-center gap-2 transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)] ${
                                selected
                                  ? "border-[var(--accent)]/55 bg-[var(--accent)]/[0.12]"
                                  : "border-white/[0.07] bg-[var(--foreground)]/[0.035] hover:bg-[var(--foreground)]/[0.065]"
                              }`}
                            >
                              <Favicon
                                link={{ id: `mail-${provider.id}`, title: provider.label, url: providerUrl, iconType: "auto" }}
                                size="xs"
                              />
                              <span
                                className={`text-xs font-medium truncate ${
                                  selected ? "text-[var(--foreground)]" : "text-[var(--foreground)]/70 group-hover/mail:text-[var(--foreground)]/90"
                                }`}
                              >
                                {provider.label}
                              </span>
                              {selected && (
                                <Check
                                  className="w-3 h-3 text-[var(--accent)] absolute top-1 right-1 shrink-0"
                                  strokeWidth={2.5}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Custom mail service */}
                      <button
                        type="button"
                        aria-pressed={general.mailService === "custom"}
                        aria-expanded={general.mailService === "custom"}
                        onClick={() => general.setMailService("custom")}
                        className={`group/mail relative min-h-[46px] px-3 rounded-xl border inline-flex items-center gap-2.5 text-left transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)] ${
                          general.mailService === "custom"
                            ? "border-[var(--accent)]/55 bg-[var(--accent)]/[0.12]"
                            : "border-white/[0.07] bg-[var(--foreground)]/[0.035] hover:bg-[var(--foreground)]/[0.065]"
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                            general.mailService === "custom"
                              ? "bg-[var(--accent)]/20 text-[var(--accent)]"
                              : "bg-[var(--foreground)]/[0.06] text-[var(--foreground)]/55"
                          }`}
                        >
                          <AtSign className="w-3 h-3" strokeWidth={2} />
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            general.mailService === "custom" ? "text-[var(--foreground)]" : "text-[var(--foreground)]/70 group-hover/mail:text-[var(--foreground)]/90"
                          }`}
                        >
                          Custom mail service
                        </span>
                        {general.mailService === "custom" && (
                          <Check className="w-3 h-3 text-[var(--accent)] absolute top-1 right-2 shrink-0" strokeWidth={2.5} />
                        )}
                      </button>

                      {general.mailService === "custom" && (
                        <div className="flex flex-col gap-1 animate-fade-in">
                          <input
                            type="text"
                            inputMode="url"
                            aria-label="Custom webmail address"
                            value={general.customMailUrl}
                            onChange={(e) => general.setCustomMailUrl(e.target.value)}
                            placeholder="https://mail.example.com or mailto:..."
                            spellCheck={false}
                            autoComplete="off"
                            className={`${INPUT_CLS} h-10 rounded-xl font-mono text-[13px]`}
                          />
                          <span className="text-[11px] text-[var(--foreground)]/40 pl-1">
                            Any webmail URL or mailto: link.
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 6: Ready */}
            {step === 5 && (
              <div className="flex flex-col gap-5">
                <div className="border-y border-[var(--divider)] divide-y divide-[var(--divider)]">
                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[13px] font-medium text-[var(--foreground)]/95">
                        Jump to search
                      </span>
                      <span className="text-xs text-[var(--foreground)]/55">
                        Focus the search bar from anywhere
                      </span>
                    </div>
                    <span className="shrink-0 flex items-center gap-1 font-mono text-[11px] text-[var(--accent)]">
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--foreground)]/[0.06] border border-[var(--divider)]">/</kbd>
                      <span className="text-[var(--foreground)]/35">or</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-[var(--foreground)]/[0.06] border border-[var(--divider)]">
                        {isMac ? "\u2318K" : "Ctrl+K"}
                      </kbd>
                    </span>
                  </div>

                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[13px] font-medium text-[var(--foreground)]/95">
                        Search directly
                      </span>
                      <span className="text-xs text-[var(--foreground)]/55">
                        Type <span className="font-mono text-[var(--foreground)]/80">!gh react</span> or <span className="font-mono text-[var(--foreground)]/80">!yt lofi</span>
                      </span>
                    </div>
                    <kbd className="shrink-0 px-1.5 py-0.5 rounded font-mono text-[11px] text-[var(--accent)] bg-[var(--foreground)]/[0.06] border border-[var(--divider)]">
                      !bang
                    </kbd>
                  </div>

                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[13px] font-medium text-[var(--foreground)]/95">
                        Open shortcuts fast
                      </span>
                      <span className="text-xs text-[var(--foreground)]/55">
                        Press number keys for your pinned sites
                      </span>
                    </div>
                    <kbd className="shrink-0 px-1.5 py-0.5 rounded font-mono text-[11px] text-[var(--accent)] bg-[var(--foreground)]/[0.06] border border-[var(--divider)]">
                      1&ndash;9
                    </kbd>
                  </div>

                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[13px] font-medium text-[var(--foreground)]/95">
                        Change anything anytime
                      </span>
                      <span className="text-xs text-[var(--foreground)]/55">
                        Tap the edit icon in the bottom-right corner
                      </span>
                    </div>
                    <span
                      aria-hidden="true"
                      className="shrink-0 w-7 h-7 rounded-full bg-[var(--foreground)]/[0.06] border border-[var(--divider)] flex items-center justify-center text-[var(--accent)]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[var(--foreground)]/50">
                  <span>{activeEngineName}</span>
                  <span aria-hidden="true">&middot;</span>
                  <span className="text-[var(--accent)]">{activeAccentName}</span>
                  <span aria-hidden="true">&middot;</span>
                  <span>{quicklinksManager.quicklinks.length} shortcuts</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quiet Floating Bottom Bar */}
        <footer className="px-5 sm:px-10 pt-3 pb-[max(1.25rem,var(--safe-area-bottom))] sm:py-6 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="min-h-[42px] sm:min-h-[38px] px-3.5 -ml-2 rounded-full text-xs font-medium text-[var(--foreground)]/65 hover:text-[var(--foreground)] hover:bg-[var(--foreground)]/[0.06] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : activeBackdrop.credit ? (
              <span className="hidden sm:inline text-[11px] text-[var(--foreground)]/45 truncate max-w-[240px]">
                {activeBackdrop.credit}
              </span>
            ) : (
              <span className="hidden sm:inline text-xs text-[var(--foreground)]/40">
                Everything stays private on your device
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {isLastStep ? (
              <>
                <button
                  type="button"
                  onClick={() => completeAndRestoreFocus(true)}
                  className="min-h-[42px] sm:min-h-[38px] px-4 rounded-full border border-[var(--divider)] hover:bg-[var(--foreground)]/[0.06] text-xs font-medium text-[var(--foreground)]/80 hover:text-[var(--foreground)] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>Preferences</span>
                </button>
                <button
                  type="button"
                  onClick={() => completeAndRestoreFocus(false)}
                  className={`min-h-[42px] sm:min-h-[38px] px-5 rounded-full bg-[var(--accent)] hover:opacity-92 active:scale-[0.98] ${ctaTextClass} text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-[opacity,transform] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]`}
                >
                  <span>{isRetake ? "Done" : "Get started"}</span>
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1))}
                className={`min-h-[42px] sm:min-h-[38px] px-5 rounded-full bg-[var(--accent)] hover:opacity-92 active:scale-[0.98] ${ctaTextClass} text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-[opacity,transform] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]`}
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </footer>
      </div>
    );
}
