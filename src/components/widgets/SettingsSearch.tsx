import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
    Search,
    X,
    Palette,
    Eye,
    Cpu,
    Image as ImageIcon,
    Upload,
    Link as LinkIcon,
    Compass,
    SlidersHorizontal,
    Sparkles,
    Globe,
    LayoutGrid,
    User,
    Users,
    CloudSun,
    Thermometer,
    MessageSquare,
    MapPin,
    Zap,
    Settings2,
    RotateCw,
    ExternalLink,
    Plus,
    Type,
    Clock,
    Pencil,
    LayoutTemplate,
    Quote,
    Mail,
    Command,
    Archive,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import SearchIcon from "@/components/icons/search.svg?react";
import XIcon from "@/components/icons/x.svg?react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { ACCENT_PRESETS } from "@/utils/accent";
import { searchSettings, type SettingEntry } from "@/utils/settingsSearch";
import type {
    AppearanceManager,
    BackgroundManager,
    SearchManager,
    QuicklinksManager,
    GeneralManager,
} from "@/components/settings/types";

interface SettingsSearchProps {
    query: string;
    onQueryChange: (query: string) => void;
    onSelect: (entry: SettingEntry) => void;
    onClose?: () => void;
    isOpen?: boolean;
    inputRef?: RefObject<HTMLInputElement | null>;
    appearance: AppearanceManager;
    background: BackgroundManager;
    search: SearchManager;
    quicklinks: QuicklinksManager;
    general: GeneralManager;
}

const ICONS: Record<string, LucideIcon> = {
    accent: Palette,
    glow: Eye,
    lowmotion: Cpu,
    source: Sparkles,
    bing: Compass,
    curated: ImageIcon,
    "bg-cycle": RotateCw,
    upload: Upload,
    "url-link": LinkIcon,
    opacity: SlidersHorizontal,
    dim: SlidersHorizontal,
    blur: SlidersHorizontal,
    "auto-accent": Sparkles,
    readability: Eye,
    "search-new-tab": ExternalLink,
    "search-autofocus": Search,
    "search-style": LayoutTemplate,
    "search-shape": LayoutTemplate,
    "search-color": Palette,
    provider: Globe,
    bangs: Zap,
    "custom-engines": Settings2,
    "restore-defaults": RotateCw,
    "ql-enable": LayoutGrid,
    "ql-layout": LayoutTemplate,
    "ql-shape": LayoutTemplate,
    "ql-keycaps": Command,
    "ql-labels": Type,
    "ql-add-btn": Plus,
    "ql-manage": Pencil,
    greeting: Sparkles,
    "greeting-mode": Quote,
    "greeting-gradient-start": Palette,
    "greeting-gradient-stop": SlidersHorizontal,
    name: User,
    "weather-toggle": CloudSun,
    location: MapPin,
    "temp-unit": Thermometer,
    forecast: Clock,
    "mail-toggle": Mail,
    "mail-provider": Mail,
    "mail-look": Mail,
    "settings-sync": RotateCw,
    "welcome-setup": Compass,
    discord: MessageSquare,
    contributors: Users,
    "backup-export": Archive,
    "reset-settings": RotateCw,
};

const ON_OFF = (on: boolean) => (on ? "On" : "Off");

const BG_MODE_NAMES: Record<string, string> = {
    default: "Obsidian",
    bing: "Bing Daily",
    curated: "Artwork",
    upload: "Upload",
    url: "Image URL",
};

function accentLabel(appearance: AppearanceManager): string {
    switch (appearance.accentColor) {
        case "auto":
            return "Auto";
        case "custom":
            return "Custom";
        default:
            return (
                ACCENT_PRESETS.find((p) => p.id === appearance.accentColor)?.name ??
                appearance.accentColor
            );
    }
}

function buildEntries(props: Pick<SettingsSearchProps, "appearance" | "background" | "search" | "quicklinks" | "general">): SettingEntry[] {
    const { appearance, background, search, quicklinks, general } = props;
    const weatherCity = general.weatherMode === "auto"
        ? "GPS Auto"
        : general.manualLocation
            ? general.manualLocation.name
            : "Manual";

    return [
        {
            id: "accent",
            group: "Appearance",
            label: "Accent Palette",
            description: "Highlight color for focus rings & glow",
            keywords: ["accent", "color", "colour", "palette", "hue", "swatch", "custom color", "dot"],
            pane: "main",
            anchor: "accent",
            value: accentLabel(appearance),
        },
        {
            id: "glow",
            group: "Appearance",
            label: "Ambient Glow",
            description: "Soft breathing halo behind the search bar",
            keywords: ["glow", "halo", "bloom", "ambient", "breathing", "effect", "animation"],
            pane: "main",
            anchor: "glow",
            value: ON_OFF(appearance.glowEnabled),
        },
        {
            id: "lowmotion",
            group: "Appearance",
            label: "Low Motion Mode",
            description: "Disables animations, blur & ambient loops",
            keywords: [
                "low motion",
                "performance",
                "reduce motion",
                "reduced motion",
                "disable animations",
                "blur",
                "accessibility",
            ],
            pane: "main",
            anchor: "lowmotion",
            value: ON_OFF(appearance.performanceMode),
        },
        {
            id: "search-style",
            group: "Appearance",
            label: "Search Bar Style",
            description: "Frosted glass or opaque solid surface",
            keywords: [
                "search bar style",
                "search style",
                "glass",
                "glassy",
                "solid",
                "opaque",
                "translucent",
                "material",
                "blur",
                "surface",
                "interface",
                "layout",
            ],
            pane: "appearance",
            anchor: "search-style",
            value: search.searchBarStyle === "solid" ? "Solid" : "Glassy",
        },
        {
            id: "search-shape",
            group: "Appearance",
            label: "Search Bar Shape",
            description: "Pill, rounded or sharp corners",
            keywords: [
                "search bar shape",
                "interface",
                "layout",
                "shape",
                "square",
                "brave",
                "bing",
                "corners",
                "corner",
                "radius",
                "pill",
                "rounded",
                "sharp",
            ],
            pane: "appearance",
            anchor: "search-shape",
            value: search.searchBarShape === "rounded"
                ? "Rounded"
                : search.searchBarShape === "sharp"
                    ? "Sharp"
                    : "Pill",
        },
        {
            id: "search-color",
            group: "Appearance",
            label: "Search Bar Color",
            description: "Default, theme accent, presets or custom tint",
            keywords: [
                "search bar color",
                "search color",
                "search tint",
                "custom color",
                "search background",
                "sage",
                "violet",
                "amber",
                "rose",
                "cyan",
                "color",
                "hue",
                "tint",
                "palette",
            ],
            pane: "appearance",
            anchor: "search-color",
            value: search.searchBarColor === "default"
                ? "Default"
                : search.searchBarColor === "accent"
                    ? "Accent"
                    : search.searchBarColor === "custom"
                        ? "Custom"
                        : search.searchBarColor,
        },
        {
            id: "source",
            group: "Wallpaper",
            label: "Background Source",
            description: "Obsidian, Artwork, Bing Daily, upload or link",
            keywords: [
                "background",
                "wallpaper",
                "source",
                "default",
                "gradient",
                "obsidian",
                "artwork",
                "image",
            ],
            pane: "background",
            value: BG_MODE_NAMES[background.bgType] ?? background.bgType,
        },
        {
            id: "bing",
            group: "Wallpaper",
            label: "Bing Daily Wallpaper",
            description: "Auto-rotating photo of the day",
            keywords: ["bing", "daily", "wallpaper", "photo", "auto rotate", "refresh", "of the day"],
            pane: "background",
        },
        {
            id: "curated",
            group: "Wallpaper",
            label: "Artwork by Alim Joldaspayev",
            description: "Browse 60 ASCII & halftone wallpapers by Alim Joldaspayev",
            keywords: [
                "curated",
                "artwork",
                "ascii",
                "ascii art",
                "halftone",
                "halftone art",
                "alim",
                "alimdesigner",
                "wallpaper",
                "shuffle",
                "random",
            ],
            pane: "background",
        },
        {
            id: "bg-cycle",
            group: "Wallpaper",
            label: "Wallpaper Auto-Cycle",
            description: "Cycle wallpapers on every tab, hourly, or daily",
            keywords: [
                "cycle",
                "auto cycle",
                "rotate",
                "shuffle",
                "random wallpaper",
                "slideshow",
                "hourly",
                "daily",
                "every tab",
            ],
            pane: "background",
            anchor: "bg-cycle",
            value: background.bgCycleMode === "off"
                ? "Off"
                : background.bgCycleMode === "new-tab"
                    ? "Every Tab"
                    : background.bgCycleMode === "hourly"
                        ? "Hourly"
                        : "Daily",
        },
        {
            id: "upload",
            group: "Wallpaper",
            label: "Upload Custom Wallpaper",
            description: "Use an image saved on this device",
            keywords: ["upload", "file", "custom", "local", "png", "jpg", "webp", "own image"],
            pane: "background",
        },
        {
            id: "url-link",
            group: "Wallpaper",
            label: "Wallpaper Image Link",
            description: "Paste an image URL from the web",
            keywords: ["url", "link", "paste", "https", "remote", "image address"],
            pane: "background",
        },
        {
            id: "opacity",
            group: "Wallpaper",
            label: "Wallpaper Opacity",
            description: "Overall visibility of the image",
            keywords: ["opacity", "transparent", "alpha", "fade"],
            pane: "background",
            anchor: "bg-adjustments",
            value: `${background.bgOpacity}%`,
        },
        {
            id: "dim",
            group: "Wallpaper",
            label: "Darken Overlay",
            description: "Dim layer that keeps text readable",
            keywords: ["dim", "darken", "overlay", "scrim", "darkness", "shade", "readability"],
            pane: "background",
            anchor: "bg-adjustments",
            value: `${background.bgDim}%`,
        },
        {
            id: "blur",
            group: "Wallpaper",
            label: "Blur Intensity",
            description: "Softens the image behind the UI",
            keywords: ["blur", "soft", "focus", "sharpen", "crisp"],
            pane: "background",
            anchor: "bg-adjustments",
            value: `${background.bgBlur}px`,
        },
        {
            id: "auto-accent",
            group: "Wallpaper",
            label: "Auto Accent Match",
            description: "Sample accent colors from the wallpaper",
            keywords: ["auto accent", "match", "extract", "dynamic", "from wallpaper", "colors"],
            pane: "background",
            anchor: "bg-adjustments",
            value: ON_OFF(appearance.accentColor === "auto"),
        },
        {
            id: "readability",
            group: "Wallpaper",
            label: "Smart Readability",
            description: "Adaptive contrast for bright backgrounds",
            keywords: ["readability", "contrast", "legibility", "scrim", "safeguard", "bright", "text"],
            pane: "background",
            anchor: "bg-adjustments",
            value: ON_OFF(background.smartReadability),
        },
        {
            id: "search-new-tab",
            group: "Search",
            label: "Open in New Tab",
            description: "Launch search queries in a fresh tab",
            keywords: [
                "new tab",
                "open in new tab",
                "open search in new tab",
                "tab",
                "search tab",
                "window",
                "launch",
                "results",
                "external",
            ],
            pane: "search",
            anchor: "search-new-tab",
            value: ON_OFF(search.openInNewTab),
        },
        {
            id: "search-autofocus",
            group: "Search",
            label: "Auto-focus Search Bar",
            description: "Focus search input on opening a new tab",
            keywords: [
                "autofocus",
                "focus",
                "search",
                "input",
                "cursor",
                "typing",
                "keyboard",
                "instant",
                "auto focus",
            ],
            pane: "search",
            anchor: "search-autofocus",
            value: ON_OFF(search.autoFocus),
        },
        {
            id: "provider",
            group: "Search",
            label: "Search Provider",
            description: "Default engine used by the search bar",
            keywords: [
                "provider",
                "engine",
                "default",
                "google",
                "duckduckgo",
                "brave",
                "ecosia",
                "startpage",
                "privacy",
                "tracking",
            ],
            pane: "search",
            anchor: "search-provider",
            value: search.availableEngines.find((e) => e.id === search.searchEngineId)?.name,
        },
        {
            id: "bangs",
            group: "Search",
            label: "Search Bangs",
            description: "Shortcuts like !yt, !w or !gh",
            keywords: ["bangs", "bang", "shortcuts", "sites", "route", "redirect", "!"],
            pane: "search",
            anchor: "search-bangs",
        },
        {
            id: "custom-engines",
            group: "Search",
            label: "Custom Engines",
            description: "Add your own search providers",
            keywords: ["custom", "engines", "add engine", "own", "provider", "list"],
            pane: "search",
            anchor: "search-custom",
            value: search.customEngines.length > 0 ? `${search.customEngines.length} saved` : undefined,
        },
        ...(search.deletedEngineIds.length > 0
            ? [
                {
                    id: "restore-defaults",
                    group: "Search",
                    label: "Restore Default Engines",
                    description: "Bring back engines you removed",
                    keywords: ["restore", "reset", "defaults", "deleted", "undo", "engines"],
                    pane: "search" as const,
                    anchor: "search-provider" as const,
                },
            ]
            : []),
        {
            id: "ql-enable",
            group: "Shortcuts",
            label: "Enable Shortcuts Bar",
            description: "Show quick links below the search bar",
            keywords: ["shortcuts", "bar", "quick links", "dock", "enable", "show", "tiles", "icons"],
            pane: "quicklinks",
            value: ON_OFF(quicklinks.showQuicklinks),
        },
        {
            id: "ql-layout",
            group: "Shortcuts",
            label: "Shortcuts Style",
            description: "Fluid pills, glass shelf, or quiet grid",
            keywords: ["layout", "style", "pills", "dock", "grid", "glass shelf", "fluid pills", "quiet grid", "shortcuts style"],
            pane: "quicklinks",
            anchor: "quicklinks-style",
            value: quicklinks.quicklinksStyle === "dock"
                ? "Glass Shelf"
                : quicklinks.quicklinksStyle === "grid"
                    ? "Quiet Grid"
                    : "Fluid Pills",
        },
        {
            id: "ql-shape",
            group: "Shortcuts",
            label: "Corner Geometry",
            description: "Roundness of shortcut items and containers",
            keywords: ["shape", "corners", "roundness", "pill", "rounded", "sharp", "shortcuts shape"],
            pane: "quicklinks",
            anchor: "quicklinks-shape",
            value: quicklinks.quicklinksShape
                ? quicklinks.quicklinksShape.charAt(0).toUpperCase() + quicklinks.quicklinksShape.slice(1)
                : "Pill",
        },
        {
            id: "ql-keycaps",
            group: "Shortcuts",
            label: "Shortcut Numbers (1\u20139)",
            description: "Display key hints on shortcuts",
            keywords: ["keycaps", "keys", "numbers", "hotkeys", "1-9", "shortcuts keycaps"],
            pane: "quicklinks",
            value: ON_OFF(quicklinks.showKeycaps),
        },
        {
            id: "ql-labels",
            group: "Shortcuts",
            label: "Show Text Labels",
            description: "Names under each shortcut icon",
            keywords: ["labels", "text", "names", "captions", "under", "titles"],
            pane: "quicklinks",
            value: ON_OFF(quicklinks.showLabels),
        },
        {
            id: "ql-add-btn",
            group: "Shortcuts",
            label: 'Show "+" Add Button',
            description: "Quick access to add a new shortcut",
            keywords: ["add button", "plus", "new tile", "add link", "plus button"],
            pane: "quicklinks",
            value: ON_OFF(quicklinks.showAddButton),
        },
        {
            id: "ql-manage",
            group: "Shortcuts",
            label: "Add & Manage Shortcuts",
            description: "Create, reorder or remove your links",
            keywords: ["add", "delete", "reorder", "remove", "edit", "manage", "links", "shortcuts list"],
            pane: "quicklinks",
            value: `${quicklinks.quicklinks.length}/12`,
        },
        {
            id: "greeting",
            group: "General",
            label: "Greeting Card",
            description: "Header greeting headline and daily quote",
            keywords: [
                "greeting",
                "greeting card",
                "card",
                "quote",
                "salutation",
                "headline",
                "welcome",
                "good morning",
                "good evening",
                "good afternoon",
                "disable greeting",
                "hide greeting",
            ],
            pane: "general",
            anchor: "gen-greeting",
            value: ON_OFF(general.showGreeting),
        },
        {
            id: "greeting-mode",
            group: "General",
            label: "Card Content",
            description: "Keep quote only, greeting only, or both",
            keywords: [
                "greeting",
                "quote",
                "daily quote",
                "inspirational quote",
                "quote only",
                "greeting only",
                "salutation",
                "headline",
                "card content",
                "mode",
            ],
            pane: "general",
            anchor: "gen-greeting-mode",
            fallbackAnchor: "gen-greeting",
            value: general.showGreeting
                ? general.greetingMode === "both"
                    ? "Both"
                    : general.greetingMode === "greeting"
                        ? "Greeting"
                        : "Quote"
                : undefined,
        },
        {
            id: "name",
            group: "General",
            label: "Your Display Name",
            description: "Personalizes the greeting headline",
            keywords: ["name", "username", "greeting", "display", "personalize", "hello"],
            pane: "general",
            anchor: "gen-name",
            fallbackAnchor: "gen-greeting",
            value: general.username.trim() ? general.username : undefined,
        },
        {
            id: "greeting-gradient-start",
            group: "General",
            label: "Gradient Direction",
            description: "Where the greeting gradient starts flowing from",
            keywords: ["gradient", "greeting gradient", "direction", "left", "right", "top", "bottom", "accent fade"],
            pane: "general",
            anchor: "gen-gradient-start",
            fallbackAnchor: "gen-greeting",
            value: general.showGreeting && general.greetingMode !== "quote"
                ? general.greetingGradientStart.charAt(0).toUpperCase() + general.greetingGradientStart.slice(1)
                : undefined,
        },
        {
            id: "greeting-gradient-stop",
            group: "General",
            label: "Accent Spread",
            description: "How far accent color reaches into the headline",
            keywords: ["accent", "spread", "gradient stop", "color reach", "fade length", "headline gradient"],
            pane: "general",
            anchor: "gen-gradient-stop",
            fallbackAnchor: "gen-greeting",
            value: general.showGreeting && general.greetingMode !== "quote"
                ? `${100 - general.greetingGradientStop}%`
                : undefined,
        },
        {
            id: "weather-toggle",
            group: "General",
            label: "Weather Widget",
            description: "Forecast in the top corner",
            keywords: ["weather", "widget", "show", "corner", "forecast", "temperature"],
            pane: "general",
            anchor: "gen-weather",
            value: ON_OFF(general.showWeather),
        },
        {
            id: "location",
            group: "General",
            label: "Weather Location",
            description: "GPS auto-detect or a specific city",
            keywords: ["location", "gps", "city", "auto", "manual", "place", "geolocation", "search city"],
            pane: "general",
            anchor: "weather-location",
            fallbackAnchor: "gen-weather",
            value: weatherCity,
        },
        {
            id: "temp-unit",
            group: "General",
            label: "Temperature Unit",
            description: "Show forecast in Celsius or Fahrenheit",
            keywords: ["celsius", "fahrenheit", "temp", "unit", "degrees", "\u00b0c", "\u00b0f"],
            pane: "general",
            anchor: "weather-temp",
            fallbackAnchor: "gen-weather",
            value: general.tempUnit === "celsius" ? "\u00b0C" : "\u00b0F",
        },
        {
            id: "forecast",
            group: "General",
            label: "Hourly Forecast on Hover",
            description: "Preview upcoming hours over the weather pill",
            keywords: ["forecast", "hourly", "hover", "popover", "preview", "hours"],
            pane: "general",
            anchor: "weather-forecast",
            fallbackAnchor: "gen-weather",
            value: ON_OFF(general.showForecast),
        },
        {
            id: "weather-aqi",
            group: "General",
            label: "Air Quality (AQI)",
            description: "Show the AQI next to humidity and wind",
            keywords: ["aqi", "air quality", "pollution", "air", "quality", "smog"],
            pane: "general",
            anchor: "weather-aqi",
            fallbackAnchor: "gen-weather",
            value: ON_OFF(general.showAqi),
        },
        {
            id: "mail-toggle",
            group: "General",
            label: "Email Shortcut",
            description: "Quick inbox link in the top corner",
            keywords: ["mail", "email", "inbox", "gmail", "outlook", "proton", "yahoo", "fastmail", "webmail"],
            pane: "general",
            anchor: "gen-mail",
            value: ON_OFF(general.showMailButton),
        },
        {
            id: "mail-provider",
            group: "General",
            label: "Email Provider",
            description: "Gmail, Outlook, Yahoo, Proton, iCloud, Fastmail, or Custom",
            keywords: ["mail provider", "email provider", "gmail", "outlook", "yahoo", "proton", "icloud", "fastmail", "custom email"],
            pane: "general",
            anchor: "mail-provider",
            fallbackAnchor: "gen-mail",
            value: general.mailService === "custom"
                ? "Custom"
                : general.mailService.charAt(0).toUpperCase() + general.mailService.slice(1),
        },
        {
            id: "mail-look",
            group: "General",
            label: "Email Button Appearance",
            description: "Whisper Pill, Icon Only, or Glass Badge",
            keywords: ["mail style", "email style", "mail look", "appearance", "pill", "icon", "glass badge"],
            pane: "general",
            anchor: "mail-style",
            fallbackAnchor: "gen-mail",
            value: general.mailStyle === "pill"
                ? "Whisper Pill"
                : general.mailStyle === "icon"
                    ? "Icon Only"
                    : "Glass Badge",
        },
        {
            id: "settings-sync",
            group: "General",
            label: "Browser Settings Sync",
            description: "Mirror preferences across devices via browser sync",
            keywords: ["sync", "browser sync", "firefox sync", "settings sync", "cloud", "devices", "account", "mirror"],
            pane: "general",
            anchor: "gen-sync",
            value: ON_OFF(general.syncEnabled),
        },
        {
            id: "welcome-setup",
            group: "Data & About",
            label: "Welcome Setup Guide",
            description: "Retake the first-time Atrium setup walkthrough",
            keywords: [
                "onboarding",
                "inboarding",
                "welcome",
                "setup",
                "guide",
                "tour",
                "intro",
                "retake",
                "replay",
                "first time",
                "getting started",
                "walkthrough",
            ],
            pane: "support",
            anchor: "welcome-setup",
        },
        {
            id: "backup-export",
            group: "Data & About",
            label: "Backup & Restore",
            description: "Export or restore preferences as JSON",
            keywords: ["backup", "export", "import", "restore", "transfer", "save settings", "load settings", "json"],
            pane: "support",
            anchor: "backup-reset",
        },
        {
            id: "reset-settings",
            group: "Data & About",
            label: "Reset All Settings",
            description: "Revert preferences and shortcuts to defaults",
            keywords: ["reset", "restore defaults", "factory reset", "clear settings", "defaults"],
            pane: "support",
            anchor: "backup-reset",
        },
        {
            id: "discord",
            group: "Data & About",
            label: "Discord Community",
            description: "Join the official Discord server",
            keywords: ["discord", "community", "support", "invite", "chat", "join server"],
            pane: "support",
        },
        {
            id: "contributors",
            group: "Data & About",
            label: "Contributors",
            description: "People behind Atrium",
            keywords: ["contributors", "credits", "authors", "maintainers", "acknowledgements", "thanks", "team"],
            pane: "support",
            anchor: "contributors",
        },
    ];
}

const QUICK_JUMP_IDS = [
    "accent",
    "source",
    "provider",
    "bangs",
    "weather-toggle",
    "backup-export",
];

const SUGGESTION_IDS = [
    "accent",
    "glow",
    "upload",
    "provider",
    "bangs",
    "weather-toggle",
    "location",
    "backup-export",
];

export default function SettingsSearch(props: SettingsSearchProps) {
    const {
        query,
        onQueryChange,
        onSelect,
        onClose,
        isOpen = true,
        inputRef: externalInputRef,
        appearance,
        background,
        search,
        quicklinks,
        general,
    } = props;
    const trimmed = query.trim();
    const showingSearch = trimmed.length > 0;

    const entries = useMemo(() => {
        if (!isOpen)
            return [];
        return buildEntries({ appearance, background, search, quicklinks, general });
    }, [isOpen, appearance, background, search, quicklinks, general]);

    const results = useMemo(() => {
        if (trimmed.length < 2)
            return [];
        return searchSettings(entries, trimmed);
    }, [entries, trimmed]);

    const [activeIndex, setActiveIndex] = useState(0);
    const internalInputRef = useRef<HTMLInputElement>(null);
    const inputRef = externalInputRef ?? internalInputRef;
    const listRef = useRef<HTMLDivElement>(null);

    // This pane is code-split, so it can mount after the popup opened; take
    // focus when it does (the opener's focus call already ran by then).
    useEffect(() => {
        if (isOpen)
            inputRef.current?.focus({ preventScroll: true });
    }, [isOpen, inputRef]);

    useEffect(() => setActiveIndex(0), [trimmed, isOpen]);
    useEffect(() => {
        if (activeIndex >= results.length)
            setActiveIndex(Math.max(0, results.length - 1));
    }, [results.length, activeIndex]);
    useEffect(() => {
        const container = listRef.current;
        if (!container || results.length === 0)
            return;
        const row = container.children[activeIndex] as HTMLElement | undefined;
        row?.scrollIntoView?.({ block: "nearest" });
    }, [activeIndex, results.length]);

    const handleKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
        if (results.length === 0)
            return;
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIndex((prev) => (prev + 1) % results.length);
        }
        else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
        }
        else if (e.key === "Enter") {
            e.preventDefault();
            onSelect(results[activeIndex]);
        }
    };

    return (
      <div className="flex flex-col">
        <div className="relative flex items-center gap-2 px-3.5 sm:px-4 h-12 sm:h-11 border-b border-[var(--divider)]">
          <SearchIcon className="w-4 h-4 text-[var(--accent)] shrink-0 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={showingSearch}
            aria-controls="settings-search-results"
            aria-label="Search settings"
            aria-activedescendant={showingSearch && results[activeIndex] ? `setting-result-${results[activeIndex].id}` : undefined}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search settings…"
            className="flex-1 min-w-0 h-full bg-transparent text-base sm:text-[13px] text-[var(--foreground)] placeholder-[var(--foreground)]/35 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                  onQueryChange("");
                  inputRef.current?.focus();
              }}
              aria-label="Clear settings search"
              className="w-8 h-8 sm:w-6 sm:h-6 flex items-center justify-center rounded-full text-[var(--foreground)]/45 hover:text-[var(--foreground)] hover:bg-[var(--sheet-hover)] cursor-pointer transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              <XIcon className="w-3.5 h-3.5" />
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings search"
              className="px-2 h-7 sm:h-6 flex items-center justify-center rounded-md border border-[var(--divider)] text-[10px] font-mono uppercase tracking-wider text-[var(--foreground)]/45 hover:text-[var(--foreground)] hover:bg-[var(--sheet-hover)] cursor-pointer transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              Esc
            </button>
          )}
        </div>

        <div className="max-h-[min(360px,54dvh)] overflow-y-auto custom-scrollbar">
          {!showingSearch ? (
            <div className="px-3.5 sm:px-4 py-3 flex flex-col gap-2">
              <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--foreground)]/40 select-none">
                Quick Jump
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_JUMP_IDS.map((id) => {
                  const entry = entries.find((e) => e.id === id);
                  if (!entry)
                      return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelect(entry)}
                      className="px-2.5 py-1 rounded-full text-xs border border-[var(--divider)] text-[var(--foreground)]/70 hover:text-[var(--accent)] hover:border-[var(--accent)]/50 hover:bg-[var(--sheet-hover)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                    >
                      {entry.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div
              id="settings-search-results"
              role="listbox"
              aria-label="Settings results"
              ref={listRef}
              className="flex flex-col divide-y divide-[var(--divider)] px-3.5 sm:px-4"
            >
              {results.length > 0 ? (
                results.map((entry, index) => {
                  const Icon = ICONS[entry.id] ?? Settings2;
                  const isActive = index === activeIndex;
                  return (
                    <button
                      key={entry.id}
                      id={`setting-result-${entry.id}`}
                      role="option"
                      aria-selected={isActive}
                      type="button"
                      onClick={() => onSelect(entry)}
                      onMouseEnter={() => setActiveIndex(index)}
                      className={`flex items-center gap-3 py-2.5 px-2 -mx-2 rounded-lg text-left transition-colors duration-150 cursor-pointer ${
                        isActive ? "bg-[var(--accent)]/12" : "hover:bg-[var(--sheet-hover)]"
                      }`}
                    >
                      <Icon className="w-4 h-4 text-[var(--accent)] shrink-0" strokeWidth={1.75} />
                      <div className="flex flex-col min-w-0 flex-1 gap-0.5">
                        <span className="text-[13px] font-medium text-[var(--foreground)] truncate">
                          {entry.label}
                        </span>
                        <span className="text-xs text-[var(--foreground)]/45 truncate">
                          <span className="uppercase tracking-wider text-[10px] text-[var(--foreground)]/40">
                            {entry.group}
                          </span>
                          <span className="mx-1.5 text-[var(--foreground)]/25">&middot;</span>
                          <span>{entry.description}</span>
                        </span>
                      </div>
                      {entry.value && (
                        <span
                          className={`text-[11px] font-mono shrink-0 ${
                            entry.value === "On" || entry.value === "Auto"
                              ? "text-[var(--accent)]"
                              : "text-[var(--foreground)]/45"
                          }`}
                        >
                          {entry.value}
                        </span>
                      )}
                    </button>
                  );
                })
              ) : trimmed.length < 2 ? (
                <p className="text-xs text-[var(--foreground)]/40 py-4">
                  Keep typing to search across every setting&hellip;
                </p>
              ) : (
                <div className="flex flex-col gap-3 py-4">
                  <p className="text-xs text-[var(--foreground)]/55">
                    No settings match &ldquo;<span className="text-[var(--foreground)]/85">{trimmed}</span>&rdquo;
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGGESTION_IDS.map((id) => {
                      const entry = entries.find((e) => e.id === id);
                      if (!entry)
                          return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onSelect(entry)}
                          className="px-3 py-1.5 rounded-full text-xs border border-[var(--divider)] text-[var(--foreground)]/70 hover:text-[var(--accent)] hover:border-[var(--accent)]/50 transition-colors cursor-pointer"
                        >
                          {entry.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
}
