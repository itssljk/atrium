import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import WeatherWidget from "./WeatherWidget";
import { settings } from "@/utils/settings";
import { setManualLocation } from "@/utils/weather";

const CACHE_KEY = "weather-cached-data";
const AQI_KEY = "settings-weather-aqi";
const zurich = { name: "Zurich", lat: 47.38, lon: 8.54 };
const tokyo = { name: "Tokyo", lat: 35.68, lon: 139.65 };

function deferredResponse() {
    let resolve!: (value: Response) => void;
    let reject!: (error: Error) => void;
    const promise = new Promise<Response>((resolveResponse, rejectResponse) => {
        resolve = resolveResponse;
        reject = rejectResponse;
    });
    return { promise, resolve, reject };
}

function forecastResponse() {
    const utcOffsetSeconds = 3_600;
    const days = Array.from({ length: 7 }, (_, index) => Date.UTC(2026, 11, 3 + index) / 1000 - utcOffsetSeconds);
    return Response.json({
        timezone: "Europe/Zurich",
        utc_offset_seconds: utcOffsetSeconds,
        current: { temperature_2m: 21, weather_code: 0 },
        hourly: {
            time: [Math.floor(Date.now() / 1000)],
            temperature_2m: [23],
            weather_code: [2],
            precipitation_probability: [75],
            is_day: [1],
        },
        daily: {
            time: days,
            temperature_2m_max: days.map((_, index) => 21 + index),
            temperature_2m_min: days.map((_, index) => 10 + index),
            weather_code: days.map(() => 0),
        },
    });
}

describe("WeatherWidget air quality", () => {
    let container: HTMLDivElement;
    let root: Root;
    const forecasts = vi.fn<(signal: AbortSignal) => Promise<Response>>();
    const aqiRequests: (ReturnType<typeof deferredResponse> & { url: URL; signal: AbortSignal })[] = [];

    beforeEach(() => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-12-03T12:00:00Z"));
        window.localStorage.clear();
        settings.set("weather-mode", "manual");
        setManualLocation(zurich);
        container = document.createElement("div");
        document.body.appendChild(container);
        root = createRoot(container);
        aqiRequests.length = 0;
        forecasts.mockReset().mockImplementation(async () => forecastResponse());
        vi.stubGlobal("fetch", vi.fn<typeof fetch>((input, init) => {
            const url = new URL(String(input));
            const signal = init!.signal!;
            if (url.hostname === "api.open-meteo.com")
                return forecasts(signal);
            expect(url.hostname).toBe("air-quality-api.open-meteo.com");
            const request = deferredResponse();
            aqiRequests.push({ ...request, url, signal });
            return request.promise;
        }));
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        window.localStorage.clear();
        vi.restoreAllMocks();
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    async function renderWeather(aqiEnabled: boolean) {
        await act(async () => {
            settings.set(AQI_KEY, String(aqiEnabled));
            root.render(<WeatherWidget />);
        });
    }

    async function openForecast() {
        const trigger = container.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]');
        expect(trigger).not.toBeNull();
        await act(async () => trigger!.click());
        const dialog = container.querySelector('[role="dialog"]');
        expect(dialog).not.toBeNull();
        return dialog!;
    }

    async function resolveAqi(index: number, value: number) {
        await act(async () => aqiRequests[index].resolve(Response.json({ current: { us_aqi: value } })));
    }

    it("requests AQI on the first manual-city toggle with a fresh forecast cache", async () => {
        await renderWeather(false);
        expect(forecasts).toHaveBeenCalledOnce();
        expect(aqiRequests).toHaveLength(0);
        expect(JSON.parse(settings.get(CACHE_KEY)).timestamp).toBe(Date.now());

        await act(async () => settings.set(AQI_KEY, "true"));
        expect(aqiRequests).toHaveLength(1);
        expect(aqiRequests[0].url.searchParams.get("latitude")).toBe(String(zurich.lat));
        expect(aqiRequests[0].url.searchParams.get("longitude")).toBe(String(zurich.lon));
        const dialog = await openForecast();
        await resolveAqi(0, 42);
        expect(dialog.textContent).toContain("AQI 42 · Good");
    });

    it("renders and caches the whole forecast while AQI is pending, then caches AQI with the forecast timestamp", async () => {
        await renderWeather(true);
        expect(aqiRequests).toHaveLength(1);
        expect(container.textContent).toContain("21°C");
        const dialog = await openForecast();
        expect(dialog.textContent).toContain("Now23°75%");
        expect(dialog.textContent).toContain("Rain · Next 12h");
        expect(dialog.textContent).toContain("Peak 75%");
        expect(dialog.textContent).toContain("16°27°");
        expect(dialog.textContent).not.toContain("AQI");
        const cached = JSON.parse(settings.get(CACHE_KEY));
        expect(cached.weather.daily.time).toHaveLength(7);
        expect(cached.weather).not.toHaveProperty("airQuality");

        await act(async () => vi.advanceTimersByTimeAsync(1000));
        await resolveAqi(0, 68.4);
        expect(dialog.textContent).toContain("AQI 68 · Moderate");
        expect(JSON.parse(settings.get(CACHE_KEY))).toEqual({
            ...cached,
            weather: { ...cached.weather, airQuality: 68 },
        });
    });

    it("recovers missing AQI from a fresh cache and waits for its matching forecast before applying it", async () => {
        await renderWeather(false);
        await act(async () => root.unmount());
        root = createRoot(container);
        const forecast = deferredResponse();
        forecasts.mockReturnValueOnce(forecast.promise);
        const cached = settings.get(CACHE_KEY);

        await renderWeather(true);
        expect(aqiRequests).toHaveLength(1);
        expect(container.textContent).toContain("21°C");
        const dialog = await openForecast();
        await resolveAqi(0, 20);
        expect(dialog.textContent).not.toContain("AQI");
        expect(settings.get(CACHE_KEY)).toBe(cached);

        await act(async () => forecast.resolve(forecastResponse()));

        expect(dialog.textContent).toContain("AQI 20 · Good");
        expect(JSON.parse(settings.get(CACHE_KEY)).weather.airQuality).toBe(20);
    });

    it("keeps the forecast visible when the AQI request fails", async () => {
        await renderWeather(true);
        const dialog = await openForecast();
        const cached = settings.get(CACHE_KEY);

        await act(async () => aqiRequests[0].reject(new Error("offline")));

        expect(dialog.textContent).toContain("Rain · Next 12h");
        expect(container.textContent).toContain("21°C");
        expect(container.textContent).not.toMatch(/AQI|unavailable|Retry/);
        expect(settings.get(CACHE_KEY)).toBe(cached);
    });

    it("aborts a hung AQI request without affecting the forecast or accepting a late result", async () => {
        await renderWeather(true);
        const dialog = await openForecast();
        const cached = settings.get(CACHE_KEY);

        await act(async () => vi.advanceTimersByTimeAsync(5000));
        expect(aqiRequests[0].signal.aborted).toBe(true);
        expect(forecasts.mock.calls[0][0].aborted).toBe(false);
        await resolveAqi(0, 92);

        expect(dialog.textContent).toContain("Rain · Next 12h");
        expect(container.textContent).toContain("21°C");
        expect(container.textContent).not.toMatch(/AQI|unavailable|Retry/);
        expect(settings.get(CACHE_KEY)).toBe(cached);
    });

    it("discards pending AQI after disabling it without aborting the forecast", async () => {
        const forecast = deferredResponse();
        forecasts.mockReturnValueOnce(forecast.promise);
        await renderWeather(true);
        await act(async () => settings.set(AQI_KEY, "false"));
        expect(aqiRequests[0].signal.aborted).toBe(true);
        expect(forecasts.mock.calls[0][0].aborted).toBe(false);

        await act(async () => forecast.resolve(forecastResponse()));
        const dialog = await openForecast();
        await resolveAqi(0, 92);

        expect(dialog.textContent).not.toContain("AQI");
        expect(JSON.parse(settings.get(CACHE_KEY)).weather).not.toHaveProperty("airQuality");
    });

    it("keeps the new city's AQI when the previous city's result arrives last", async () => {
        await renderWeather(true);
        await act(async () => setManualLocation(tokyo));
        expect(aqiRequests).toHaveLength(2);
        expect(aqiRequests[0].signal.aborted).toBe(true);
        expect(aqiRequests[1].url.searchParams.get("latitude")).toBe(String(tokyo.lat));
        const dialog = await openForecast();

        await resolveAqi(1, 33);
        await resolveAqi(0, 120);

        expect(dialog.textContent).toContain("Tokyo");
        expect(dialog.textContent).toContain("AQI 33 · Good");
        expect(JSON.parse(settings.get(CACHE_KEY)).weather).toMatchObject({ location: "Tokyo", airQuality: 33 });
    });

    it("discards in-flight AQI when a new refresh starts for the same city", async () => {
        const forecast = deferredResponse();
        forecasts.mockReturnValueOnce(forecast.promise);
        vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
        await renderWeather(true);

        await act(async () => window.dispatchEvent(new Event("focus")));
        expect(aqiRequests).toHaveLength(2);
        expect(aqiRequests[0].signal.aborted).toBe(true);
        const dialog = await openForecast();
        await resolveAqi(1, 0);
        await resolveAqi(0, 120);
        await act(async () => forecast.resolve(forecastResponse()));

        expect(dialog.textContent).toContain("AQI 0 · Good");
        expect(JSON.parse(settings.get(CACHE_KEY)).weather.airQuality).toBe(0);
    });

    it("leaves a separately replaced forecast cache untouched when AQI resolves", async () => {
        await renderWeather(true);
        const dialog = await openForecast();
        const cached = JSON.parse(settings.get(CACHE_KEY));
        const replacement = JSON.stringify({ ...cached, weather: { ...cached.weather, location: "Tokyo" } });
        settings.set(CACHE_KEY, replacement);

        await resolveAqi(0, 42);

        expect(dialog.textContent).toContain("AQI 42 · Good");
        expect(settings.get(CACHE_KEY)).toBe(replacement);
    });
});
