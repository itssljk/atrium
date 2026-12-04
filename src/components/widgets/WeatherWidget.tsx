"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { settings } from "@/utils/settings";
import { getManualLocation, reverseGeocode } from "@/utils/weather";
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, CloudMoon, CloudOff, Sun, Moon, Droplets, Wind, Leaf } from "lucide-react";
import X from "@/components/icons/x.svg?react";

interface WeatherCurrent {
    temperature: number;
    apparentTemperature: number;
    weatherCode: number;
    isDay: number;
    humidity: number;
    windSpeed: number;
}
interface WeatherHourly {
    time: number[];
    temperature_2m: number[];
    weather_code: number[];
    precipitation_probability: number[];
    is_day: number[];
}
interface WeatherDaily {
    time: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    weather_code: number[];
    precipitation_probability_max: number[];
}
interface WeatherData {
    current: WeatherCurrent;
    location: string;
    timeZone?: string;
    utcOffsetSeconds: number;
    hourly: WeatherHourly;
    daily: WeatherDaily;
    airQuality?: number;
}

interface WeatherForecastResponse {
    timezone?: string;
    utc_offset_seconds?: number;
    current?: {
        time: number;
        interval: number;
        temperature_2m: number;
        apparent_temperature?: number;
        weather_code: number;
        is_day?: number;
        relative_humidity_2m?: number;
        wind_speed_10m?: number;
    };
    hourly?: Partial<WeatherHourly>;
    daily?: Partial<WeatherDaily>;
}

const WMO_CODES: Record<number, { description: string }> = {
    0: { description: "Clear" },
    1: { description: "Mostly Clear" },
    2: { description: "Partly Cloudy" },
    3: { description: "Overcast" },
    45: { description: "Fog" },
    48: { description: "Rime Fog" },
    51: { description: "Light Drizzle" },
    53: { description: "Drizzle" },
    55: { description: "Heavy Drizzle" },
    56: { description: "Freezing Drizzle" },
    57: { description: "Heavy Freezing Drizzle" },
    61: { description: "Light Rain" },
    63: { description: "Rain" },
    65: { description: "Heavy Rain" },
    66: { description: "Freezing Rain" },
    67: { description: "Heavy Freezing Rain" },
    71: { description: "Light Snow" },
    73: { description: "Snow" },
    75: { description: "Heavy Snow" },
    77: { description: "Snow Grains" },
    80: { description: "Rain Showers" },
    81: { description: "Heavy Rain Showers" },
    82: { description: "Violent Rain" },
    85: { description: "Snow Showers" },
    86: { description: "Heavy Snow Showers" },
    95: { description: "Thunderstorm" },
    96: { description: "Hail Thunderstorm" },
    99: { description: "Heavy Hail Storm" },
};

function WeatherIcon({ code, isDay = 1, className, strokeWidth = 1.5 }: {
    code: number;
    isDay?: number | boolean;
    className?: string;
    strokeWidth?: number;
}) {
    const props = { className, strokeWidth };
    const isNight = isDay === 0 || isDay === false;
    if (code === 0 || code === 1) {
        return isNight ? <Moon {...props}/> : <Sun {...props}/>;
    }
    if (code === 2) {
        return isNight ? <CloudMoon {...props}/> : <CloudSun {...props}/>;
    }
    if (code === 3)
        return <Cloud {...props}/>;
    if (code >= 45 && code <= 48)
        return <CloudFog {...props}/>;
    if (code >= 51 && code <= 57)
        return <CloudDrizzle {...props}/>;
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82))
        return <CloudRain {...props}/>;
    if (code >= 71 && code <= 77)
        return <CloudSnow {...props}/>;
    if (code >= 85 && code <= 86)
        return <CloudSnow {...props}/>;
    if (code >= 95 && code <= 99)
        return <CloudLightning {...props}/>;
    return <Cloud {...props}/>;
}

function getDescription(code: number): string {
    return WMO_CODES[code]?.description ?? "Unknown";
}

function aqiCategory(aqi: number): string {
    if (aqi <= 50)
        return "Good";
    if (aqi <= 100)
        return "Moderate";
    if (aqi <= 150)
        return "Unhealthy SG";
    if (aqi <= 200)
        return "Unhealthy";
    if (aqi <= 300)
        return "Very Unhealthy";
    return "Hazardous";
}

function supportedTimeZone(timeZone?: string): string | undefined {
    if (timeZone) {
        try {
            new Intl.DateTimeFormat(undefined, { timeZone });
            return timeZone;
        }
        catch {
            return undefined;
        }
    }
}

function getCalendarDay(formatter: Intl.DateTimeFormat, timeMs: number): number {
    const parts = formatter.formatToParts(timeMs);
    const year = Number(parts.find(({ type }) => type === "year")?.value);
    const month = Number(parts.find(({ type }) => type === "month")?.value);
    const day = Number(parts.find(({ type }) => type === "day")?.value);
    return Date.UTC(year, month - 1, day);
}

interface CachedWeatherData {
    version: number;
    weather: WeatherData;
    timestamp: number;
}

const WEATHER_CACHE_KEY = "weather-cached-data";
const WEATHER_CACHE_VERSION = 2;
const WEATHER_CACHE_TTL = 20 * 60 * 1000;
const AQI_TIMEOUT_MS = 5000;

function getCachedWeather(): CachedWeatherData | null {
    if (typeof window === "undefined")
        return null;
    const raw = settings.get(WEATHER_CACHE_KEY);
    if (!raw)
        return null;
    try {
        const cached: CachedWeatherData = JSON.parse(raw);
        if (cached?.version !== WEATHER_CACHE_VERSION || !cached.weather?.current || !Number.isFinite(cached.timestamp))
            return null;
        return cached;
    }
    catch {
        return null;
    }
}

function isWeatherCacheStale(): boolean {
    const cached = getCachedWeather();
    return !cached || Date.now() - cached.timestamp > WEATHER_CACHE_TTL;
}

function setCachedWeather(weather: WeatherData, timestamp: number): string {
    const entry = JSON.stringify({
        version: WEATHER_CACHE_VERSION,
        weather,
        timestamp,
    });
    settings.set(WEATHER_CACHE_KEY, entry);
    return entry;
}

async function fetchAirQuality(latitude: number, longitude: number, controller: AbortController): Promise<number | undefined> {
    const timeout = setTimeout(() => controller.abort(), AQI_TIMEOUT_MS);
    try {
        const response = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi&timezone=auto`, { signal: controller.signal });
        if (response.ok) {
            const data = await response.json();
            const aqi = data?.current?.us_aqi;
            if (Number.isFinite(aqi))
                return Math.round(aqi);
        }
    }
    catch {
        return undefined;
    }
    finally {
        clearTimeout(timeout);
    }
}

export default function WeatherWidget() {
    const [loaded, setLoaded] = useState(false);
    const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [enabled, setEnabled] = useState(() => {
        if (typeof window === "undefined")
            return true;
        return settings.get("settings-weather") !== "false";
    });
    const [forecastEnabled, setForecastEnabled] = useState(() => {
        if (typeof window === "undefined")
            return true;
        return settings.get("settings-weather-forecast") !== "false";
    });
    const [aqiEnabled, setAqiEnabled] = useState(() => {
        if (typeof window === "undefined")
            return false;
        return settings.get("settings-weather-aqi") === "true";
    });
    const [tempUnit, setTempUnit] = useState<"celsius" | "fahrenheit">(() => {
        if (typeof window === "undefined")
            return "celsius";
        return (settings.get("temp-unit") || "celsius") as "celsius" | "fahrenheit";
    });
    const [weather, setWeather] = useState<WeatherData | null>(() => getCachedWeather()?.weather ?? null);
    const [showForecast, setShowForecast] = useState(false);
    const [forecastTime, setForecastTime] = useState(Date.now);

    const weatherRef = useRef<WeatherData | null>(weather);
    const isMountedRef = useRef<boolean>(true);
    const refreshGeneration = useRef(0);
    const fetchControllerRef = useRef<AbortController | null>(null);
    const aqiControllerRef = useRef<AbortController | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const openedByClickRef = useRef(false);
    const pillRef = useRef<HTMLButtonElement | null>(null);
    const popoverRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        weatherRef.current = weather;
    }, [weather]);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
            fetchControllerRef.current?.abort();
        };
    }, []);

    const loadWeather = useCallback(async () => {
        const generation = refreshGeneration.current;
        const canRefresh = () => isMountedRef.current &&
            generation === refreshGeneration.current &&
            settings.get("settings-weather") !== "false";
        if (!canRefresh())
            return;

        if (!weatherRef.current)
            setStatus("loading");

        fetchControllerRef.current?.abort();
        aqiControllerRef.current?.abort();
        const controller = new AbortController();
        const aqiController = new AbortController();
        fetchControllerRef.current = controller;
        aqiControllerRef.current = aqiController;

        try {
            const mode = settings.get("weather-mode") || "auto";
            const manualLoc = getManualLocation();
            let latitude: number | null = null;
            let longitude: number | null = null;
            let locName: string = "";
            if (mode === "manual") {
                if (!manualLoc) {
                    setStatus("idle");
                    return;
                }
                latitude = manualLoc.lat;
                longitude = manualLoc.lon;
                locName = manualLoc.name;
            }
            else if (navigator.geolocation) {
                try {
                    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                        navigator.geolocation.getCurrentPosition(resolve, reject, {
                            enableHighAccuracy: false,
                            timeout: 8000,
                            maximumAge: 600000,
                        });
                    });
                    if (!canRefresh() || controller.signal.aborted)
                        return;
                    latitude = position.coords.latitude;
                    longitude = position.coords.longitude;
                    settings.set("weather-location-granted", "true");
                }
                catch (geoErr) {
                    if (manualLoc) {
                        latitude = manualLoc.lat;
                        longitude = manualLoc.lon;
                        locName = manualLoc.name;
                    }
                    else {
                        throw geoErr;
                    }
                }
            }
            else if (manualLoc) {
                latitude = manualLoc.lat;
                longitude = manualLoc.lon;
                locName = manualLoc.name;
            }
            if (!canRefresh() || controller.signal.aborted || latitude === null || longitude === null) {
                if (latitude === null || longitude === null)
                    setStatus("idle");
                return;
            }
            const params = new URLSearchParams({
                latitude: latitude.toString(),
                longitude: longitude.toString(),
                current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m",
                hourly: "temperature_2m,weather_code,precipitation_probability,is_day",
                daily: "temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max",
                forecast_days: "7",
                timezone: "auto",
                timeformat: "unixtime",
            });
            const aqiRequest = settings.get("settings-weather-aqi") === "true" && !aqiController.signal.aborted
                ? fetchAirQuality(latitude, longitude, aqiController)
                : null;
            const [weatherRes, resolvedName] = await Promise.all([
                fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, { signal: controller.signal })
                    .then((r): Promise<WeatherForecastResponse> => {
                        if ("ok" in r && !r.ok)
                            throw new Error(`Weather request failed (${r.status})`);
                        return r.json();
                    }),
                locName ? Promise.resolve(locName) : reverseGeocode(latitude, longitude, controller.signal),
            ]);
            if (!weatherRes?.current) {
                throw new Error("Weather response is missing current conditions");
            }
            if (canRefresh() && !controller.signal.aborted) {
                const nextWeather: WeatherData = {
                    current: {
                        temperature: Math.round(weatherRes.current.temperature_2m),
                        apparentTemperature: Math.round(weatherRes.current.apparent_temperature ?? weatherRes.current.temperature_2m),
                        weatherCode: weatherRes.current.weather_code,
                        isDay: weatherRes.current.is_day ?? 1,
                        humidity: Math.round(weatherRes.current.relative_humidity_2m ?? 0),
                        windSpeed: Math.round(weatherRes.current.wind_speed_10m ?? 0),
                    },
                    location: resolvedName || locName,
                    timeZone: supportedTimeZone(weatherRes.timezone),
                    utcOffsetSeconds: weatherRes.utc_offset_seconds ?? 0,
                    hourly: {
                        time: weatherRes.hourly?.time ?? [],
                        temperature_2m: weatherRes.hourly?.temperature_2m ?? [],
                        weather_code: weatherRes.hourly?.weather_code ?? [],
                        precipitation_probability: weatherRes.hourly?.precipitation_probability ?? [],
                        is_day: weatherRes.hourly?.is_day ?? [],
                    },
                    daily: {
                        time: weatherRes.daily?.time ?? [],
                        temperature_2m_max: weatherRes.daily?.temperature_2m_max ?? [],
                        temperature_2m_min: weatherRes.daily?.temperature_2m_min ?? [],
                        weather_code: weatherRes.daily?.weather_code ?? [],
                        precipitation_probability_max: weatherRes.daily?.precipitation_probability_max ?? [],
                    },
                };
                const timestamp = Date.now();
                setWeather(nextWeather);
                const cacheEntry = setCachedWeather(nextWeather, timestamp);
                setStatus("idle");
                setErrorMsg(null);
                void aqiRequest?.then((airQuality) => {
                    if (airQuality === undefined || aqiController.signal.aborted || !canRefresh() || settings.get("settings-weather-aqi") !== "true")
                        return;
                    const updatedWeather = { ...nextWeather, airQuality };
                    setWeather(updatedWeather);
                    if (settings.get(WEATHER_CACHE_KEY) === cacheEntry)
                        setCachedWeather(updatedWeather, timestamp);
                });
            }
        }
        catch (error) {
            aqiController.abort();
            if (controller.signal.aborted || ((error instanceof DOMException || error instanceof Error) && error.name === "AbortError"))
                return;
            const denied = !!(error && typeof error === "object" && "code" in error && (error as { code: unknown }).code === 1);
            if (denied) {
                settings.set("weather-location-granted", "false");
            }
            if (canRefresh()) {
                setStatus("error");
                setErrorMsg(denied ? "Location access denied" : "Weather unavailable");
            }
        }
    }, []);

    useEffect(() => {
        let active = true;
        let permissionStatus: PermissionStatus | null = null;
        const savedEnabled = settings.get("settings-weather") !== "false";
        const canAutoRefresh = () => {
            if (settings.get("settings-weather") === "false")
                return false;
            const mode = settings.get("weather-mode") || "auto";
            const manualLoc = getManualLocation();
            if (mode === "manual")
                return Boolean(manualLoc);
            if (permissionStatus)
                return permissionStatus.state === "granted" || Boolean(manualLoc);
            return settings.get("weather-location-granted") === "true" || Boolean(manualLoc);
        };
        const handlePermissionChange = () => {
            if (permissionStatus && active && settings.get("settings-weather") !== "false") {
                if (permissionStatus.state === "granted") {
                    void loadWeather();
                }
                else if (permissionStatus.state === "denied") {
                    const manualLoc = getManualLocation();
                    if (manualLoc) {
                        void loadWeather();
                    }
                    else {
                        aqiControllerRef.current?.abort();
                        setWeather(null);
                    }
                }
            }
        };
        const needsInitialRefresh = () => !weatherRef.current || isWeatherCacheStale() ||
            (settings.get("settings-weather-aqi") === "true" && weatherRef.current.airQuality === undefined);
        const initWeather = async () => {
            if (!savedEnabled) {
                if (active)
                    setLoaded(true);
                return;
            }
            const mode = settings.get("weather-mode") || "auto";
            const manualLoc = getManualLocation();
            if (mode === "manual") {
                if (manualLoc && active && needsInitialRefresh()) {
                    void loadWeather();
                }
                if (active)
                    setLoaded(true);
                return;
            }
            let shouldLoad = false;
            try {
                if (navigator.permissions && navigator.permissions.query) {
                    const status = await navigator.permissions.query({ name: "geolocation" as PermissionName });
                    if (!active)
                        return;
                    permissionStatus = status;
                    if (status.state === "granted") {
                        shouldLoad = true;
                    }
                    status.addEventListener("change", handlePermissionChange);
                }
                else {
                    shouldLoad = settings.get("weather-location-granted") === "true";
                }
            }
            catch {
                shouldLoad = settings.get("weather-location-granted") === "true";
            }
            if (shouldLoad && active) {
                if (needsInitialRefresh()) {
                    void loadWeather();
                }
            }
            else if (manualLoc && active) {
                if (!weatherRef.current || isWeatherCacheStale()) {
                    void loadWeather();
                }
            }
            if (active)
                setLoaded(true);
        };
        void initWeather();
        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible" && active && canAutoRefresh()) {
                if (!weatherRef.current || isWeatherCacheStale()) {
                    void loadWeather();
                }
            }
        };
        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("focus", handleVisibilityChange);
        const intervalTimer = setInterval(() => {
            if (!active || document.visibilityState !== "visible" || !canAutoRefresh())
                return;
            if (!weatherRef.current || isWeatherCacheStale()) {
                void loadWeather();
            }
        }, 10 * 60 * 1000);
        const handleUpdate = (locationChanged: boolean) => {
            const newEnabled = settings.get("settings-weather") !== "false";
            setEnabled(newEnabled);
            if (locationChanged) {
                settings.remove(WEATHER_CACHE_KEY);
                setWeather(null);
            }
            if (newEnabled) {
                void loadWeather();
            }
            else {
                refreshGeneration.current++;
                fetchControllerRef.current?.abort();
                aqiControllerRef.current?.abort();
            }
        };
        const handleTempUnitUpdate = () => {
            setTempUnit((settings.get("temp-unit") || "celsius") as "celsius" | "fahrenheit");
        };
        const handleForecastSettingUpdate = () => {
            setForecastEnabled(settings.get("settings-weather-forecast") !== "false");
            if (settings.get("settings-weather-forecast") === "false") {
                openedByClickRef.current = false;
                setShowForecast(false);
            }
        };
        const handleAqiSettingUpdate = () => {
            const newValue = settings.get("settings-weather-aqi") === "true";
            setAqiEnabled(newValue);
            if (newValue) {
                void loadWeather();
            }
            else {
                aqiControllerRef.current?.abort();
            }
        };
        const unsubscribe = settings.subscribe((key) => {
            if (key === "settings-weather")
                handleUpdate(false);
            if (key === "weather-mode" || key === "weather-manual-location")
                handleUpdate(true);
            if (key === "temp-unit")
                handleTempUnitUpdate();
            if (key === "settings-weather-forecast")
                handleForecastSettingUpdate();
            if (key === "settings-weather-aqi")
                handleAqiSettingUpdate();
        });
        return () => {
            active = false;
            refreshGeneration.current++;
            fetchControllerRef.current?.abort();
            aqiControllerRef.current?.abort();
            unsubscribe();
            clearInterval(intervalTimer);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            window.removeEventListener("focus", handleVisibilityChange);
            if (permissionStatus) {
                permissionStatus.removeEventListener("change", handlePermissionChange);
            }
        };
    }, [loadWeather]);

    useEffect(() => {
        if (!showForecast)
            return;
        const handleKeyDown = (e: globalThis.KeyboardEvent) => {
            if (e.key === "Escape") {
                openedByClickRef.current = false;
                setShowForecast(false);
            }
        };
        const handleClickOutside = (e: globalThis.MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                openedByClickRef.current = false;
                setShowForecast(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        document.addEventListener("mousedown", handleClickOutside);
        const clockTimer = setInterval(() => setForecastTime(Date.now()), 30 * 1000);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("mousedown", handleClickOutside);
            clearInterval(clockTimer);
        };
    }, [showForecast]);

    useEffect(() => {
        if (showForecast && openedByClickRef.current) {
            popoverRef.current?.focus();
        }
    }, [showForecast]);

    if (!loaded || !enabled)
        return null;

    if (!weather) {
        const ghostClasses = "animate-fade-in-up flex items-center gap-1.5 text-[var(--foreground)]/40 hover:text-[var(--foreground)]/70 text-[13px] font-light tracking-wide weather-text pointer-events-auto transition-colors duration-200 cursor-pointer outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] rounded-lg px-2 py-1 -mx-2 -my-1";
        if (status === "loading") {
            return (<div className="fixed top-0 left-0 z-40 p-6 sm:p-12 pt-[max(1.5rem,var(--safe-area-top))] pl-[max(1.5rem,var(--safe-area-left))] select-none pointer-events-none">
        <span role="status" aria-live="polite" className={ghostClasses + " cursor-default"}>
          <CloudSun className="w-3.5 h-3.5 shrink-0 animate-pulse" strokeWidth={1.5}/>
          <span className="animate-pulse">Loading weather…</span>
        </span>
      </div>);
        }
        if (status === "error" && errorMsg) {
            return (<div className="fixed top-0 left-0 z-40 p-6 sm:p-12 pt-[max(1.5rem,var(--safe-area-top))] pl-[max(1.5rem,var(--safe-area-left))] select-none pointer-events-none">
        <button type="button" onClick={() => void loadWeather()} className={ghostClasses} aria-label={`Weather unavailable: ${errorMsg}. Click to retry`}>
          <CloudOff className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5}/>
          <span>{errorMsg}</span>
          <span className="text-[var(--accent)]">&middot; Retry</span>
        </button>
      </div>);
        }
        return (<div className="fixed top-0 left-0 z-40 p-6 sm:p-12 pt-[max(1.5rem,var(--safe-area-top))] pl-[max(1.5rem,var(--safe-area-left))] select-none pointer-events-none">
        <button type="button" onClick={() => void loadWeather()} className={ghostClasses} aria-label="Show weather (or set a city in settings)">
          <CloudSun className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5}/>
          <span>Show Weather</span>
        </button>
      </div>);
    }

    const displayTemp = (celsius: number) => tempUnit === "fahrenheit" ? Math.round((celsius * 9) / 5 + 32) : Math.round(celsius);
    const displayWind = (kmh: number) => tempUnit === "fahrenheit"
        ? `${Math.round(kmh * 0.621371)} mph`
        : `${Math.round(kmh)} km/h`;

    const locale = typeof navigator !== "undefined" ? navigator.language : undefined;
    const timeZone = weather.timeZone ?? "UTC";
    const utcOffsetMs = weather.utcOffsetSeconds * 1000;
    const displayTime = (timeMs: number) => weather.timeZone ? timeMs : timeMs + utcOffsetMs;
    const hourFormatter = new Intl.DateTimeFormat(locale, { timeZone, hour: "numeric" });
    const tooltipFormatter = new Intl.DateTimeFormat(locale, {
        timeZone,
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: weather.timeZone ? "short" : undefined,
    });
    const calendarFormatter = new Intl.DateTimeFormat("en", { timeZone, year: "numeric", month: "numeric", day: "numeric" });
    const weekdayFormatter = new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: "short" });
    const today = getCalendarDay(calendarFormatter, displayTime(forecastTime));
    const currentHour = hourFormatter.format(displayTime(forecastTime));

    const upcomingHours = weather.hourly.time
        .map((time, i) => ({
            time: time * 1000,
            temp: weather.hourly.temperature_2m[i],
            code: weather.hourly.weather_code[i],
            precip: weather.hourly.precipitation_probability[i],
            isDay: weather.hourly.is_day[i],
        }))
        .filter(({ time }) => time >= forecastTime - 30 * 60 * 1000)
        .slice(0, 12);
    const forecastHours = upcomingHours.slice(0, 6);
    const precipHours = upcomingHours.filter(({ precip }) => Number.isFinite(precip));
    const precipPeak = precipHours.reduce((max, h) => Math.max(max, h.precip), 0);

    const forecastDays = weather.daily.time.slice(0, 7).map((day, index) => ({
        day: day * 1000 + utcOffsetMs,
        min: weather.daily.temperature_2m_min[index],
        max: weather.daily.temperature_2m_max[index],
        code: weather.daily.weather_code[index],
        precip: weather.daily.precipitation_probability_max?.[index],
    })).filter((d) => d.day >= today && d.min !== undefined && d.max !== undefined);
    const domainMin = forecastDays.length ? Math.min(...forecastDays.map((d) => d.min)) : 0;
    const domainMax = forecastDays.length ? Math.max(...forecastDays.map((d) => d.max)) : 0;
    const domainSpan = Math.max(domainMax - domainMin, 1);

    const openForecast = (byClick = false) => {
        if (!forecastEnabled || !weather)
            return;
        if (byClick)
            openedByClickRef.current = true;
        setForecastTime(Date.now());
        if (isWeatherCacheStale())
            void loadWeather();
        setShowForecast(true);
    };

    const closeForecast = () => {
        openedByClickRef.current = false;
        setShowForecast(false);
        if (popoverRef.current && popoverRef.current.contains(document.activeElement)) {
            pillRef.current?.focus();
        }
    };

    const toggleForecast = () => {
        if (showForecast && openedByClickRef.current) {
            closeForecast();
        }
        else {
            openForecast(true);
        }
    };

    return (<div ref={containerRef} className="fixed top-0 left-0 z-40 p-6 sm:p-12 pt-[max(1.5rem,var(--safe-area-top))] pl-[max(1.5rem,var(--safe-area-left))] select-none pointer-events-none" onMouseEnter={() => openForecast(false)} onMouseLeave={() => {
            if (!openedByClickRef.current)
                setShowForecast(false);
        }}>

      <button ref={pillRef} type="button" onClick={toggleForecast} aria-expanded={showForecast} aria-haspopup="dialog" aria-label={`Weather: ${displayTemp(weather.current.temperature)} degrees, ${getDescription(weather.current.weatherCode)} in ${weather.location || "current location"}`} className="animate-fade-in-up group/weather flex items-center gap-1.5 text-[var(--foreground)]/50 hover:text-[var(--foreground)]/80 focus-visible:text-[var(--foreground)]/90 text-[13px] font-light tracking-wide weather-text pointer-events-auto cursor-pointer transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95 hover:bg-[var(--foreground)]/5 outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] rounded-lg px-2.5 py-1.5 sm:py-1 -mx-2 -my-1">
        <WeatherIcon code={weather.current.weatherCode} isDay={weather.current.isDay} className="w-3.5 h-3.5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)] group-hover/weather:scale-120 group-hover/weather:-rotate-6 text-[var(--accent)]" strokeWidth={1.5}/>
        <span className="tabular-nums">
          {displayTemp(weather.current.temperature)}°{tempUnit === "fahrenheit" ? "F" : "C"}
        </span>
        <span className="hidden sm:inline">
          {getDescription(weather.current.weatherCode)}
        </span>
        {weather.location && (<span className="hidden md:inline text-[var(--foreground)]/30 weather-location">
            &middot; {weather.location}
          </span>)}
      </button>

      {forecastEnabled && showForecast && (<div ref={popoverRef} tabIndex={-1} role="dialog" aria-label="Weather forecast" className="absolute left-6 sm:left-12 top-14 sm:top-18 z-50 pointer-events-auto outline-none animate-liquid-drop max-sm:fixed max-sm:left-3 max-sm:right-3 max-sm:top-auto max-sm:bottom-[max(1rem,var(--safe-area-bottom))] max-sm:w-auto">
          <div className="relative overflow-hidden rounded-2xl glass-dropdown p-4 min-w-[280px] max-w-[340px] max-sm:min-w-0 max-sm:w-full flex flex-col gap-3 shadow-2xl backdrop-blur-2xl">
          <div aria-hidden="true" className="weather-ambient">
            <div className="weather-ambient-blob weather-ambient-blob-1"/>
            <div className="weather-ambient-blob weather-ambient-blob-2"/>
            {precipPeak >= 30 && (<div className="weather-ambient-drizzle">
              {Array.from({ length: 9 }).map((_, i) => (<span key={i}/>))}
            </div>)}
          </div>

            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-medium text-[var(--foreground)]/85 truncate">
                  {weather.location || "Current Location"}
                </span>
                <span className="text-[11px] font-light text-[var(--foreground)]/50 truncate">
                  {getDescription(weather.current.weatherCode)}
                  {weather.current.apparentTemperature !== undefined && (<> &middot; Feels {displayTemp(weather.current.apparentTemperature)}°</>)}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xl font-light tabular-nums text-[var(--foreground)]/95">
                  {displayTemp(weather.current.temperature)}°
                </span>
                <button type="button" onClick={closeForecast} aria-label="Close forecast" className="sm:hidden p-1.5 rounded-lg text-[var(--foreground)]/50 hover:text-[var(--foreground)] hover:bg-[var(--foreground)]/5 cursor-pointer">
                  <X className="w-4 h-4"/>
                </button>
              </div>
            </div>

            <div className="h-[1px] w-full bg-[var(--divider)]"/>

            <div className="flex items-center justify-between gap-2 overflow-x-auto scrollbar-none py-0.5">
              {forecastHours.map((h) => {
                const hasRain = h.precip !== undefined && h.precip >= 15;
                const localTime = displayTime(h.time);
                const hour = hourFormatter.format(localTime);
                const isNow = h.time <= forecastTime && hour === currentHour && getCalendarDay(calendarFormatter, localTime) === today;
                return (<div key={h.time} title={tooltipFormatter.format(localTime)} className="flex flex-col items-center gap-1 shrink-0 min-w-[36px] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-110 cursor-default">
                    <span className="text-[9px] font-mono uppercase tracking-wider text-[var(--foreground)]/45">
                      {isNow ? "Now" : hour}
                    </span>
                    <WeatherIcon code={h.code} isDay={h.isDay} className="w-4 h-4 text-[var(--foreground)]/80" strokeWidth={1.5}/>
                    <span className="text-xs font-medium tabular-nums text-[var(--foreground)]/90">
                      {displayTemp(h.temp)}°
                    </span>
                    {hasRain ? (<span className="text-[9px] font-mono font-medium text-[var(--accent)] flex items-center gap-0.5 tracking-tight">
                        <Droplets className="w-2 h-2 shrink-0" strokeWidth={2}/>
                        {h.precip}%
                      </span>) : (<span className="h-[14px] text-[9px] text-transparent select-none">-</span>)}
                  </div>);
            })}
            </div>

            {precipPeak >= 5 && (<>
                <div className="h-[1px] w-full bg-[var(--divider)]"/>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-[9px] font-mono uppercase tracking-[0.15em] text-[var(--foreground)]/45">
                      Rain · Next 12h
                    </span>
                    <span className="text-[9px] font-mono uppercase tracking-[0.15em] text-[var(--foreground)]/45">
                      Peak {precipPeak}%
                    </span>
                  </div>
                  <div className="flex items-end gap-1 h-8 px-0.5">
                    {precipHours.map((h) => (<div key={h.time} title={tooltipFormatter.format(displayTime(h.time))} className="flex-1 h-full flex items-end rounded-sm bg-[var(--foreground)]/[0.06] overflow-hidden">
                        <div className="w-full rounded-sm bg-[var(--accent)]/45" style={{ height: `${h.precip > 0 ? Math.max(h.precip, 6) : 2}%` }}/>
                      </div>))}
                  </div>
                  <div className="flex items-center justify-between px-0.5 text-[8px] font-mono uppercase tracking-[0.15em] text-[var(--foreground)]/30">
                    <span>Now</span>
                    <span>+12h</span>
                  </div>
                </div>
              </>)}

            {forecastDays.length > 0 && (<>
                <div className="h-[1px] w-full bg-[var(--divider)]"/>
                <div className="flex flex-col gap-2 max-sm:max-h-[38dvh] max-sm:overflow-y-auto scrollbar-none">
                  {forecastDays.map(({ day, min, max, code, precip }) => {
                    const leftPct = ((min - domainMin) / domainSpan) * 100;
                    const widthPct = Math.max(((max - min) / domainSpan) * 100, 6);
                    return (<div key={day} className="flex items-center justify-between text-[11px] hover:bg-[var(--foreground)]/4 rounded-lg px-1.5 py-0.5 -mx-1.5 transition-colors duration-200">
                        <span className="font-medium text-[var(--foreground)]/70 w-12 shrink-0">
                          {day === today ? "Today" : weekdayFormatter.format(day)}
                        </span>
                        <div className="flex items-center gap-2 flex-1 justify-center max-w-[140px] px-2">
                          <span className="tabular-nums font-mono text-[10px] text-[var(--foreground)]/45 w-7 text-right">
                            {displayTemp(min)}°
                          </span>
                          <div className="h-1 flex-1 rounded-full bg-[var(--foreground)]/10 overflow-hidden relative">
                            <div className="absolute top-0 bottom-0 rounded-full bg-[var(--accent)]/50 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                        }}/>
                          </div>
                          <span className="tabular-nums font-mono text-[10px] text-[var(--foreground)]/85 w-7 text-left">
                            {displayTemp(max)}°
                          </span>
                        </div>
                        {precip !== undefined && precip !== null && precip >= 15 ? (<span className="w-10 shrink-0 flex items-center justify-end gap-0.5 text-[9px] font-mono font-medium text-[var(--accent)] tracking-tight">
                            <Droplets className="w-2 h-2 shrink-0" strokeWidth={2}/>
                            {Math.round(precip)}%
                          </span>) : (<span className="w-10 shrink-0"/>) }
                        <WeatherIcon code={code} className="w-3.5 h-3.5 shrink-0 text-[var(--foreground)]/75" strokeWidth={1.5}/>
                      </div>);
                })}
                </div>
              </>)}

            {(weather.current.humidity > 0 || weather.current.windSpeed > 0 || (aqiEnabled && weather.airQuality !== undefined)) && (<>
                <div className="h-[1px] w-full bg-[var(--divider)]"/>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] font-mono tracking-[0.12em] uppercase text-[var(--foreground)]/40 px-0.5">
                  {weather.current.humidity > 0 && (<span className="flex items-center gap-1">
                    <Droplets className="w-2.5 h-2.5 text-[var(--accent)]" strokeWidth={1.5}/>
                    Humidity {weather.current.humidity}%
                  </span>)}
                  {weather.current.windSpeed > 0 && (<span className="flex items-center gap-1">
                    <Wind className="w-2.5 h-2.5 text-[var(--accent)]" strokeWidth={1.5}/>
                    Wind {displayWind(weather.current.windSpeed)}
                  </span>)}
                  {aqiEnabled && weather.airQuality !== undefined && (<span className="flex items-center gap-1">
                    <Leaf className="w-2.5 h-2.5 text-[var(--accent)]" strokeWidth={1.5}/>
                    AQI {weather.airQuality} · {aqiCategory(weather.airQuality)}
                  </span>)}
                </div>
              </>)}
          </div>
        </div>)}
    </div>);
}
