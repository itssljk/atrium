"use client";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
    Sparkles,
    Compass,
    Image as ImageIcon,
    Upload,
    Link as LinkIcon,
    RotateCw,
    Loader2,
    Check,
    Shuffle,
} from "lucide-react";
import ExternalLink from "@/components/icons/external-link.svg?react";
import ChevronLeft from "@/components/icons/chevron-left.svg?react";
import ChevronRight from "@/components/icons/chevron-right.svg?react";
import TrashIcon from "@/components/icons/trash.svg?react";
import {
    ALIM_DESIGNER_CREDIT,
    ALL_CURATED_BACKGROUNDS,
    ASCII_BACKGROUNDS,
    HALFTONE_BACKGROUNDS,
    findCuratedWallpaperByUrl,
} from "@/utils/backgrounds";
import { sanitizeHttpUrl } from "@/utils/url";
import {
    SettingsRow,
    SettingsSection,
    SettingsSegmented,
    SettingsSlider,
    SettingsSwitch,
} from "./primitives";
import type { BgType, CuratedCollection } from "@/utils/useBackgroundManager";
import type { BgCycleMode, BgCycleOrder } from "@/utils/settingsSchema";
import type { AppearanceManager, BackgroundManager } from "./types";

interface BackgroundPaneProps {
    background: BackgroundManager;
    appearance: AppearanceManager;
}

const SOURCES: readonly { id: BgType; label: string; icon: typeof Sparkles }[] = [
    { id: "default", label: "Obsidian", icon: Sparkles },
    { id: "curated", label: "Artwork", icon: ImageIcon },
    { id: "bing", label: "Bing", icon: Compass },
    { id: "upload", label: "Upload", icon: Upload },
    { id: "url", label: "Link", icon: LinkIcon },
];

type ArtworkToneFilter = "all" | "day" | "night";

const CYCLE_MODE_OPTIONS: readonly { id: BgCycleMode; label: string }[] = [
    { id: "off", label: "Off" },
    { id: "new-tab", label: "Every Tab" },
    { id: "hourly", label: "Hourly" },
    { id: "daily", label: "Daily" },
];

const CYCLE_ORDER_OPTIONS: readonly { id: BgCycleOrder; label: string }[] = [
    { id: "sequential", label: "In Order" },
    { id: "shuffle", label: "Shuffle" },
];

export default function BackgroundPane({ background, appearance }: BackgroundPaneProps) {
    const fieldId = useId();
    const [toneFilter, setToneFilter] = useState<ArtworkToneFilter>("all");
    const [urlPreviewError, setUrlPreviewError] = useState(false);

    // While a wallpaper slider is held, the full-screen layers drop their CSS
    // transitions so each step tracks the thumb instead of restarting a 500ms
    // filter/opacity animation.
    const setBackgroundAdjusting = useCallback((adjusting: boolean) => {
        const root = document.documentElement;
        if (adjusting)
            root.setAttribute("data-bg-adjusting", "true");
        else
            root.removeAttribute("data-bg-adjusting");
    }, []);

    useEffect(() => () => {
        document.documentElement.removeAttribute("data-bg-adjusting");
    }, []);

    const trimmedUrl = background.bgUrlLink.trim();
    const validUrl = trimmedUrl.length > 0 ? sanitizeHttpUrl(trimmedUrl, false) : null;
    const hasInvalidUrl = trimmedUrl.length > 0 && !validUrl;

    useEffect(() => {
        setUrlPreviewError(false);
    }, [validUrl]);

    const collectionPool = useMemo(() => {
        if (background.curatedCollection === "ascii")
            return ASCII_BACKGROUNDS;
        if (background.curatedCollection === "halftone")
            return HALFTONE_BACKGROUNDS;
        return ALL_CURATED_BACKGROUNDS;
    }, [background.curatedCollection]);

    const toneCounts = useMemo(() => {
        let day = 0;
        let night = 0;
        for (const bg of collectionPool) {
            if (bg.theme === "day")
                day += 1;
            else
                night += 1;
        }
        return { all: collectionPool.length, day, night };
    }, [collectionPool]);

    const visibleArtwork = useMemo(() => {
        if (toneFilter === "all")
            return collectionPool;
        return collectionPool.filter((bg) => bg.theme === toneFilter);
    }, [collectionPool, toneFilter]);

    const activeArtwork = background.bgType === "curated"
        ? findCuratedWallpaperByUrl(background.bgCuratedUrl) ?? null
        : null;
    const activeIndexInPool = activeArtwork
        ? collectionPool.findIndex((bg) => bg.url === activeArtwork.url)
        : -1;

    const artistSiteHref = `${ALIM_DESIGNER_CREDIT.websiteUrl}?utm_source=atrium&utm_medium=referral`;
    const artistXHref = `${ALIM_DESIGNER_CREDIT.xUrl}?utm_source=atrium&utm_medium=referral`;

    const collectionOptions: readonly { id: CuratedCollection; label: string }[] = [
        { id: "all", label: `All (${ALL_CURATED_BACKGROUNDS.length})` },
        { id: "ascii", label: `ASCII (${ASCII_BACKGROUNDS.length})` },
        { id: "halftone", label: `Halftone (${HALFTONE_BACKGROUNDS.length})` },
    ];

    const collectionSubtitle = background.curatedCollection === "ascii"
        ? "ASCII Art Series"
        : background.curatedCollection === "halftone"
            ? "Halftone Art Series"
            : "Curated Collection";

    return (
      <div className="flex flex-col gap-6">
        <SettingsSection label="Source" divided={false}>
          <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[var(--foreground)]/[0.04] border border-[var(--glass-border)]">
            {SOURCES.map(({ id, label, icon: Icon }) => {
              const isSel = background.bgType === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isSel}
                  onClick={() => {
                      if (id === "bing") {
                          void background.selectBing();
                      }
                      else {
                          background.setBgType(id);
                      }
                  }}
                  className={`flex flex-col items-center justify-center gap-1 min-h-[50px] sm:min-h-[46px] px-1 rounded-lg transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                    isSel
                      ? "bg-[var(--accent)] text-[var(--background)]"
                      : "text-[var(--foreground)]/60 hover:text-[var(--foreground)] hover:bg-[var(--sheet-hover)]"
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={1.75}/>
                  <span className="text-[11px] font-medium leading-none truncate max-w-full">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </SettingsSection>

        {/* Source Content */}
        <div className="flex flex-col gap-4">
          {background.bgType === "default" && (
            <div className="flex flex-col gap-3 py-3 border-y border-[var(--divider)]">
              <div
                aria-hidden="true"
                className="relative h-20 w-full rounded-xl overflow-hidden border border-[var(--divider)] bg-[#030307] flex items-center justify-center"
                style={{
                    backgroundImage: "radial-gradient(circle at 50% 25%, var(--accent-glow) 0%, transparent 75%)",
                }}
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-10 h-1 rounded-full bg-[var(--foreground)]/25"/>
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]"/>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-[var(--foreground)]/55">
                Cosmic obsidian canvas synchronized with your active accent glow — zero image decode overhead and lowest battery draw.
              </p>
            </div>
          )}

          {background.bgType === "bing" && (
            <div className="flex flex-col gap-3 py-3 border-y border-[var(--divider)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[13px] font-medium text-[var(--foreground)]">
                    Bing Daily
                  </span>
                  <span className="text-[11px] font-mono text-[var(--accent)]">
                    Auto-rotates
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => background.loadBingWallpaper(true)}
                  disabled={background.bingLoading}
                  title="Refresh today's Bing wallpaper"
                  className="h-9 sm:h-7 px-2.5 rounded-lg border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-[var(--foreground)]/80 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RotateCw className={`w-3.5 h-3.5 ${background.bingLoading ? "animate-spin text-[var(--accent)]" : ""}`}/>
                  <span>{background.bingLoading ? "Checking\u2026" : "Refresh"}</span>
                </button>
              </div>

              {background.bingLoading && !background.bingData ? (
                <div className="flex flex-col items-center justify-center py-8 gap-2">
                  <Loader2 className="w-5 h-5 text-[var(--accent)] animate-spin"/>
                  <span className="text-xs text-[var(--foreground)]/50">Fetching daily wallpaper\u2026</span>
                </div>
              ) : background.bingError && !background.bingData ? (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 flex flex-col gap-2">
                  <span>{background.bingError}</span>
                  <button
                    type="button"
                    onClick={() => background.loadBingWallpaper(true)}
                    className="text-xs font-medium underline text-left hover:text-rose-300 cursor-pointer"
                  >
                    Try again
                  </button>
                </div>
              ) : background.bingData ? (
                <div className="flex flex-col gap-2.5">
                  <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-[var(--divider)] bg-[#030307]">
                    <img
                      src={background.bingData.url}
                      alt={background.bingData.title || "Bing Wallpaper of the Day"}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover select-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    {background.bingData.title && (
                      <span className="text-[13px] font-medium text-[var(--foreground)] leading-snug">
                        {background.bingData.title}
                      </span>
                    )}
                    <span className="text-xs text-[var(--foreground)]/55 leading-snug">
                      {background.bingData.copyright}
                    </span>
                  </div>
                  {background.bingData.copyrightLink && (
                    <a
                      href={background.bingData.copyrightLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline self-start"
                    >
                      Learn about this photo
                      <ExternalLink className="w-3 h-3"/>
                    </a>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {background.bgType === "curated" && (
            <div className="flex flex-col gap-3.5 py-3 border-y border-[var(--divider)]">
              {/* Flush Artist Credit Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <div className="flex flex-col min-w-0">
                  <span className="text-[13px] font-medium text-[var(--foreground)] leading-snug">
                    {ALIM_DESIGNER_CREDIT.name}
                  </span>
                  <span className="text-[11px] text-[var(--foreground)]/50 leading-snug">
                    {ALIM_DESIGNER_CREDIT.role} &middot; {ALIM_DESIGNER_CREDIT.handle}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 text-xs shrink-0">
                  <a
                    href={artistSiteHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--accent)] rounded-sm"
                  >
                    <span>alimdesigner.com</span>
                    <ExternalLink className="w-3 h-3"/>
                  </a>
                  <span aria-hidden="true" className="text-[var(--foreground)]/25">&middot;</span>
                  <a
                    href={artistXHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--foreground)]/70 hover:text-[var(--foreground)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--accent)] rounded-sm"
                  >
                    <span>X</span>
                    <ExternalLink className="w-3 h-3"/>
                  </a>
                </div>
              </div>

              {/* Collection Filter */}
              <SettingsSegmented
                ariaLabel="Artwork collection"
                fullWidth
                value={background.curatedCollection}
                onChange={background.setCuratedCollection}
                options={collectionOptions}
              />

              {/* Active Artwork & Quick Cycle Strip */}
              <div className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl bg-[var(--foreground)]/[0.035]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg overflow-hidden bg-[#04050b] border border-[var(--glass-border)] shrink-0 flex items-center justify-center">
                    {activeArtwork ? (
                      <img
                        src={activeArtwork.thumbnail}
                        alt=""
                        className="w-full h-full object-cover select-none"
                      />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5 text-[var(--accent)]/80" strokeWidth={1.75}/>
                    )}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-medium text-[var(--foreground)]/95 truncate">
                      {activeArtwork ? activeArtwork.name : collectionSubtitle}
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-[var(--foreground)]/45 truncate">
                      {activeArtwork && activeIndexInPool >= 0
                        ? `${String(activeIndexInPool + 1).padStart(2, "0")}/${collectionPool.length} \u00b7 ${activeArtwork.collection === "ascii" ? "ASCII Art" : "Halftone"}`
                        : `${collectionPool.length} works \u00b7 ${ALIM_DESIGNER_CREDIT.handle}`}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label="Previous wallpaper"
                    title="Previous wallpaper"
                    onClick={() => background.cycleWallpaper(-1, background.curatedCollection)}
                    className="h-9 w-9 sm:h-7 sm:w-7 rounded-lg border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-[var(--foreground)]/80 hover:text-[var(--foreground)] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                  >
                    <ChevronLeft className="w-3.5 h-3.5"/>
                  </button>
                  <button
                    type="button"
                    aria-label="Next wallpaper"
                    title="Next wallpaper"
                    onClick={() => background.cycleWallpaper(1, background.curatedCollection)}
                    className="h-9 w-9 sm:h-7 sm:w-7 rounded-lg border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-[var(--foreground)]/80 hover:text-[var(--foreground)] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                  >
                    <ChevronRight className="w-3.5 h-3.5"/>
                  </button>
                  <button
                    type="button"
                    aria-label="Shuffle wallpaper"
                    title="Pick a random artwork"
                    onClick={() => background.cycleWallpaper("random", background.curatedCollection)}
                    className="h-9 sm:h-7 px-2.5 rounded-lg border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-[var(--accent)] text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                  >
                    <Shuffle className="w-3 h-3"/>
                    <span>Random</span>
                  </button>
                </div>
              </div>

              {/* Tone Filter Pills */}
              <div role="group" aria-label="Filter artwork by tone" className="flex items-center gap-1.5 flex-wrap">
                {([
                    { id: "all" as const, label: `All (${toneCounts.all})` },
                    { id: "day" as const, label: `Atmospheric (${toneCounts.day})` },
                    { id: "night" as const, label: `Night (${toneCounts.night})` },
                ]).map((opt) => {
                  const active = toneFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setToneFilter(opt.id)}
                      className={`h-8 sm:h-7 px-2.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer border focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                        active
                          ? "bg-[var(--foreground)]/10 text-[var(--foreground)] border-[var(--accent)]/50"
                          : "bg-transparent text-[var(--foreground)]/55 border-[var(--divider)] hover:text-[var(--foreground)]/85 hover:bg-[var(--sheet-hover)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Bounded 2-Column Artwork Card Grid */}
              <div className="max-h-[340px] overflow-y-auto overscroll-contain custom-scrollbar pr-1">
                <div className="grid grid-cols-2 gap-2.5">
                  {visibleArtwork.map((bg) => {
                    const isSelected = background.bgType === "curated" && background.bgCuratedUrl === bg.url;
                    const seriesLabel = bg.collection === "ascii" ? "ASCII" : "Halftone";
                    return (
                      <button
                        key={bg.id}
                        type="button"
                        aria-label={`Select ${bg.name} by ${bg.photographer}`}
                        aria-pressed={isSelected}
                        onClick={() => background.selectCurated(bg.url, bg.photographer, bg.profileUrl)}
                        title={`${bg.name} \u2014 Art by ${bg.photographer}`}
                        className={`group/art flex flex-col overflow-hidden rounded-xl border text-left transition-[border-color,background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.985] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                          isSelected
                            ? "border-[var(--accent)]/70 bg-[var(--accent)]/[0.06] shadow-[0_0_20px_-6px_var(--accent-glow)]"
                            : "border-[var(--divider)] bg-[var(--foreground)]/[0.015] hover:border-[var(--foreground)]/25 hover:bg-[var(--foreground)]/[0.035]"
                        }`}
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#04050b] border-b border-[var(--divider)]">
                          <img
                            src={bg.thumbnail}
                            alt={bg.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover select-none transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/art:scale-[1.03]"
                          />
                          {background.curatedCollection === "all" && (
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#030307]/75 border border-white/10 font-mono text-[9px] uppercase tracking-wider text-[var(--foreground)]/80 leading-none">
                              {seriesLabel}
                            </span>
                          )}
                          {isSelected && (
                            <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[var(--accent)] text-[var(--background)] flex items-center justify-center shadow-xs">
                              <Check className="w-2.5 h-2.5" strokeWidth={2.75}/>
                            </span>
                          )}
                        </div>
                        <div className="px-2.5 py-2 flex items-center justify-between gap-1.5 min-w-0">
                          <span
                            className={`text-xs font-medium leading-tight truncate ${
                              isSelected ? "text-[var(--foreground)]" : "text-[var(--foreground)]/80 group-hover/art:text-[var(--foreground)]"
                            }`}
                          >
                            {bg.name}
                          </span>
                          <span className="text-[10px] font-mono text-[var(--foreground)]/40 shrink-0">
                            {bg.theme === "day" ? "Day" : "Night"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Wallpaper Auto-Cycling */}
              <div data-anchor="bg-cycle" className="flex flex-col gap-3 pt-3 border-t border-[var(--divider)]">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-[var(--foreground)]/95">
                      Auto-Cycle Wallpaper
                    </span>
                    <span className="text-[11px] font-mono text-[var(--foreground)]/45">
                      {background.bgCycleMode === "off"
                        ? "Manual"
                        : background.bgCycleMode === "new-tab"
                          ? "Every tab"
                          : background.bgCycleMode === "hourly"
                            ? "Hourly"
                            : "Daily"}
                    </span>
                  </div>
                  <SettingsSegmented
                    ariaLabel="Auto-cycle cadence"
                    fullWidth
                    value={background.bgCycleMode}
                    onChange={background.setBgCycleMode}
                    options={CYCLE_MODE_OPTIONS}
                  />
                </div>

                {background.bgCycleMode !== "off" && (
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-[var(--foreground)]/60">
                      Cycle Order
                    </span>
                    <SettingsSegmented
                      ariaLabel="Wallpaper cycle order"
                      value={background.bgCycleOrder}
                      onChange={background.setBgCycleOrder}
                      options={CYCLE_ORDER_OPTIONS}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {background.bgType === "upload" && (
            <div className="flex flex-col gap-3 py-3 border-y border-[var(--divider)]">
              {background.uploadError && (
                <div role="alert" className="p-3 text-xs text-rose-400 bg-rose-500/10 rounded-lg border border-rose-500/20">
                  {background.uploadError}
                </div>
              )}
              {background.hasUpload && background.uploadPreview ? (
                <div className="flex flex-col gap-2.5">
                  <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-[var(--divider)] bg-[#030307]">
                    <img
                      src={background.uploadPreview}
                      alt="Uploaded wallpaper preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="flex-1 h-10 sm:h-8 px-3 rounded-lg border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-xs font-medium text-[var(--foreground)]/85 flex items-center justify-center gap-1.5 transition-colors cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--accent)]">
                      <Upload className="w-3.5 h-3.5 text-[var(--accent)]"/>
                      <span>Replace File</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                        onChange={background.uploadFile}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={background.removeUpload}
                      className="h-10 sm:h-8 px-3 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-rose-400"
                    >
                      <TrashIcon className="w-3.5 h-3.5"/> Clear Upload
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full aspect-video border border-dashed border-[var(--divider)] hover:border-[var(--accent)]/60 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--accent)] rounded-xl hover:bg-[var(--sheet-hover)] transition-colors cursor-pointer text-center p-4">
                  <Upload className="w-5 h-5 text-[var(--accent)] mb-2"/>
                  <span className="text-[13px] font-medium text-[var(--foreground)]/85">
                    Choose Wallpaper File
                  </span>
                  <span className="text-xs text-[var(--foreground)]/45 mt-1">
                    PNG, JPG, WEBP, AVIF, or GIF &middot; stored locally
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                    onChange={background.uploadFile}
                    className="sr-only"
                  />
                </label>
              )}
            </div>
          )}

          {background.bgType === "url" && (
            <div className="flex flex-col gap-2.5 py-3 border-y border-[var(--divider)]">
              <label htmlFor={`${fieldId}-bg-url`} className="text-[13px] font-medium text-[var(--foreground)]/90">
                Image URL
              </label>
              <input
                id={`${fieldId}-bg-url`}
                type="url"
                inputMode="url"
                value={background.bgUrlLink}
                onChange={(e) => background.setUrlLink(e.target.value)}
                placeholder="https://example.com/wallpaper.jpg"
                aria-invalid={hasInvalidUrl}
                className={`w-full h-11 sm:h-9 px-3 rounded-lg bg-[var(--foreground)]/[0.04] border text-base sm:text-[13px] text-[var(--foreground)] placeholder-[var(--foreground)]/30 focus:outline-none transition-colors ${
                  hasInvalidUrl ? "border-rose-500/60 focus:border-rose-500" : "border-[var(--glass-border)] focus:border-[var(--accent)]"
                }`}
              />
              {hasInvalidUrl && (
                <span role="alert" className="text-xs text-rose-400">
                  Please enter a valid http:// or https:// image URL.
                </span>
              )}
              {validUrl && (
                <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-[var(--divider)] bg-[#030307] mt-1 flex items-center justify-center">
                  {urlPreviewError ? (
                    <span className="text-xs text-[var(--foreground)]/45 px-4 text-center">
                      Preview unavailable for this URL
                    </span>
                  ) : (
                    <img
                      src={validUrl}
                      alt="Custom URL wallpaper preview"
                      onError={() => setUrlPreviewError(true)}
                      className="w-full h-full object-cover select-none"
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {background.bgType !== "default" && (
          <SettingsSection label="Adjustments" anchor="bg-adjustments">
            <SettingsSlider
              label="Opacity"
              value={background.bgOpacity}
              displayValue={`${background.bgOpacity}%`}
              min={10}
              max={100}
              onChange={background.setOpacity}
              onAdjustingChange={setBackgroundAdjusting}
            />
            <SettingsSlider
              label="Darken Overlay (Dim)"
              value={background.bgDim}
              displayValue={`${background.bgDim}%`}
              min={0}
              max={90}
              onChange={background.setDim}
              onAdjustingChange={setBackgroundAdjusting}
            />
            <SettingsSlider
              label="Blur Intensity"
              value={background.bgBlur}
              displayValue={`${background.bgBlur}px`}
              min={0}
              max={20}
              onChange={background.setBlur}
              onAdjustingChange={setBackgroundAdjusting}
              throttleMs={48}
            />
            <SettingsRow
              title="Auto Accent"
              description="Match accent hue to the active wallpaper"
              control={
                <SettingsSwitch
                  checked={appearance.accentColor === "auto"}
                  onChange={(next) => appearance.setAccent(next ? "auto" : "sage")}
                  ariaLabel="Auto Accent"
                />
              }
            />
            <SettingsRow
              title="Smart Readability"
              description="Adaptive contrast & scrim for bright imagery"
              control={
                <SettingsSwitch
                  checked={background.smartReadability}
                  onChange={background.setSmartReadability}
                  ariaLabel="Smart Readability"
                />
              }
            />
          </SettingsSection>
        )}
      </div>
    );
}
