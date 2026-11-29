"use client";
import {
    Palette,
    Image as ImageIcon,
    Globe,
    LayoutGrid,
    Archive,
} from "lucide-react";
import SlidersHorizontal from "@/components/icons/sliders-horizontal.svg?react";
import ChevronDown from "@/components/icons/chevron-down.svg?react";
import Link from "@/components/core/Link";
import { ACCENT_PRESETS } from "@/utils/accent";
import { findCuratedWallpaperByUrl, isAsciiWallpaperUrl } from "@/utils/backgrounds";
import { siteConfig } from "@/config/site";
import {
    AccentSwatches,
    SettingsNavRow,
    SettingsRow,
    SettingsSection,
    SettingsSwitch,
} from "./primitives";
import type { SettingsPane } from "@/utils/useSettingsDrawer";
import type {
    AppearanceManager,
    BackgroundManager,
    SearchManager,
    QuicklinksManager,
    GeneralManager,
} from "./types";

interface MainOverviewProps {
    appearance: AppearanceManager;
    background: BackgroundManager;
    search: SearchManager;
    quicklinksManager: QuicklinksManager;
    general: GeneralManager;
    onNavigate: (pane: SettingsPane) => void;
    onPrefetchPane?: (pane: SettingsPane) => void;
    isAccentExpanded: boolean;
    setIsAccentExpanded: (next: boolean) => void;
    showCustomPicker: boolean;
    setShowCustomPicker: (next: boolean) => void;
}

const BG_SUMMARY: Record<string, string> = {
    default: "Obsidian gradient",
    bing: "Bing Daily",
    curated: "Presets, ASCII art & web gallery",
    upload: "Uploaded image",
    url: "Image URL",
};

export default function MainOverview({
    appearance,
    background,
    search,
    quicklinksManager,
    general,
    onNavigate,
    onPrefetchPane,
    isAccentExpanded,
    setIsAccentExpanded,
    showCustomPicker,
    setShowCustomPicker,
}: MainOverviewProps) {
    const activeAccentName =
        appearance.accentColor === "auto"
            ? "Auto"
            : appearance.accentColor === "custom"
                ? appearance.customColor.toUpperCase()
                : (ACCENT_PRESETS.find((p) => p.id === appearance.accentColor)?.name ?? appearance.accentColor);

    const activeEngineName =
        search.availableEngines.find((e) => e.id === search.searchEngineId)?.name ?? search.searchEngineId;

    const shortcutsSummary = quicklinksManager.showQuicklinks
        ? `${quicklinksManager.quicklinks.length} active · ${
            quicklinksManager.quicklinksStyle === "dock"
                ? "Glass Shelf"
                : quicklinksManager.quicklinksStyle === "grid"
                    ? "Quiet Grid"
                    : "Fluid Pills"
        }`
        : "Hidden";

    const appearanceSummary = `${search.searchBarStyle === "solid" ? "Solid" : "Glassy"} · ${search.searchBarShape} search`;

    const activeWallpaperMeta = background.bgType === "curated"
        ? findCuratedWallpaperByUrl(background.bgCuratedUrl)
        : undefined;
    const backgroundSummary = background.bgType === "curated" && activeWallpaperMeta
        ? `${isAsciiWallpaperUrl(activeWallpaperMeta.url) ? "ASCII Art" : "Gallery"} · ${activeWallpaperMeta.name}`
        : (BG_SUMMARY[background.bgType] ?? background.bgType);

    const generalSummary = general.showGreeting
        ? general.greetingMode === "greeting"
            ? "Greeting, weather & mail"
            : general.greetingMode === "quote"
                ? "Daily quote, weather & mail"
                : "Greeting, quote, weather & mail"
        : "Weather, mail & sync";

    const previewGlobalAccent = (hex: string) => {
        document.documentElement.style.setProperty("--custom-accent", hex);
        document.documentElement.setAttribute("data-accent", "custom");
    };

    return (
      <div className="flex flex-col gap-6">
        {/* Categories — flush hairline rows */}
        <SettingsSection label="Categories">
          <div onPointerEnter={() => onPrefetchPane?.("appearance")}>
            <SettingsNavRow
              icon={<Palette className="w-4 h-4" strokeWidth={1.75} />}
              title="Appearance"
              summary={appearanceSummary}
              onClick={() => onNavigate("appearance")}
            />
          </div>
          <div onPointerEnter={() => onPrefetchPane?.("background")}>
            <SettingsNavRow
              icon={<ImageIcon className="w-4 h-4" strokeWidth={1.75} />}
              title="Wallpaper & Background"
              summary={backgroundSummary}
              onClick={() => onNavigate("background")}
            />
          </div>
          <div onPointerEnter={() => onPrefetchPane?.("search")}>
            <SettingsNavRow
              icon={<Globe className="w-4 h-4" strokeWidth={1.75} />}
              title="Search"
              summary={`${activeEngineName}${search.customEngines.length > 0 ? ` · ${search.customEngines.length} custom` : ""}`}
              onClick={() => onNavigate("search")}
            />
          </div>
          <div onPointerEnter={() => onPrefetchPane?.("quicklinks")}>
            <SettingsNavRow
              icon={<LayoutGrid className="w-4 h-4" strokeWidth={1.75} />}
              title="Shortcuts"
              summary={shortcutsSummary}
              onClick={() => onNavigate("quicklinks")}
            />
          </div>
          <div onPointerEnter={() => onPrefetchPane?.("general")}>
            <SettingsNavRow
              icon={<SlidersHorizontal className="w-4 h-4" />}
              title="General & Widgets"
              summary={generalSummary}
              onClick={() => onNavigate("general")}
            />
          </div>
          <div onPointerEnter={() => onPrefetchPane?.("support")}>
            <SettingsNavRow
              icon={<Archive className="w-4 h-4" strokeWidth={1.75} />}
              title="Data & About"
              summary={`v${siteConfig.version} · Setup guide, backup & reset`}
              onClick={() => onNavigate("support")}
            />
          </div>
        </SettingsSection>

        {/* Quick Controls — Accent disclosure, Ambient Glow & Low Motion */}
        <SettingsSection label="Quick Controls">
          <div data-block="accent" className="flex flex-col">
            <button
              type="button"
              aria-expanded={isAccentExpanded}
              onClick={() => setIsAccentExpanded(!isAccentExpanded)}
              className="group/accent w-[calc(100%+1rem)] -mx-2 px-2 flex items-center justify-between gap-4 py-3.5 min-h-[52px] text-left rounded-lg hover:bg-[var(--sheet-hover)] active:opacity-80 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[13px] font-medium text-[var(--foreground)]/95 leading-snug">
                  Accent
                </span>
                <span className="text-xs text-[var(--foreground)]/50 leading-snug">
                  Highlight hue &amp; glow
                </span>
              </div>
              <div className="shrink-0 flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full ring-1 ring-[var(--foreground)]/20 transition-transform duration-200 group-hover/accent:scale-110"
                  style={{ backgroundColor: "var(--accent)" }}
                />
                <span className="text-[11px] font-mono text-[var(--accent)]">
                  {activeAccentName}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`w-3.5 h-3.5 text-[var(--foreground)]/40 group-hover/accent:text-[var(--foreground)]/75 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isAccentExpanded ? "rotate-180" : ""
                  }`}
                />
              </div>
            </button>

            <div
              inert={!isAccentExpanded}
              aria-hidden={!isAccentExpanded}
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isAccentExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <div
                  className={`pt-0.5 pb-3.5 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isAccentExpanded ? "translate-y-0" : "-translate-y-1.5"
                  }`}
                >
                  <AccentSwatches
                    selectedId={appearance.accentColor}
                    onSelect={(id) => appearance.setAccent(id)}
                    customColor={appearance.customColor}
                    onCustomPreview={previewGlobalAccent}
                    onCustomColorChange={appearance.saveCustomColor}
                    showPicker={showCustomPicker}
                    setShowPicker={setShowCustomPicker}
                    autoColor={appearance.autoColor}
                  />
                </div>
              </div>
            </div>
          </div>

          <SettingsRow
            block="glow"
            title="Ambient Glow"
            description="Soft breathing halo behind search"
            control={
              <SettingsSwitch
                checked={appearance.glowEnabled}
                onChange={appearance.setGlow}
                ariaLabel="Ambient Glow"
              />
            }
          />
          <SettingsRow
            block="lowmotion"
            title="Low Motion Mode"
            description="Disables animations, blur & ambient loops"
            control={
              <SettingsSwitch
                checked={appearance.performanceMode}
                onChange={appearance.setPerf}
                ariaLabel="Low Motion Mode"
              />
            }
          />
        </SettingsSection>

        {/* Flush minimal footer */}
        <footer className="flex flex-col items-center gap-1.5 pt-2 pb-1 select-none">
          <span className="text-[11px] font-mono tracking-wider text-[var(--foreground)]/40 uppercase">
            &copy; {new Date().getFullYear()} {siteConfig.name} v{siteConfig.version}
          </span>
          <div className="flex items-center gap-3 text-[11px] text-[var(--foreground)]/40">
            <Link href="/tos" className="hover:text-[var(--accent)] transition-colors cursor-pointer py-1">
              Terms
            </Link>
            <span aria-hidden="true">&middot;</span>
            <Link href="/privacy" className="hover:text-[var(--accent)] transition-colors cursor-pointer py-1">
              Privacy
            </Link>
            <span aria-hidden="true">&middot;</span>
            <Link href="/trademarks" className="hover:text-[var(--accent)] transition-colors cursor-pointer py-1">
              Trademarks
            </Link>
          </div>
        </footer>
      </div>
    );
}
