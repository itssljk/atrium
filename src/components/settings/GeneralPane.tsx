"use client";
import { useState, useEffect, useRef, useId, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { MapPin, Loader2 } from "lucide-react";
import X from "@/components/icons/x.svg?react";
import Search from "@/components/icons/search.svg?react";
import { searchCities, type GeoCityResult } from "@/utils/weather";
import {
    SettingsRow,
    SettingsSection,
    SettingsSegmented,
    SettingsSlider,
    SettingsSwitch,
} from "./primitives";
import type { GeneralManager } from "./types";

interface GeneralPaneProps {
    general: GeneralManager;
}

const inputCls = "w-full h-11 sm:h-9 px-3 rounded-lg bg-[var(--foreground)]/[0.04] border border-[var(--glass-border)] text-base sm:text-[13px] text-[var(--foreground)] placeholder-[var(--foreground)]/30 focus:outline-none focus:border-[var(--accent)] transition-colors";

export default function GeneralPane({ general }: GeneralPaneProps) {
    const fieldId = useId();
    const cityBoxRef = useRef<HTMLDivElement>(null);
    const [citySearchQuery, setCitySearchQuery] = useState("");
    const [cityResults, setCityResults] = useState<GeoCityResult[]>([]);
    const [cityLoading, setCityLoading] = useState(false);
    const [cityError, setCityError] = useState<string | null>(null);
    const [citySearched, setCitySearched] = useState(false);
    const [activeCityIndex, setActiveCityIndex] = useState(-1);

    const handleCitySearchChange = (val: string) => {
        setCitySearchQuery(val);
        setCityResults([]);
        setCityLoading(false);
        setCityError(null);
        setCitySearched(false);
        setActiveCityIndex(-1);
    };

    useEffect(() => {
        if (citySearchQuery.trim().length < 2)
            return;
        let cancelled = false;
        const controller = new AbortController();
        const timeout = setTimeout(async () => {
            setCityLoading(true);
            setCityError(null);
            try {
                const results = await searchCities(citySearchQuery, controller.signal);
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
        }, 350);
        return () => {
            cancelled = true;
            controller.abort();
            clearTimeout(timeout);
        };
    }, [citySearchQuery]);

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

    const handleSelectCity = (city: GeoCityResult) => {
        general.updateManualLocation({
            name: city.name,
            lat: city.lat,
            lon: city.lon,
        });
        handleCitySearchChange("");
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

    const cityListId = `${fieldId}-city-results`;
    const showCityDropdown = cityResults.length > 0;

    return (
      <div className="flex flex-col gap-6">
        {/* Greeting */}
        <SettingsSection label="Greeting" anchor="gen-greeting" divided={false}>
          <div className="border-y border-[var(--divider)]">
            <SettingsRow
              title="Greeting Card"
              description="Show greeting headline, daily quote, or both"
              control={
                <SettingsSwitch
                  checked={general.showGreeting}
                  onChange={general.setShowGreeting}
                  ariaLabel="Toggle greeting card"
                />
              }
            />

            {general.showGreeting && (
              <div className="pl-3.5 border-l border-[var(--divider)] mb-3 flex flex-col divide-y divide-[var(--divider)] animate-liquid-drop">
                <div
                  data-anchor="gen-greeting-mode"
                  className="flex max-sm:flex-col max-sm:items-start max-sm:gap-2 items-center justify-between py-3"
                >
                  <span className="text-[13px] font-medium text-[var(--foreground)]/85">Card Content</span>
                  <SettingsSegmented
                    ariaLabel="Card Content"
                    value={general.greetingMode}
                    onChange={general.setGreetingMode}
                    options={[
                        { id: "both", label: "Both" },
                        { id: "greeting", label: "Greeting" },
                        { id: "quote", label: "Quote" },
                    ]}
                  />
                </div>

                {general.greetingMode !== "quote" && (
                  <>
                    <div
                      data-anchor="gen-gradient-start"
                      className="flex max-sm:flex-col max-sm:items-start max-sm:gap-2 items-center justify-between py-3"
                    >
                      <span className="text-[13px] font-medium text-[var(--foreground)]/85">
                        Gradient Direction
                      </span>
                      <SettingsSegmented
                        ariaLabel="Gradient Direction"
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

                    <SettingsSlider
                      anchor="gen-gradient-stop"
                      label="Accent Spread"
                      value={85 - general.greetingGradientStop}
                      displayValue={`${100 - general.greetingGradientStop}%`}
                      min={0}
                      max={85}
                      onChange={(val) => general.setGreetingGradientStop(85 - val)}
                      description="How far the accent hue reaches into the headline."
                    />

                    <div data-anchor="gen-name" className="flex flex-col gap-2 py-3">
                      <label htmlFor={`${fieldId}-display-name`} className="text-[13px] font-medium text-[var(--foreground)]/85">
                        Your Display Name
                      </label>
                      <input
                        id={`${fieldId}-display-name`}
                        type="text"
                        value={general.username}
                        onChange={(e) => general.setUsername(e.target.value)}
                        placeholder="e.g. Alex"
                        maxLength={20}
                        className={inputCls}
                      />
                      <span className="text-xs text-[var(--foreground)]/45">
                        Appends your name to the greeting headline.
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </SettingsSection>

        {/* Weather */}
        <SettingsSection label="Weather" anchor="gen-weather" divided={false}>
          <div className="border-y border-[var(--divider)]">
            <SettingsRow
              title="Weather Widget"
              description="Current conditions in the top corner"
              control={
                <SettingsSwitch
                  checked={general.showWeather}
                  onChange={general.setShowWeather}
                  ariaLabel="Weather Widget"
                />
              }
            />

            {general.showWeather && (
              <div className="pl-3.5 border-l border-[var(--divider)] mb-3 flex flex-col divide-y divide-[var(--divider)]">
                <div
                  data-anchor="weather-location"
                  className="flex flex-col gap-2.5 py-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] font-medium text-[var(--foreground)]/85">Location</span>
                    <SettingsSegmented
                      ariaLabel="Location Mode"
                      value={general.weatherMode}
                      onChange={general.setWeatherMode}
                      options={[
                          { id: "auto", label: "GPS Auto" },
                          { id: "manual", label: "City" },
                      ]}
                    />
                  </div>

                  {general.weatherMode === "manual" && (
                    <div ref={cityBoxRef} className="flex flex-col gap-1.5 relative">
                      {general.manualLocation ? (
                        <div className="flex items-center justify-between px-3 h-10 sm:h-9 rounded-lg bg-[var(--foreground)]/[0.04] border border-[var(--glass-border)] text-xs">
                          <span className="truncate font-medium flex items-center gap-2 text-[var(--foreground)]/90">
                            <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0"/>
                            {general.manualLocation.name}
                          </span>
                          <button
                            type="button"
                            aria-label="Clear weather location"
                            onClick={() => general.updateManualLocation(null)}
                            className="w-8 h-8 sm:w-6 sm:h-6 -mr-1 flex items-center justify-center rounded-md text-[var(--foreground)]/45 hover:text-rose-400 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5"/>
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
                            aria-label="Search city"
                            placeholder="Search city (London, Tokyo)…"
                            value={citySearchQuery}
                            onChange={(e) => handleCitySearchChange(e.target.value)}
                            onKeyDown={handleCityKeyDown}
                            className={`${inputCls} pl-9 pr-9`}
                          />
                          <Search className="w-3.5 h-3.5 text-[var(--foreground)]/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"/>
                          {cityLoading && (
                            <Loader2 className="w-3.5 h-3.5 text-[var(--accent)] animate-spin absolute right-3 top-1/2 -translate-y-1/2"/>
                          )}

                          {showCityDropdown && (
                            <div
                              id={cityListId}
                              role="listbox"
                              aria-label="City results"
                              className="absolute top-full left-0 right-0 z-30 mt-1 rounded-xl bg-[var(--sheet-bg-solid)] border border-[var(--sheet-border)] overflow-hidden shadow-xl divide-y divide-[var(--divider)]"
                            >
                              {cityResults.map((city, i) => (
                                <button
                                  key={`${city.lat}-${city.lon}-${i}`}
                                  id={`${cityListId}-${i}`}
                                  role="option"
                                  aria-selected={i === activeCityIndex}
                                  type="button"
                                  onMouseEnter={() => setActiveCityIndex(i)}
                                  onClick={() => handleSelectCity(city)}
                                  className={`w-full px-3 py-2.5 text-left text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                                    i === activeCityIndex
                                      ? "text-[var(--accent)] bg-[var(--accent)]/12"
                                      : "text-[var(--foreground)]/85 hover:bg-[var(--sheet-hover)]"
                                  }`}
                                >
                                  <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0"/>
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
                            <p className="mt-1.5 text-xs text-[var(--foreground)]/50">
                              No matching cities found.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div data-anchor="weather-temp" className="flex items-center justify-between py-3">
                  <span className="text-[13px] font-medium text-[var(--foreground)]/85">
                    Temperature Unit
                  </span>
                  <SettingsSegmented
                    ariaLabel="Temperature Unit"
                    value={general.tempUnit}
                    onChange={general.setTempUnit}
                    options={[
                        { id: "celsius", label: "°C" },
                        { id: "fahrenheit", label: "°F" },
                    ]}
                  />
                </div>

                <SettingsRow
                  anchor="weather-forecast"
                  title="Hourly Forecast on Hover"
                  control={
                    <SettingsSwitch
                      checked={general.showForecast}
                      onChange={general.setShowForecast}
                      ariaLabel="Hourly Forecast on Hover"
                    />
                  }
                />

                <SettingsRow
                  anchor="weather-aqi"
                  title="Air Quality"
                  description="Show the AQI next to humidity and wind"
                  control={
                    <SettingsSwitch
                      checked={general.showAqi}
                      onChange={general.setShowAqi}
                      ariaLabel="Air Quality"
                    />
                  }
                />
              </div>
            )}
          </div>
        </SettingsSection>

        {/* Email Shortcut */}
        <SettingsSection label="Email Shortcut" anchor="gen-mail" divided={false}>
          <div className="border-y border-[var(--divider)]">
            <SettingsRow
              title="Email Shortcut"
              description="Quick inbox trigger in the top corner"
              control={
                <SettingsSwitch
                  checked={general.showMailButton}
                  onChange={general.setShowMailButton}
                  ariaLabel="Toggle email shortcut"
                />
              }
            />

            {general.showMailButton && (
              <div className="pl-3.5 border-l border-[var(--divider)] mb-3 flex flex-col divide-y divide-[var(--divider)]">
                <div data-anchor="mail-provider" className="flex flex-col gap-2.5 py-3">
                  <span className="text-[13px] font-medium text-[var(--foreground)]/85">Provider</span>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-1 p-0.5 rounded-lg bg-[var(--foreground)]/[0.05] border border-[var(--glass-border)]">
                    {([
                        { id: "gmail", label: "Gmail" },
                        { id: "outlook", label: "Outlook" },
                        { id: "yahoo", label: "Yahoo" },
                        { id: "proton", label: "Proton" },
                        { id: "icloud", label: "iCloud" },
                        { id: "fastmail", label: "Fastmail" },
                        { id: "custom", label: "Custom" },
                    ] as const).map((provider) => {
                      const isSel = general.mailService === provider.id;
                      return (
                        <button
                          key={provider.id}
                          type="button"
                          aria-pressed={isSel}
                          onClick={() => general.setMailService(provider.id)}
                          className={`min-h-[34px] sm:min-h-[28px] px-2 text-xs sm:text-[11px] font-medium rounded-md transition-colors cursor-pointer text-center truncate ${
                            isSel
                              ? "bg-[var(--accent)] text-[var(--background)]"
                              : "text-[var(--foreground)]/60 hover:text-[var(--foreground)]"
                          }`}
                        >
                          {provider.label}
                        </button>
                      );
                    })}
                  </div>

                  {general.mailService === "custom" && (
                    <div className="flex flex-col gap-1.5 pt-1">
                      <input
                        type="text"
                        inputMode="url"
                        aria-label="Custom webmail address"
                        value={general.customMailUrl}
                        onChange={(e) => general.setCustomMailUrl(e.target.value)}
                        placeholder="https://mail.company.com or mailto:"
                        className={`${inputCls} font-mono`}
                      />
                      <span className="text-xs text-[var(--foreground)]/45">
                        Enter a webmail URL or mailto: link.
                      </span>
                    </div>
                  )}
                </div>

                <div
                  data-anchor="mail-style"
                  className="flex max-sm:flex-col max-sm:items-start max-sm:gap-2 items-center justify-between py-3"
                >
                  <span className="text-[13px] font-medium text-[var(--foreground)]/85">Appearance</span>
                  <SettingsSegmented
                    ariaLabel="Email Button Appearance"
                    value={general.mailStyle}
                    onChange={general.setMailStyle}
                    options={[
                        { id: "pill", label: "Pill" },
                        { id: "icon", label: "Icon" },
                        { id: "glass", label: "Glass" },
                    ]}
                  />
                </div>

                {general.mailStyle !== "icon" && (
                  <div
                    data-anchor="mail-label"
                    className="flex max-sm:flex-col max-sm:items-start max-sm:gap-2 items-center justify-between py-3"
                  >
                    <span className="text-[13px] font-medium text-[var(--foreground)]/85">Button Label</span>
                    <SettingsSegmented
                      ariaLabel="Button Label"
                      value={general.mailLabelMode}
                      onChange={general.setMailLabelMode}
                      options={[
                          { id: "generic", label: '"Mail"' },
                          { id: "provider", label: "Provider" },
                      ]}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </SettingsSection>

        {/* Browser Sync */}
        <SettingsSection label="Sync" anchor="gen-sync" divided={false}>
          <div className="border-y border-[var(--divider)]">
            <SettingsRow
              title="Browser Settings Sync"
              description="Mirror preferences across synced devices"
              control={
                <SettingsSwitch
                  checked={general.syncEnabled}
                  onChange={general.setSyncEnabled}
                  ariaLabel="Toggle Browser Settings Sync"
                />
              }
            />
            <div className="flex flex-col gap-1.5 pb-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--foreground)]/55">Status</span>
                <span className={`font-mono text-[11px] ${general.isSyncAvailable && general.syncEnabled ? "text-[var(--accent)]" : "text-[var(--foreground)]/45"}`}>
                  {general.isSyncAvailable
                      ? general.syncEnabled
                          ? "Syncing via Browser Account"
                          : "Local only (Sync paused)"
                      : "Available in Browser Extension"}
                </span>
              </div>
              <p className="text-[var(--foreground)]/45 leading-relaxed">
                Uploaded wallpaper images always remain stored locally on this device.
              </p>
            </div>
          </div>
        </SettingsSection>
      </div>
    );
}
