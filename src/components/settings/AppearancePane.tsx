"use client";
import { useState } from "react";
import { ChevronDown as ChevronDownSmall, Search } from "lucide-react";
import ChevronDownIcon from "@/components/icons/chevron-down.svg?react";
import { ACCENT_PRESETS } from "@/utils/accent";
import {
    AccentSwatches,
    SettingsPreviewCard,
    SettingsRow,
    SettingsSection,
    SettingsSwitch,
} from "./primitives";
import type { SearchBarShape, SearchBarStyle, SearchBarColor } from "@/utils/useSearchManager";
import type { AppearanceManager, SearchManager } from "./types";

interface AppearancePaneProps {
    search: SearchManager;
    appearance: AppearanceManager;
}

function formatAccentLabel(appearance: AppearanceManager): string {
    if (appearance.accentColor === "auto")
        return "Auto";
    if (appearance.accentColor === "custom")
        return appearance.customColor.toUpperCase();
    return ACCENT_PRESETS.find((p) => p.id === appearance.accentColor)?.name ?? appearance.accentColor;
}

function formatSearchColorLabel(search: SearchManager): string {
    if (search.searchBarColor === "default")
        return "Default";
    if (search.searchBarColor === "accent")
        return "Accent";
    if (search.searchBarColor === "custom")
        return search.searchBarCustomColor.toUpperCase();
    return ACCENT_PRESETS.find((p) => p.id === search.searchBarColor)?.name ?? search.searchBarColor;
}

function resolveSearchTint(search: SearchManager): string | null {
    if (search.searchBarColor === "default")
        return null;
    if (search.searchBarColor === "accent")
        return "var(--accent)";
    if (search.searchBarColor === "custom")
        return search.searchBarCustomColor;
    return ACCENT_PRESETS.find((p) => p.id === search.searchBarColor)?.color ?? null;
}

function MaterialBackdrop() {
    return (
      <>
        <div
          className="pointer-events-none absolute -left-3 -top-3 w-24 h-16 rounded-full blur-md opacity-55"
          style={{ background: "radial-gradient(circle, var(--accent) 0%, transparent 70%)" }}
        />
        <div
          className="pointer-events-none absolute right-1 -bottom-3 w-20 h-14 rounded-full blur-md opacity-40"
          style={{ background: "radial-gradient(circle, rgba(248, 249, 252, 0.45) 0%, transparent 72%)" }}
        />
        <div
          className="pointer-events-none absolute inset-y-0 left-7 w-11 -skew-x-20 opacity-50"
          style={{
            background: "linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.22), color-mix(in srgb, var(--accent) 55%, transparent), transparent)",
          }}
        />
      </>
    );
}

export default function AppearancePane({ search, appearance }: AppearancePaneProps) {
    const [showAccentPicker, setShowAccentPicker] = useState(false);
    const [showSearchColorPicker, setShowSearchColorPicker] = useState(false);

    const previewGlobalAccent = (hex: string) => {
        document.documentElement.style.setProperty("--custom-accent", hex);
        document.documentElement.setAttribute("data-accent", "custom");
    };

    const previewTint = resolveSearchTint(search);
    const miniBarRadius = search.searchBarShape === "rounded"
        ? "rounded-[8px]"
        : search.searchBarShape === "sharp"
            ? "rounded-[4px]"
            : "rounded-full";
    const miniChipRadius = search.searchBarShape === "rounded"
        ? "rounded-[5px]"
        : search.searchBarShape === "sharp"
            ? "rounded-[2px]"
            : "rounded-full";

    return (
      <div className="flex flex-col gap-6">
        <SettingsSection
          anchor="accent"
          label="Accent Palette"
          divided={false}
          action={
            <span className="text-[11px] font-mono text-[var(--accent)]">
              {formatAccentLabel(appearance)}
            </span>
          }
        >
          <div className="py-3 border-y border-[var(--divider)]">
            <AccentSwatches
              selectedId={appearance.accentColor}
              onSelect={(id) => appearance.setAccent(id)}
              customColor={appearance.customColor}
              onCustomPreview={previewGlobalAccent}
              onCustomColorChange={appearance.saveCustomColor}
              showPicker={showAccentPicker}
              setShowPicker={setShowAccentPicker}
              autoColor={appearance.autoColor}
            />
          </div>
        </SettingsSection>

        <SettingsSection label="Motion & Effects">
          <SettingsRow
            anchor="glow"
            title="Ambient Glow"
            description="Soft breathing halo behind the search bar"
            control={
              <SettingsSwitch
                checked={appearance.glowEnabled}
                onChange={appearance.setGlow}
                ariaLabel="Ambient Glow"
              />
            }
          />
          <SettingsRow
            anchor="lowmotion"
            title="Low Motion Mode"
            description="Disables animations, blur, and ambient loops"
            control={
              <SettingsSwitch
                checked={appearance.performanceMode}
                onChange={appearance.setPerf}
                ariaLabel="Low Motion Mode"
              />
            }
          />
        </SettingsSection>

        <SettingsSection label="Search Bar" divided={false}>
          <div className="divide-y divide-[var(--divider)] border-y border-[var(--divider)]">
            <div data-anchor="search-style" className="flex flex-col gap-3 py-3.5">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-medium text-[var(--foreground)]/95">
                  Surface Material
                </span>
                <span className="text-xs text-[var(--foreground)]/50">
                  Frosted translucent glass or opaque obsidian
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {([
                    { id: "glass" as const, label: "Glassy", sub: "Translucent" },
                    { id: "solid" as const, label: "Solid", sub: "Opaque" },
                ]).map((item) => {
                  const isSel = search.searchBarStyle === item.id;
                  const isGlass = item.id === "glass";
                  return (
                    <SettingsPreviewCard
                      key={item.id}
                      selected={isSel}
                      onClick={() => search.setSearchBarStyle(item.id as SearchBarStyle)}
                      label={item.label}
                      description={item.sub}
                      stageClassName="h-[68px]"
                      footerClassName="px-3 py-2.5"
                      preview={
                        <>
                          <MaterialBackdrop />
                          <div
                            className={`relative z-10 w-[124px] h-[28px] px-1.5 flex items-center justify-between gap-1.5 border transition-colors ${miniBarRadius} ${
                              isGlass ? "backdrop-blur-[6px]" : ""
                            } ${isSel ? "border-[var(--accent)]/55" : "border-white/14"}`}
                            style={
                              isGlass
                                ? {
                                    background: previewTint
                                      ? `linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.02) 100%), color-mix(in srgb, ${previewTint} 22%, rgba(12, 14, 28, 0.44))`
                                      : "linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.02) 100%), rgba(12, 14, 28, 0.44)",
                                    boxShadow: "inset 0 1px 0 0 rgba(255,255,255,0.22), 0 6px 16px rgba(0,0,0,0.35)",
                                  }
                                : {
                                    backgroundColor: previewTint
                                      ? `color-mix(in srgb, ${previewTint} 24%, var(--solid-bg))`
                                      : "var(--solid-bg)",
                                    boxShadow: "inset 0 1px 0 0 rgba(255,255,255,0.05), 0 6px 16px rgba(0,0,0,0.68)",
                                  }
                            }
                          >
                            <span className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`w-4 h-4 shrink-0 flex items-center justify-center bg-white/[0.07] border border-white/10 ${miniChipRadius}`}
                              >
                                <Search className="w-2.5 h-2.5 text-[var(--foreground)]/80" strokeWidth={2.2}/>
                              </span>
                              <span className="w-10 h-[3px] rounded-full bg-[var(--foreground)]/45"/>
                            </span>
                            <span className="w-3.5 h-3.5 rounded-[3px] border border-[var(--foreground)]/18 flex items-center justify-center text-[7px] font-mono leading-none text-[var(--foreground)]/45 shrink-0">
                              /
                            </span>
                          </div>
                        </>
                      }
                    />
                  );
                })}
              </div>
            </div>

            <div data-anchor="search-shape" className="flex flex-col gap-3 py-3.5">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-medium text-[var(--foreground)]/95">
                  Corner Shape
                </span>
                <span className="text-xs text-[var(--foreground)]/50">
                  Capsule pill, subtle rounded, or crisp sharp edges
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([
                    {
                        id: "pill" as const,
                        label: "Pill",
                        barRadius: "rounded-l-full",
                        chipRadius: "rounded-full",
                    },
                    {
                        id: "rounded" as const,
                        label: "Rounded",
                        barRadius: "rounded-l-[11px]",
                        chipRadius: "rounded-[6px]",
                    },
                    {
                        id: "sharp" as const,
                        label: "Sharp",
                        barRadius: "rounded-l-[3px]",
                        chipRadius: "rounded-[2px]",
                    },
                ]).map((item) => {
                  const isSel = search.searchBarShape === item.id;
                  const isSolid = search.searchBarStyle === "solid";
                  return (
                    <SettingsPreviewCard
                      key={item.id}
                      selected={isSel}
                      onClick={() => search.setSearchBarShape(item.id as SearchBarShape)}
                      label={item.label}
                      stageClassName="h-[58px]"
                      footerClassName="px-2.5 py-2"
                      preview={
                        <>
                          <div
                            className="pointer-events-none absolute -left-2 top-1 w-14 h-12 rounded-full blur-md transition-opacity duration-200"
                            style={{
                              opacity: isSel ? 0.55 : 0.18,
                              background: "radial-gradient(circle, var(--accent) 0%, transparent 72%)",
                            }}
                          />
                          <div
                            className={`absolute left-3.5 right-0 top-1/2 -translate-y-1/2 h-[34px] pl-1.5 flex items-center gap-1.5 border-y border-l transition-colors ${item.barRadius} ${
                              isSel ? "border-[var(--accent)]/60" : "border-white/15"
                            }`}
                            style={
                              isSolid
                                ? {
                                    backgroundColor: previewTint
                                      ? `color-mix(in srgb, ${previewTint} 24%, var(--solid-bg))`
                                      : "var(--solid-bg)",
                                    boxShadow: "inset 0 1px 0 0 rgba(255,255,255,0.05), 0 6px 16px rgba(0,0,0,0.65)",
                                  }
                                : {
                                    background: previewTint
                                      ? `linear-gradient(180deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.02) 100%), color-mix(in srgb, ${previewTint} 20%, rgba(16, 18, 34, 0.72))`
                                      : "linear-gradient(180deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.02) 100%), rgba(16, 18, 34, 0.72)",
                                    boxShadow: "inset 0 1px 0 0 rgba(255,255,255,0.18), 0 6px 16px rgba(0,0,0,0.45)",
                                  }
                            }
                          >
                            <span
                              className={`w-[22px] h-[22px] shrink-0 flex items-center justify-center border border-white/10 bg-white/[0.06] ${item.chipRadius}`}
                            >
                              <Search
                                className={`w-2.5 h-2.5 transition-colors ${
                                  isSel ? "text-[var(--accent)]" : "text-[var(--foreground)]/75"
                                }`}
                                strokeWidth={2.2}
                              />
                            </span>
                            <ChevronDownSmall className="w-2 h-2 text-[var(--foreground)]/35 shrink-0 -ml-0.5"/>
                            <span className="flex-1 h-[3px] mr-2 rounded-full bg-[var(--foreground)]/30"/>
                          </div>
                        </>
                      }
                    />
                  );
                })}
              </div>
            </div>

            <div data-anchor="search-color" className="flex flex-col gap-2.5 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[13px] font-medium text-[var(--foreground)]/95">
                    Surface Tint
                  </span>
                  <span className="text-xs text-[var(--foreground)]/50">
                    Subtle hue tint on the search field
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[var(--accent)] shrink-0">
                  {formatSearchColorLabel(search)}
                </span>
              </div>
              <AccentSwatches
                selectedId={search.searchBarColor}
                onSelect={(id) => search.setSearchBarColor(id as SearchBarColor)}
                customColor={search.searchBarCustomColor}
                onCustomColorChange={(hex) => search.setSearchBarCustomColor(hex)}
                showPicker={showSearchColorPicker}
                setShowPicker={setShowSearchColorPicker}
                includeDefaultNeutral
                includeThemeAccent
                themeAccentColor={appearance.accentColor === "auto" ? appearance.autoColor : "var(--accent)"}
              />
            </div>
          </div>
        </SettingsSection>
      </div>
    );
}
