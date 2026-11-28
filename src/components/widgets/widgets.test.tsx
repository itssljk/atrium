import { describe, it, expect, beforeEach, afterEach, vi, type MockInstance } from "vitest";
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import SearchBar from "./SearchBar";
import Greeting from "./Greeting";
import MailWidget from "./MailWidget";
import Quicklinks from "./Quicklinks";
import WeatherWidget from "./WeatherWidget";
import SupportPane from "../settings/SupportPane";
import GeneralPane from "../settings/GeneralPane";
import { settings } from "@/utils/settings";
import { useGeneralManager } from "@/utils/useGeneralManager";
import * as weather from "@/utils/weather";
import * as searchEngines from "@/config/searchEngines";
(globalThis as {
    IS_REACT_ACT_ENVIRONMENT?: boolean;
}).IS_REACT_ACT_ENVIRONMENT = true;
describe("Widgets & UI Components", () => {
    let container: HTMLDivElement;
    let root: Root;
    beforeEach(() => {
        container = document.createElement("div");
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => {
            root.unmount();
        });
        container.remove();
        document.body.innerHTML = "";
        vi.restoreAllMocks();
    });
    describe("SearchBar", () => {
        it("renders search input field", async () => {
            await act(async () => {
                root.render(<SearchBar />);
            });
            const input = container.querySelector("input");
            expect(input).not.toBeNull();
            expect(input?.placeholder).toContain("Search");
        });
        it("typing text updates input value", async () => {
            await act(async () => {
                root.render(<SearchBar />);
            });
            const input = container.querySelector("input")!;
            await act(async () => {
                input.value = "vite js";
                input.dispatchEvent(new Event("input", { bubbles: true }));
            });
            expect(input.value).toBe("vite js");
        });
    });
    describe("SearchBar quick engine selector", () => {
        let previousEngineId: string | null;

        beforeEach(async () => {
            previousEngineId = settings.get("search-engine-id");
            settings.set("search-engine-id", searchEngines.DEFAULT_WEB_ENGINE_ID);
            await act(async () => {
                root.render(<SearchBar />);
            });
        });

        afterEach(async () => {
            await act(async () => {
                if (previousEngineId === null)
                    settings.remove("search-engine-id");
                else
                    settings.set("search-engine-id", previousEngineId);
            });
        });

        it("opens an inline engine listbox instead of sliding out settings and switches engines seamlessly", async () => {
            const openSettingsSpy = vi.fn();
            window.addEventListener("atrium-open-settings", openSettingsSpy);
            try {
                const trigger = container.querySelector<HTMLButtonElement>('button[aria-haspopup="listbox"]')!;
                expect(trigger).not.toBeNull();
                expect(trigger.getAttribute("aria-expanded")).toBe("false");

                await act(async () => {
                    trigger.click();
                });

                expect(openSettingsSpy).not.toHaveBeenCalled();
                expect(trigger.getAttribute("aria-expanded")).toBe("true");
                const listbox = container.querySelector<HTMLElement>('[role="listbox"][aria-label="Search engines"]')!;
                expect(listbox).not.toBeNull();

                const options = Array.from(listbox.querySelectorAll<HTMLButtonElement>('[role="option"]'));
                const ddgOption = options.find((opt) => opt.textContent?.includes("DuckDuckGo"))!;
                expect(ddgOption).toBeDefined();

                await act(async () => {
                    ddgOption.click();
                });

                expect(settings.get("search-engine-id")).toBe("duckduckgo");
                expect(container.querySelector('[role="listbox"][aria-label="Search engines"]')).toBeNull();
                const input = container.querySelector("input")!;
                expect(input.placeholder).toBe("Search DuckDuckGo...");
                expect(document.activeElement).toBe(input);
            }
            finally {
                window.removeEventListener("atrium-open-settings", openSettingsSpy);
            }
        });

        it("supports arrow/Home/End navigation and restores focus to trigger on Escape", async () => {
            vi.useFakeTimers();
            try {
                const trigger = container.querySelector<HTMLButtonElement>('button[aria-haspopup="listbox"]')!;
                await act(async () => {
                    trigger.click();
                });
                await act(async () => {
                    vi.advanceTimersByTime(30);
                });

                const listbox = container.querySelector<HTMLElement>('[role="listbox"][aria-label="Search engines"]')!;
                const options = Array.from(listbox.querySelectorAll<HTMLButtonElement>('[role="option"]'));
                expect(document.activeElement).toBe(options[0]);

                await act(async () => {
                    options[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
                });
                expect(document.activeElement).toBe(options[1]);
                expect(options[1].dataset.active).toBe("true");

                await act(async () => {
                    options[1].dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }));
                });
                expect(document.activeElement).toBe(options[options.length - 1]);

                await act(async () => {
                    options[options.length - 1].dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true }));
                });
                expect(document.activeElement).toBe(options[0]);

                await act(async () => {
                    options[0].dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
                });
                await act(async () => {
                    vi.advanceTimersByTime(30);
                });
                expect(container.querySelector('[role="listbox"][aria-label="Search engines"]')).toBeNull();
                expect(document.activeElement).toBe(trigger);
            }
            finally {
                vi.clearAllTimers();
                vi.useRealTimers();
            }
        });

        it("opens Search preferences when choosing Manage engines from the quick selector", async () => {
            const openSettingsSpy = vi.fn();
            window.addEventListener("atrium-open-settings", openSettingsSpy);
            try {
                const trigger = container.querySelector<HTMLButtonElement>('button[aria-haspopup="listbox"]')!;
                await act(async () => {
                    trigger.click();
                });

                const manageBtn = Array.from(container.querySelectorAll("button"))
                    .find((btn) => btn.textContent?.includes("Manage engines"))!;
                expect(manageBtn).toBeDefined();

                await act(async () => {
                    manageBtn.click();
                });

                expect(container.querySelector('[role="listbox"][aria-label="Search engines"]')).toBeNull();
                expect(openSettingsSpy).toHaveBeenCalledOnce();
                const event = openSettingsSpy.mock.calls[0][0] as CustomEvent<{ pane?: string }>;
                expect(event.detail?.pane).toBe("search");
            }
            finally {
                window.removeEventListener("atrium-open-settings", openSettingsSpy);
            }
        });

        it("never paints the shortcut hint while the search surface is focused, including during an engine switch", async () => {
            vi.useFakeTimers();
            try {
                const trigger = container.querySelector<HTMLButtonElement>('button[aria-haspopup="listbox"]')!;
                expect(document.activeElement?.tagName).toBe("INPUT");
                expect(container.querySelector("kbd")).toBeNull();

                await act(async () => {
                    trigger.focus();
                });
                await act(async () => {
                    trigger.click();
                });
                await act(async () => {
                    vi.advanceTimersByTime(30);
                });

                const options = Array.from(container.querySelectorAll<HTMLButtonElement>('[role="option"]'));
                expect(options.length).toBeGreaterThan(1);
                expect(container.querySelector("kbd")).toBeNull();

                await act(async () => {
                    options[1].click();
                });

                expect(document.activeElement?.tagName).toBe("INPUT");
                expect(container.querySelector("kbd")).toBeNull();

                await act(async () => {
                    (document.activeElement as HTMLElement | null)?.blur();
                });

                const hint = container.querySelector("kbd");
                expect(hint).not.toBeNull();
                expect(hint!.textContent).toContain("K");
                // The hint is mounted, not faded, so it can never appear mid-transition.
                expect(hint!.className.split(/\s+/)).not.toContain("opacity-0");
                expect(hint!.className.split(/\s+/)).not.toContain("transition-all");
            }
            finally {
                vi.clearAllTimers();
                vi.useRealTimers();
            }
        });
    });
    describe("SearchBar bang suggestions", () => {
        let fetchSuggestions: MockInstance<typeof searchEngines.fetchSuggestionsForEngine>;

        beforeEach(async () => {
            vi.useFakeTimers();
            vi.spyOn(searchEngines, "supportsRemoteSuggestions").mockReturnValue(true);
            fetchSuggestions = vi.spyOn(searchEngines, "fetchSuggestionsForEngine");
            await act(async () => root.render(<SearchBar />));
        });

        afterEach(() => {
            vi.restoreAllMocks();
            vi.clearAllTimers();
            vi.useRealTimers();
        });

        async function enterQuery(query: string) {
            const input = container.querySelector("input")!;
            const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
            await act(async () => {
                input.focus();
                setValue.call(input, query);
                input.dispatchEvent(new Event("input", { bubbles: true }));
            });
            await act(async () => vi.advanceTimersByTimeAsync(250));
        }

        it("clears engine suggestions when a trailing bang routes the query", async () => {
            fetchSuggestions.mockResolvedValue(["react tutorial"]);
            await enterQuery("react");
            expect(fetchSuggestions).toHaveBeenCalledWith(expect.objectContaining({ id: searchEngines.DEFAULT_WEB_ENGINE_ID }), "react", expect.any(AbortSignal));
            expect(container.textContent).toContain("react tutorial");

            await enterQuery("react !gh");
            expect(container.querySelector("input")?.placeholder).toBe("Search GitHub...");
            expect(container.textContent).not.toContain("react tutorial");
            expect(fetchSuggestions).toHaveBeenCalledOnce();
        });

        it("ignores a pending engine response after entering a trailing bang", async () => {
            let resolveSuggestions!: (suggestions: string[]) => void;
            fetchSuggestions.mockImplementation(() => new Promise((resolve) => {
                resolveSuggestions = resolve;
            }));
            await enterQuery("react");
            await enterQuery("react !gh");
            expect(fetchSuggestions).toHaveBeenCalledOnce();
            await act(async () => resolveSuggestions(["late suggestion"]));
            expect(container.textContent).not.toContain("late suggestion");
        });

        it("keeps leading bang suggestions local", async () => {
            await enterQuery("!gh");
            expect(container.textContent).toContain("GitHub");
            expect(fetchSuggestions).not.toHaveBeenCalled();
            await enterQuery("!gh react");
            expect(container.querySelector("input")?.placeholder).toBe("Search GitHub...");
            expect(fetchSuggestions).not.toHaveBeenCalled();
        });

        it("moves the same active marker with arrow keys and pointer hover", async () => {
            fetchSuggestions.mockResolvedValue(["react tutorial", "react reference"]);
            await enterQuery("react");
            const suggestions = container.querySelectorAll<HTMLButtonElement>(".search-suggestion");
            const activeRows = () => Array.from(suggestions, (row) => row.dataset.active);
            expect(activeRows()).toEqual(["false", "false"]);

            await act(async () => container.querySelector("input")!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
            expect(activeRows()).toEqual(["true", "false"]);

            await act(async () => suggestions[1].dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
            expect(activeRows()).toEqual(["false", "true"]);
        });

        it("keeps bang suggestions open through focus transitions and accepts click-only activation", async () => {
            await enterQuery("!gh");
            const input = container.querySelector("input")!;
            const suggestion = container.querySelector<HTMLButtonElement>(".search-suggestion")!;
            const bang = suggestion.querySelector("span")!.textContent;
            await act(async () => suggestion.focus());
            await act(async () => vi.advanceTimersByTimeAsync(200));
            expect(document.activeElement).toBe(suggestion);
            expect(suggestion.isConnected).toBe(true);
            await act(async () => suggestion.click());
            expect(input.value).toBe(`${bang} `);
            expect(document.activeElement).toBe(input);
            expect(suggestion.isConnected).toBe(false);
        });

        it.each(["pointer", "button", "input"])("opens a query suggestion once through %s activation", async (method) => {
            localStorage.setItem("atrium-settings-search-new-tab", "true");
            const open = vi.spyOn(window, "open").mockReturnValue(null);
            const input = container.querySelector("input")!;
            const press = (target: HTMLElement, key: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
            try {
                fetchSuggestions.mockResolvedValue(["react tutorial", "react reference"]);
                await enterQuery("react");
                const [first, second] = container.querySelectorAll<HTMLButtonElement>(".search-suggestion");
                if (method === "pointer") {
                    await act(async () => first.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })));
                    expect(open).not.toHaveBeenCalled();
                    await act(async () => first.click());
                }
                else {
                    await act(async () => press(input, "ArrowUp"));
                    if (method === "button") {
                        await act(async () => first.focus());
                        expect(press(first, "Enter")).toBe(true);
                        expect(open).not.toHaveBeenCalled();
                        await act(async () => first.click());
                    }
                    else {
                        expect(second.dataset.active).toBe("true");
                        await act(async () => press(input, "Enter"));
                    }
                }
                expect(open).toHaveBeenCalledOnce();
                expect(decodeURIComponent(String(open.mock.calls[0][0])).replaceAll("+", " "))
                    .toContain(method === "input" ? "react reference" : "react tutorial");
                expect(document.activeElement).toBe(input);
            }
            finally {
                localStorage.removeItem("atrium-settings-search-new-tab");
            }
        });

        it("keeps the clear control out of keyboard navigation when empty", async () => {
            const clear = container.querySelector<HTMLButtonElement>('button[aria-label="Clear search"]')!;
            expect(clear.disabled).toBe(true);
            await enterQuery("a");
            expect(clear.disabled).toBe(false);
            await act(async () => clear.click());
            expect(clear.disabled).toBe(true);
            expect(document.activeElement).toBe(container.querySelector("input"));
        });
    });
    describe("Greeting", () => {
        it("renders greeting headline when enabled", async () => {
            settings.set("settings-greeting", "true");
            settings.set("username", "Alex");
            await act(async () => {
                root.render(<Greeting />);
            });
            const heading = container.querySelector("h1");
            expect(heading).not.toBeNull();
            expect(heading?.textContent).toContain("Alex");
        });
        it("returns null when greeting is disabled", async () => {
            settings.set("settings-greeting", "false");
            await act(async () => {
                root.render(<Greeting />);
            });
            expect(container.querySelector("h1")).toBeNull();
        });
        it("renders quote button with clean em-dash separating quote and author", async () => {
            settings.set("settings-greeting", "true");
            settings.set("settings-greeting-mode", "quote");
            await act(async () => {
                root.render(<Greeting />);
            });
            await act(async () => {
                await new Promise((resolve) => setTimeout(resolve, 50));
            });
            const button = container.querySelector("button");
            expect(button).not.toBeNull();
            expect(button?.textContent).toMatch(/\u2014/);
        });
        it("updates trimmed username without regenerating the quote/subtext", async () => {
            settings.set("settings-greeting", "true");
            settings.set("settings-greeting-mode", "both");
            settings.set("username", "Alex");
            await act(async () => {
                root.render(<Greeting />);
            });
            const initialSubtext = container.querySelector("p")?.textContent;
            await act(async () => {
                settings.set("username", "   ");
            });
            expect(container.querySelector("h1")?.textContent).not.toContain(",");
            expect(container.querySelector("p")?.textContent).toBe(initialSubtext);
        });
    });
    describe("MailWidget", () => {
        it("renders mail button with link to configured service", async () => {
            settings.set("settings-show-mail", "true");
            settings.set("mail-service", "outlook");
            settings.set("mail-style", "pill");
            await act(async () => {
                root.render(<MailWidget />);
            });
            const link = container.querySelector("a");
            expect(link).not.toBeNull();
            expect(link?.getAttribute("href")).toBe("https://outlook.live.com/mail/");
        });
        it("does not render when mail button is disabled", async () => {
            settings.set("settings-show-mail", "false");
            await act(async () => {
                root.render(<MailWidget />);
            });
            expect(container.querySelector("a")).toBeNull();
        });
    });
    describe("Quicklinks number keys", () => {
        const keys = ["settings-quicklinks", "settings-quicklinks-keycaps", "quicklinks"];
        let previousSettings: (string | null)[];
        let previousUrl: string;

        beforeEach(async () => {
            previousSettings = keys.map((key) => settings.get(key));
            previousUrl = window.location.href;
            window.history.replaceState(null, "", "#start");
            settings.set("settings-quicklinks", "true");
            settings.set("settings-quicklinks-keycaps", "false");
            settings.set("quicklinks", JSON.stringify([{ id: "test", title: "Test shortcut", url: "#shortcut" }]));
            await act(async () => root.render(<><input aria-label="Test input" /><Quicklinks /></>));
        });

        afterEach(async () => {
            await act(async () => {
                keys.forEach((key, index) => {
                    const previous = previousSettings[index];
                    if (previous === null)
                        settings.remove(key);
                    else
                        settings.set(key, previous);
                });
            });
            window.history.replaceState(null, "", previousUrl);
        });

        function pressKey(key: string, target: EventTarget = window) {
            const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
            target.dispatchEvent(event);
            return event.defaultPrevented;
        }

        it("opens a shortcut while the bar is enabled even with number hints hidden", () => {
            expect(pressKey("1")).toBe(true);
            expect(window.location.hash).toBe("#shortcut");
        });

        it("ignores shortcuts when the bar is disabled and resumes when re-enabled", async () => {
            await act(async () => settings.set("settings-quicklinks", "false"));
            expect(pressKey("1")).toBe(false);
            expect(window.location.hash).toBe("#start");

            await act(async () => settings.set("settings-quicklinks", "true"));
            expect(pressKey("1")).toBe(true);
            expect(window.location.hash).toBe("#shortcut");
        });

        it("ignores unrelated keys, digits typed in an input, and shortcuts when a modal dialog is open", () => {
            expect(pressKey("a")).toBe(false);
            const input = container.querySelector("input")!;
            input.focus();
            expect(pressKey("1", input)).toBe(false);
            expect(window.location.hash).toBe("#start");

            const dialog = document.createElement("div");
            dialog.setAttribute("role", "dialog");
            document.body.appendChild(dialog);
            try {
                expect(pressKey("1")).toBe(false);
                expect(window.location.hash).toBe("#start");
            }
            finally {
                dialog.remove();
            }
        });
    });
    describe("WeatherWidget refreshes", () => {
        const weatherKeys = ["settings-weather", "weather-mode", "weather-manual-location", "weather-cached-data", "weather-location-granted"];
        let savedSettings: string[];
        let permission: EventTarget & { state: PermissionState };
        const queryPermission = vi.fn();
        const getCurrentPosition = vi.fn<(success: PositionCallback) => void>();
        const fetchForecast = vi.fn();

        beforeEach(() => {
            vi.useFakeTimers();
            savedSettings = weatherKeys.map((key) => settings.get(key));
            weatherKeys.forEach((key) => settings.remove(key));
            permission = Object.assign(new EventTarget(), { state: "granted" as PermissionState });
            queryPermission.mockReset().mockResolvedValue(permission);
            getCurrentPosition.mockReset();
            fetchForecast.mockReset().mockResolvedValue({ json: async () => ({}) });
            vi.stubGlobal("navigator", {
                permissions: { query: queryPermission },
                geolocation: { getCurrentPosition },
            });
            vi.stubGlobal("fetch", fetchForecast);
            vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
            vi.spyOn(weather, "reverseGeocode").mockResolvedValue("Test city");
        });

        afterEach(async () => {
            await act(async () => {
                weatherKeys.forEach((key, index) => {
                    if (savedSettings[index])
                        settings.set(key, savedSettings[index]);
                    else
                        settings.remove(key);
                });
            });
            vi.restoreAllMocks();
            vi.unstubAllGlobals();
            vi.clearAllTimers();
            vi.useRealTimers();
        });

        async function renderWeather(enabled: boolean) {
            await act(async () => {
                settings.set("settings-weather", String(enabled));
                root.render(<WeatherWidget />);
            });
        }

        async function resolvePosition(requestIndex: number) {
            const [success] = getCurrentPosition.mock.calls[requestIndex];
            await act(async () => success({ coords: { latitude: 1, longitude: 2 } } as GeolocationPosition));
        }

        it("does not check permission or request weather on disabled startup", async () => {
            await renderWeather(false);
            expect(queryPermission).not.toHaveBeenCalled();
            expect(getCurrentPosition).not.toHaveBeenCalled();
            expect(fetchForecast).not.toHaveBeenCalled();
        });

        it("ignores a pending position after disabling and refreshes when re-enabled", async () => {
            await renderWeather(true);
            expect(getCurrentPosition).toHaveBeenCalledOnce();
            await act(async () => settings.set("settings-weather", "false"));
            await resolvePosition(0);
            expect(fetchForecast).not.toHaveBeenCalled();
            expect(weather.reverseGeocode).not.toHaveBeenCalled();

            await act(async () => settings.set("settings-weather", "true"));
            expect(getCurrentPosition).toHaveBeenCalledTimes(2);
            await resolvePosition(1);
            expect(fetchForecast).toHaveBeenCalledOnce();
        });

        it("ignores focus, visibility, interval, and permission changes after disabling", async () => {
            permission.state = "prompt";
            await renderWeather(true);
            expect(queryPermission).toHaveBeenCalledOnce();
            await act(async () => settings.set("settings-weather", "false"));
            await act(async () => {
                window.dispatchEvent(new Event("focus"));
                document.dispatchEvent(new Event("visibilitychange"));
                permission.state = "granted";
                permission.dispatchEvent(new Event("change"));
                await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
            });
            expect(getCurrentPosition).not.toHaveBeenCalled();
            expect(fetchForecast).not.toHaveBeenCalled();
        });

        it("does not trigger unsolicited geolocation prompts on focus, visibility, or interval when permission is not granted", async () => {
            permission.state = "prompt";
            await renderWeather(true);
            await act(async () => {
                window.dispatchEvent(new Event("focus"));
                document.dispatchEvent(new Event("visibilitychange"));
                await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
            });
            expect(getCurrentPosition).not.toHaveBeenCalled();
        });

        it("does not fall back to GPS when weather mode is manual without a saved city", async () => {
            settings.set("weather-mode", "manual");
            await renderWeather(true);
            expect(getCurrentPosition).not.toHaveBeenCalled();
            expect(fetchForecast).not.toHaveBeenCalled();
        });

        it("pins the forecast popover on click and dismisses it on Escape", async () => {
            settings.set("weather-cached-data", JSON.stringify({
                timestamp: Date.now(),
                weather: {
                    current: { temperature: 21, apparentTemperature: 20, weatherCode: 0, isDay: 1, humidity: 45, windSpeed: 10 },
                    location: "Zurich",
                    hourly: { time: [], temperature_2m: [], weather_code: [], precipitation_probability: [], is_day: [] },
                    daily: { time: [], temperature_2m_max: [], temperature_2m_min: [], weather_code: [] },
                },
            }));
            await renderWeather(true);
            const trigger = container.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')!;
            await act(async () => trigger.click());
            expect(container.querySelector('[role="dialog"]')).not.toBeNull();
            await act(async () => {
                trigger.parentElement!.dispatchEvent(new MouseEvent("mouseleave", { bubbles: true }));
            });
            expect(container.querySelector('[role="dialog"]')).not.toBeNull();
            await act(async () => {
                window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
            });
            expect(container.querySelector('[role="dialog"]')).toBeNull();
        });

        it("shows a loading whisper, then an error with a working retry", async () => {
            await renderWeather(true);
            expect(getCurrentPosition).toHaveBeenCalledOnce();
            await act(async () => {});
            expect(container.textContent).toContain("Loading weather");
            fetchForecast.mockRejectedValue(new Error("offline"));
            await resolvePosition(0);
            await act(async () => {});
            expect(container.textContent).toContain("Weather unavailable");
            expect(container.textContent).toContain("Retry");

            fetchForecast.mockResolvedValue({ json: async () => ({
                current: { temperature_2m: 21, apparent_temperature: 20, weather_code: 0, is_day: 1, relative_humidity_2m: 45, wind_speed_10m: 10 },
                hourly: { time: [], temperature_2m: [], weather_code: [], precipitation_probability: [], is_day: [] },
                daily: { time: [], temperature_2m_max: [], temperature_2m_min: [], weather_code: [], precipitation_probability_max: [] },
            }) });
            await act(async () => container.querySelector<HTMLButtonElement>("button")!.click());
            await resolvePosition(1);
            expect(container.textContent).toContain("21°C");
            expect(container.textContent).not.toContain("Retry");
        });

        it("reports denied location access with a retry affordance", async () => {
            await renderWeather(true);
            const rejectPosition = (getCurrentPosition.mock.calls[0] as unknown as [PositionCallback, (error: GeolocationPositionError) => void])[1];
            await act(async () => rejectPosition({ code: 1, message: "denied" } as GeolocationPositionError));
            await act(async () => {});
            expect(container.textContent).toContain("Location access denied");
            expect(container.querySelector("button")).not.toBeNull();
        });

        it("renders three forecast days on a data-driven temperature range with daily rain chance", async () => {
            settings.set("weather-cached-data", JSON.stringify({
                timestamp: Date.now(),
                weather: {
                    current: { temperature: 10, apparentTemperature: 9, weatherCode: 0, isDay: 1, humidity: 50, windSpeed: 5 },
                    location: "Zurich",
                    hourly: { time: [], temperature_2m: [], weather_code: [], precipitation_probability: [], is_day: [] },
                    daily: {
                        time: ["2025-01-01", "2025-01-02", "2025-01-03"],
                        temperature_2m_max: [10, 20, 30],
                        temperature_2m_min: [0, 10, 20],
                        weather_code: [0, 2, 61],
                        precipitation_probability_max: [10, 40, 80],
                    },
                },
            }));
            await renderWeather(true);
            const trigger = container.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')!;
            await act(async () => trigger.click());
            const dialog = container.querySelector('[role="dialog"]')!;
            expect(dialog.querySelectorAll("span.w-12")).toHaveLength(3);
            const tracks = dialog.querySelectorAll<HTMLDivElement>(".h-1");
            expect(tracks).toHaveLength(3);
            const firstBar = tracks[0].firstElementChild as HTMLElement;
            expect(firstBar.style.left).toBe("0%");
            expect(parseFloat(firstBar.style.width)).toBeCloseTo(33.33, 1);
            const thirdBar = tracks[2].firstElementChild as HTMLElement;
            expect(parseFloat(thirdBar.style.left)).toBeCloseTo(66.67, 1);
            expect(dialog.textContent).toContain("40%");
            expect(dialog.textContent).toContain("80%");
            expect(dialog.textContent).not.toContain("10%");
        });
    });
    describe("GeneralPane city search", () => {
        const pending = new Map<string, (results: weather.GeoCityResult[]) => void>();
        let searchCitiesSpy: MockInstance<typeof weather.searchCities>;

        beforeEach(async () => {
            vi.useFakeTimers();
            pending.clear();
            searchCitiesSpy = vi.spyOn(weather, "searchCities").mockImplementation((query) => new Promise((resolve) => {
                pending.set(query, resolve);
            }));
            function ManualWeatherPane() {
                const general = useGeneralManager();
                return <GeneralPane general={{ ...general, showWeather: true, weatherMode: "manual", manualLocation: null }} />;
            }
            await act(async () => root.render(<ManualWeatherPane />));
        });

        afterEach(() => {
            searchCitiesSpy.mockRestore();
            vi.clearAllTimers();
            vi.useRealTimers();
        });

        async function enterQuery(query: string) {
            const input = container.querySelector<HTMLInputElement>('input[placeholder^="Search city"]')!;
            const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
            await act(async () => {
                setValue.call(input, query);
                input.dispatchEvent(new Event("input", { bubbles: true }));
            });
            await act(async () => vi.advanceTimersByTimeAsync(350));
        }

        async function resolveSearch(query: string, city: string) {
            const resolve = pending.get(query);
            expect(resolve).toBeDefined();
            await act(async () => resolve!([{ name: city, lat: 1, lon: 2 }]));
        }

        it("keeps newer results when an older request finishes last", async () => {
            await enterQuery("Lon");
            await enterQuery("Tok");
            await resolveSearch("Tok", "Tokyo, Japan");
            expect(container.textContent).toContain("Tokyo, Japan");

            await resolveSearch("Lon", "London, UK");
            expect(container.textContent).toContain("Tokyo, Japan");
            expect(container.textContent).not.toContain("London, UK");
        });

        it("clears loading and ignores a response after the query is cleared", async () => {
            await enterQuery("Lon");
            expect(container.querySelector(".animate-spin")).not.toBeNull();

            await enterQuery("");
            expect(container.querySelector(".animate-spin")).toBeNull();
            await resolveSearch("Lon", "London, UK");
            expect(container.textContent).not.toContain("London, UK");
        });

        it("supports keyboard navigation through city results and displays fetch errors", async () => {
            await enterQuery("Ber");
            await resolveSearch("Ber", "Berlin, Germany");
            const input = container.querySelector<HTMLInputElement>('input[role="combobox"]')!;
            await act(async () => {
                input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
            });
            const activeOption = container.querySelector('[role="option"][aria-selected="true"]');
            expect(activeOption?.textContent).toContain("Berlin, Germany");

            searchCitiesSpy.mockRejectedValueOnce(new Error("Network error"));
            await enterQuery("Fail");
            await act(async () => Promise.resolve());
            expect(container.querySelector('[role="alert"]')).not.toBeNull();
        });
    });
    describe("SupportPane", () => {
        afterEach(() => {
            vi.unstubAllGlobals();
            vi.useRealTimers();
        });

        async function clickCopyInvite() {
            await act(async () => root.render(<SupportPane onNavigate={() => {}} />));
            const button = Array.from(container.querySelectorAll("button"))
                .find((button) => button.textContent?.trim() === "Copy Discord Invite Link")!;
            await act(async () => button.click());
            return container.querySelector('[role="status"]')!;
        }

        it("announces success only after the clipboard write resolves and clears it", async () => {
            vi.useFakeTimers();
            let resolveCopy!: () => void;
            const writeText = vi.fn(() => new Promise<void>((resolve) => {
                resolveCopy = resolve;
            }));
            vi.stubGlobal("navigator", { clipboard: { writeText } });
            const status = await clickCopyInvite();
            expect(writeText).toHaveBeenCalledOnce();
            expect(status.textContent).toBe("");

            await act(async () => resolveCopy());
            expect(status.textContent).toContain("Link Copied!");
            await act(async () => vi.advanceTimersByTimeAsync(3000));
            expect(status.textContent).toBe("");
        });

        it.each([
            ["rejects", { writeText: () => Promise.reject(new Error("Clipboard denied")) }],
            ["is unavailable", undefined],
        ])("announces failure when the clipboard %s", async (_scenario, clipboard) => {
            vi.useFakeTimers();
            vi.stubGlobal("navigator", { clipboard });
            const status = await clickCopyInvite();
            expect(status.textContent).toContain("Couldn’t copy the invite. Use Join Server to open it.");
            expect(container.textContent).not.toContain("Link Copied!");
            await act(async () => vi.advanceTimersByTimeAsync(3000));
            expect(status.textContent).toBe("");
        });

        it("renders support sections and opens settings from Explore Atrium", async () => {
            const onNavigate = vi.fn();
            const openOnboardingSpy = vi.fn();
            const closeSettingsSpy = vi.fn();
            window.addEventListener("atrium-open-onboarding", openOnboardingSpy);
            window.addEventListener("atrium-close-settings", closeSettingsSpy);
            try {
                await act(async () => {
                    root.render(<SupportPane onNavigate={onNavigate} />);
                });
                const sections = Array.from(container.querySelectorAll("section"));
                expect(sections[0]?.querySelector("h3")?.textContent).toBe("Backup & Reset");

                const explore = sections.find((s) => s.querySelector("h3")?.textContent === "Explore Atrium");
                expect(explore).toBeDefined();
                expect(explore?.textContent).toContain("Welcome Setup Guide");
                expect(explore?.textContent).toContain("Start a query with a bang such as !g to search Google directly.");
                expect(explore?.textContent).toContain("Press 1–9 outside a text field to open the matching shortcut in order.");
                expect(explore?.textContent).toContain("Try a daily wallpaper, choose a curated image, or use your own.");

                const buttons = Array.from(explore?.querySelectorAll("button") ?? []);
                expect(buttons.map((button) => button.textContent?.trim())).toEqual([
                    "Retake Setup",
                    "Search",
                    "Shortcuts",
                    "Wallpaper",
                ]);
                for (const button of buttons) {
                    act(() => button.click());
                }
                expect(closeSettingsSpy).toHaveBeenCalledOnce();
                expect(openOnboardingSpy).toHaveBeenCalledOnce();
                expect(onNavigate.mock.calls).toEqual([["search"], ["quicklinks"], ["background"]]);

                expect(container.textContent).toContain("Atrium Community");
                expect(container.textContent).toContain("Backup & Reset");
                expect(container.textContent).toContain("Export Backup");
                expect(container.textContent).toContain("Restore Backup");
                expect(container.textContent).toContain("Reset Settings");
                expect(container.textContent).toContain("Terms of Service");
                expect(container.textContent).toContain("Privacy Policy");
                expect(container.textContent).toContain("Trademarks & Branding");
            }
            finally {
                window.removeEventListener("atrium-open-onboarding", openOnboardingSpy);
                window.removeEventListener("atrium-close-settings", closeSettingsSpy);
            }
        });
    });
});
