"use client";
import { useCallback, useEffect, useId, useState } from "react";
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
import CheckIcon from "@/components/icons/check.svg?react";
import {
    ALIM_DESIGNER_CREDIT,
    ASCII_BACKGROUNDS,
    CURATED_BACKGROUNDS,
} from "@/utils/backgrounds";
import { sanitizeHttpUrl } from "@/utils/url";
import {
    SettingsRow,
    SettingsSection,
    SettingsSegmented,
    SettingsSlider,
    SettingsSwitch,
} from "./primitives";
import type { BgType } from "@/utils/useBackgroundManager";
import type { BgCycleMode, BgCycleOrder } from "@/utils/settingsSchema";
import type { AppearanceManager, BackgroundManager } from "./types";

interface BackgroundPaneProps {
    background: BackgroundManager;
    appearance: AppearanceManager;
}

const SOURCES: readonly { id: BgType; label: string; icon: typeof Sparkles }[] = [
    { id: "default", label: "Default", icon: Sparkles },
    { id: "bing", label: "Bing", icon: Compass },
    { id: "curated", label: "Gallery", icon: ImageIcon },
    { id: "upload", label: "Upload", icon: Upload },
    { id: "url", label: "Link", icon: LinkIcon },
];

type AsciiThemeFilter = "all" | "day" | "night";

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
    const [asciiFilter, setAsciiFilter] = useState<AsciiThemeFilter>("all");

    // While a wallpaper slider is held, the full-screen layers drop their CSS
    // transitions so each step tracks the thumb instead of restarting a 500ms
    // filter/opacity animation (which is what made blur feel like it "loaded").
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
    const hasInvalidUrl = trimmedUrl.length > 0 && !sanitizeHttpUrl(trimmedUrl, false);

    const activeAsciiIndex = background.bgType === "curated"
        ? ASCII_BACKGROUNDS.findIndex((bg) => bg.url === background.bgCuratedUrl)
        : -1;
    const activeAscii = activeAsciiIndex >= 0 ? ASCII_BACKGROUNDS[activeAsciiIndex] : null;
    const visibleAsciiWallpapers = asciiFilter === "all"
        ? ASCII_BACKGROUNDS
        : ASCII_BACKGROUNDS.filter((bg) => bg.theme === asciiFilter);

    const artistSiteHref = `${ALIM_DESIGNER_CREDIT.websiteUrl}?utm_source=atrium&utm_medium=referral`;
    const artistXHref = `${ALIM_DESIGNER_CREDIT.xUrl}?utm_source=atrium&utm_medium=referral`;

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
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-lg transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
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
            <p className="text-xs leading-relaxed text-[var(--foreground)]/55 py-3 border-y border-[var(--divider)]">
              Cosmic obsidian canvas synchronized with your active accent glow—zero image decode overhead and lowest battery draw.
            </p>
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
                  <span>{background.bingLoading ? "Checking…" : "Refresh"}</span>
                </button>
              </div>

              {background.bingLoading && !background.bingData ? (
                <div className="flex flex-col items-center justify-center py-8 gap-2">
                  <Loader2 className="w-5 h-5 text-[var(--accent)] animate-spin"/>
                  <span className="text-xs text-[var(--foreground)]/50">Fetching daily wallpaper…</span>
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
                  <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-[var(--divider)] bg-[var(--background)]/40">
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
            <div className="flex flex-col gap-4 py-3 border-y border-[var(--divider)]">
              <SettingsSegmented
                ariaLabel="Gallery source"
                fullWidth
                value={background.picsumSubTab}
                onChange={background.setPicsumSubTab}
                options={[
                    { id: "presets", label: "Presets" },
                    { id: "ascii", label: "ASCII Art" },
                    { id: "gallery", label: "Web Gallery" },
                ]}
              />

              {background.picsumSubTab === "presets" && (
                <div className="grid grid-cols-4 gap-2">
                  {CURATED_BACKGROUNDS.map((bg) => {
                    const isSelected = background.bgType === "curated" && background.bgCuratedUrl === bg.url;
                    return (
                      <button
                        key={bg.id}
                        type="button"
                        aria-label={`Select ${bg.name} by ${bg.photographer}`}
                        aria-pressed={isSelected}
                        onClick={() => background.selectCurated(bg.url, bg.photographer, bg.profileUrl)}
                        className={`aspect-square rounded-lg overflow-hidden border transition-[border-color,transform] duration-150 relative cursor-pointer active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                          isSelected ? "border-[var(--accent)]" : "border-[var(--divider)] hover:border-[var(--foreground)]/30"
                        }`}
                        title={`${bg.name} — Photo by ${bg.photographer}`}
                      >
                        <img
                          src={bg.thumbnail}
                          alt={bg.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover select-none"
                        />
                        {isSelected && (
                          <div className="absolute inset-0 bg-[#030307]/50 flex items-center justify-center">
                            <CheckIcon className="w-4 h-4 text-[var(--accent)]"/>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {background.picsumSubTab === "ascii" && (
                <div className="flex flex-col gap-3">
                  {/* Artist Attribution Card */}
                  <div className="flex flex-col gap-2 p-3 rounded-xl bg-[var(--foreground)]/[0.03] border border-[var(--divider)]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col min-w-0">
                        <span className="text-[13px] font-medium text-[var(--foreground)] leading-snug">
                          {ALIM_DESIGNER_CREDIT.name}
                        </span>
                        <span className="text-[11px] text-[var(--foreground)]/50 leading-snug">
                          {ALIM_DESIGNER_CREDIT.role} &middot; {ALIM_DESIGNER_CREDIT.handle}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-[var(--accent)] shrink-0 pt-0.5">
                        {ASCII_BACKGROUNDS.length} works
                      </span>
                    </div>
                    <div className="flex items-center gap-3 pt-0.5 text-xs">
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
                        <span>X ({ALIM_DESIGNER_CREDIT.handle})</span>
                        <ExternalLink className="w-3 h-3"/>
                      </a>
                    </div>
                  </div>

                  {/* Quick Cycle Bar */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-medium text-[var(--foreground)]/90 truncate">
                        {activeAscii ? activeAscii.name : "ASCII Art Series"}
                      </span>
                      {activeAscii && (
                        <span className="text-[11px] font-mono tabular-nums text-[var(--foreground)]/45 shrink-0">
                          {String(activeAsciiIndex + 1).padStart(2, "0")}/{ASCII_BACKGROUNDS.length}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label="Previous ASCII wallpaper"
                        title="Previous ASCII wallpaper"
                        onClick={() => background.cycleWallpaper(-1, "ascii")}
                        className="h-8 sm:h-7 w-8 sm:w-7 rounded-lg border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-[var(--foreground)]/80 hover:text-[var(--foreground)] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                      >
                        <ChevronLeft className="w-3.5 h-3.5"/>
                      </button>
                      <button
                        type="button"
                        aria-label="Next ASCII wallpaper"
                        title="Next ASCII wallpaper"
                        onClick={() => background.cycleWallpaper(1, "ascii")}
                        className="h-8 sm:h-7 w-8 sm:w-7 rounded-lg border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-[var(--foreground)]/80 hover:text-[var(--foreground)] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                      >
                        <ChevronRight className="w-3.5 h-3.5"/>
                      </button>
                      <button
                        type="button"
                        aria-label="Shuffle ASCII wallpaper"
                        title="Pick a random ASCII wallpaper"
                        onClick={() => background.cycleWallpaper("random", "ascii")}
                        className="h-8 sm:h-7 px-2 rounded-lg border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-[var(--accent)] text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                      >
                        <Shuffle className="w-3 h-3"/>
                        <span>Random</span>
                      </button>
                    </div>
                  </div>

                  {/* Day / Night Filter */}
                  <SettingsSegmented
                    ariaLabel="Filter ASCII wallpapers"
                    fullWidth
                    value={asciiFilter}
                    onChange={setAsciiFilter}
                    options={[
                        { id: "all", label: "All (40)" },
                        { id: "day", label: "Atmospheric (20)" },
                        { id: "night", label: "Night (20)" },
                    ]}
                  />

                  {/* ASCII Wallpaper Grid */}
                  <div className="grid grid-cols-3 gap-2">
                    {visibleAsciiWallpapers.map((bg) => {
                      const isSelected = background.bgType === "curated" && background.bgCuratedUrl === bg.url;
                      return (
                        <button
                          key={bg.id}
                          type="button"
                          aria-label={`Select ${bg.name} by ${bg.photographer}`}
                          aria-pressed={isSelected}
                          onClick={() => background.selectCurated(bg.url, bg.photographer, bg.profileUrl)}
                          title={`${bg.name} — Art by ${bg.photographer}`}
                          className={`group/ascii relative aspect-video rounded-lg overflow-hidden border transition-[border-color,transform] duration-150 cursor-pointer active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                            isSelected ? "border-[var(--accent)]" : "border-[var(--divider)] hover:border-[var(--foreground)]/35"
                          }`}
                        >
                          <img
                            src={bg.thumbnail}
                            alt={bg.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover select-none"
                          />
                          <div
                            className={`absolute inset-x-0 bottom-0 px-1.5 py-1 bg-gradient-to-t from-[#030307]/90 via-[#030307]/55 to-transparent text-left transition-opacity duration-150 ${
                              isSelected ? "opacity-100" : "opacity-0 group-hover/ascii:opacity-100 group-focus-visible/ascii:opacity-100"
                            }`}
                          >
                            <span className="block text-[10px] font-medium text-[var(--foreground)] leading-tight truncate">
                              {bg.name}
                            </span>
                          </div>
                          {isSelected && (
                            <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[var(--accent)] text-[var(--background)] flex items-center justify-center shadow-xs">
                              <Check className="w-2.5 h-2.5" strokeWidth={2.75}/>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {background.picsumSubTab === "gallery" && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-[var(--foreground)]/50">
                      Page {background.picsumPage}
                    </span>
                    <button
                      type="button"
                      onClick={background.randomPicsum}
                      disabled={background.picsumLoading}
                      className="h-9 sm:h-7 px-2.5 rounded-lg border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-[var(--accent)] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5"/> Surprise Me
                    </button>
                  </div>

                  {background.picsumLoading ? (
                    <div className="flex items-center justify-center py-10">
                      <Loader2 className="w-6 h-6 animate-spin text-[var(--accent)]"/>
                    </div>
                  ) : background.picsumError ? (
                    <span className="text-xs text-rose-400">{background.picsumError}</span>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <div className="grid grid-cols-4 gap-2">
                        {background.picsumPhotos.map((photo) => {
                          const safeId = encodeURIComponent(String(photo.id));
                          const photoUrl = `https://picsum.photos/id/${safeId}/1920/1080`;
                          const thumbUrl = `https://picsum.photos/id/${safeId}/240/240`;
                          const isSelected = background.bgType === "curated" && background.bgCuratedUrl === photoUrl;
                          return (
                            <button
                              key={photo.id}
                              type="button"
                              aria-label={`Select photo by ${photo.author}`}
                              aria-pressed={isSelected}
                              onClick={() => background.selectCurated(photoUrl, photo.author, photo.url)}
                              className={`aspect-square rounded-lg overflow-hidden border transition-[border-color,transform] duration-150 relative cursor-pointer active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                                isSelected ? "border-[var(--accent)]" : "border-[var(--divider)] hover:border-[var(--foreground)]/30"
                              }`}
                              title={`Photo by ${photo.author}`}
                            >
                              <img
                                src={thumbUrl}
                                alt={`Photo by ${photo.author}`}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover select-none"
                              />
                              {isSelected && (
                                <div className="absolute inset-0 bg-[#030307]/50 flex items-center justify-center">
                                  <CheckIcon className="w-4 h-4 text-[var(--accent)]"/>
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between border-t border-[var(--divider)] pt-3">
                        <button
                          type="button"
                          disabled={background.picsumPage <= 1}
                          onClick={() => background.setPicsumPage((p) => Math.max(1, p - 1))}
                          className="h-9 sm:h-7 px-2.5 rounded-lg border border-[var(--divider)] text-xs font-medium text-[var(--foreground)]/80 hover:bg-[var(--sheet-hover)] disabled:opacity-35 cursor-pointer flex items-center gap-1"
                        >
                          <ChevronLeft className="w-3.5 h-3.5"/> Prev
                        </button>
                        <span className="text-xs font-mono text-[var(--foreground)]/50">
                          {background.picsumPage}
                        </span>
                        <button
                          type="button"
                          onClick={() => background.setPicsumPage((p) => p + 1)}
                          className="h-9 sm:h-7 px-2.5 rounded-lg border border-[var(--divider)] text-xs font-medium text-[var(--foreground)]/80 hover:bg-[var(--sheet-hover)] cursor-pointer flex items-center gap-1"
                        >
                          Next <ChevronRight className="w-3.5 h-3.5"/>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Wallpaper Cycling Section */}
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
                <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-[var(--divider)] group">
                  <img
                    src={background.uploadPreview}
                    alt="Uploaded wallpaper preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-[#030307]/55 opacity-100 [@media(hover:hover)]:opacity-0 [@media(pointer:coarse)]:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100 flex items-center justify-center transition-opacity duration-200">
                    <button
                      type="button"
                      onClick={background.removeUpload}
                      className="h-10 sm:h-8 px-3.5 rounded-full bg-rose-500/90 hover:bg-rose-500 text-[var(--foreground)] transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-medium"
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
                    PNG, JPG, WEBP, AVIF, or GIF · stored locally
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
            <div className="flex flex-col gap-2 py-3 border-y border-[var(--divider)]">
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
