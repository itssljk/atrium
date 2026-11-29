import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BackgroundOverlay from "./BackgroundOverlay";
import { ThemeProvider } from "@/components/core/ThemeProvider";
import { ALIM_DESIGNER_CREDIT, ASCII_BACKGROUNDS } from "@/utils/backgrounds";
import { settings } from "@/utils/settings";
import { resetAutoCycleSession } from "@/utils/wallpaperCycle";
import * as colors from "@/utils/colorExtractor";
import * as bing from "@/utils/bingWallpaper";

describe("wallpaper browser tint", () => {
    let container: HTMLDivElement;
    let themeColor: HTMLMetaElement;
    let root: Root;
    const sample = { ...colors.DEFAULT_BRIGHTNESS, topColor: [203, 103, 57] as const };

    beforeEach(() => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        localStorage.clear();
        resetAutoCycleSession();
        themeColor = document.createElement("meta");
        themeColor.name = "theme-color";
        themeColor.content = "#030307";
        document.head.appendChild(themeColor);
        container = document.createElement("div");
        document.body.appendChild(container);
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        themeColor.remove();
        container.remove();
        localStorage.clear();
        resetAutoCycleSession();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    async function expectTint(color: string) {
        // Browser-chrome tint is debounced so slider drags don't rewrite the
        // root background every frame.
        await act(async () => { await new Promise((resolve) => setTimeout(resolve, 150)); });
        expect(themeColor.content).toBe(color);
        expect(document.documentElement.style.getPropertyValue("--browser-tint"))
            .toBe(color === "#030307" ? "" : color);
    }

    it("uses the existing photo sample and follows opacity and readability without re-analyzing", async () => {
        const analyze = vi.spyOn(colors, "analyzeImageBrightness").mockResolvedValue(sample);
        await act(async () => {
            settings.set("bg-type", "curated");
            settings.set("bg-curated-url", "/photo.jpg");
            root.render(<BackgroundOverlay />);
        });
        expect(analyze).toHaveBeenCalledTimes(1);
        expect(analyze).toHaveBeenCalledWith("/photo.jpg");
        await expectTint("#371d14");

        await act(async () => settings.set("bg-opacity", "100"));
        await expectTint("#6a3721");
        await act(async () => settings.set("bg-blur", "8"));
        await act(async () => settings.set("bg-dim", "50"));
        expect(analyze).toHaveBeenCalledTimes(1);
        await expectTint("#592e1d");
        await act(async () => settings.set("settings-bg-readability", "false"));
        await expectTint("#030307");
        await act(async () => settings.set("settings-bg-readability", "true"));
        await expectTint("#592e1d");
        expect(container.querySelector<HTMLElement>("[style*='background-image']")?.style.backgroundImage)
            .toContain("/photo.jpg");
    });

    it("ignores a stale photo sample after switching to an unreadable image", async () => {
        let resolveOldPhoto!: (result: colors.ImageBrightnessAnalysis) => void;
        vi.spyOn(colors, "analyzeImageBrightness")
            .mockImplementation((source) => source === "/old.jpg"
                ? new Promise((resolve) => { resolveOldPhoto = resolve; })
                : Promise.resolve(colors.DEFAULT_BRIGHTNESS));
        await act(async () => {
            settings.set("bg-type", "url");
            settings.set("bg-url-link", "/old.jpg");
            root.render(<BackgroundOverlay />);
        });
        await act(async () => settings.set("bg-url-link", "/blocked.jpg"));
        await act(async () => resolveOldPhoto(sample));
        await expectTint("#030307");
        expect(container.querySelector<HTMLElement>("[style*='background-image']")?.style.backgroundImage)
            .toContain("/blocked.jpg");
    });

    it("applies a newly loaded Bing photo tint and resets on the default gradient", async () => {
        vi.spyOn(colors, "analyzeImageBrightness").mockResolvedValue(sample);
        vi.spyOn(bing, "fetchBingWallpaper").mockResolvedValue({
            url: "/daily.jpg", title: "Daily photo", copyright: "Test", copyrightLink: "", date: "20261115", updatedAt: 0,
        });
        await act(async () => {
            settings.set("bg-type", "bing");
            root.render(<BackgroundOverlay />);
        });
        await expectTint("#371d14");
        await act(async () => settings.set("bg-type", "default"));
        await expectTint("#030307");
    });

    it("credits Alim Joldaspayev with 'Art by' and supports cycling ASCII wallpapers", async () => {
        vi.spyOn(colors, "analyzeImageBrightness").mockResolvedValue(colors.DEFAULT_BRIGHTNESS);
        await act(async () => {
            settings.set("bg-type", "curated");
            settings.set("bg-curated-url", ASCII_BACKGROUNDS[0].url);
            settings.set("bg-curated-credits", JSON.stringify({
                name: ALIM_DESIGNER_CREDIT.name,
                url: ALIM_DESIGNER_CREDIT.websiteUrl,
            }));
            root.render(<BackgroundOverlay />);
        });

        const creditLink = container.querySelector<HTMLAnchorElement>("a[href*='alimdesigner.com']");
        expect(creditLink).not.toBeNull();
        expect(creditLink!.textContent).toContain(`Art by ${ALIM_DESIGNER_CREDIT.name}`);

        const nextBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Next wallpaper"]');
        const prevBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Previous wallpaper"]');
        expect(nextBtn).not.toBeNull();
        expect(prevBtn).not.toBeNull();

        await act(async () => nextBtn!.click());
        expect(settings.get("bg-curated-url")).toBe(ASCII_BACKGROUNDS[1].url);
        expect(container.querySelector<HTMLElement>("[style*='background-image']")?.style.backgroundImage)
            .toContain(ASCII_BACKGROUNDS[1].url);

        await act(async () => prevBtn!.click());
        expect(settings.get("bg-curated-url")).toBe(ASCII_BACKGROUNDS[0].url);
    });

    it("auto-cycles on a new tab and refreshes auto accent without opening preferences", async () => {
        vi.spyOn(colors, "analyzeImageBrightness").mockResolvedValue(colors.DEFAULT_BRIGHTNESS);
        settings.set("accent", "auto");
        settings.set("bg-type", "curated");
        settings.set("bg-curated-url", ASCII_BACKGROUNDS[0].url);
        settings.set("bg-curated-credits", JSON.stringify({
            name: ALIM_DESIGNER_CREDIT.name,
            url: ALIM_DESIGNER_CREDIT.websiteUrl,
        }));
        settings.set("bg-cycle-mode", "new-tab");

        await act(async () => {
            root.render(<ThemeProvider><BackgroundOverlay /></ThemeProvider>);
        });

        expect(settings.get("bg-curated-url")).toBe(ASCII_BACKGROUNDS[1].url);
        expect(container.querySelector<HTMLElement>("[style*='background-image']")?.style.backgroundImage)
            .toContain(ASCII_BACKGROUNDS[1].url);
        expect(document.documentElement.style.getPropertyValue("--auto-accent")).toBe("#c2ae8e");
    });
});
