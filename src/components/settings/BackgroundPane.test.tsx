import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BackgroundPane from "./BackgroundPane";
import { ALIM_DESIGNER_CREDIT, ALL_CURATED_BACKGROUNDS, ASCII_BACKGROUNDS, HALFTONE_BACKGROUNDS } from "@/utils/backgrounds";
import { settings } from "@/utils/settings";
import { useAppearanceManager } from "@/utils/useAppearanceManager";
import { useBackgroundManager } from "@/utils/useBackgroundManager";
import { resetAutoCycleSession } from "@/utils/wallpaperCycle";

vi.mock("@/utils/backgroundDb", async (importOriginal) => ({
    ...await importOriginal<typeof import("@/utils/backgroundDb")>(),
    getBackgroundBlob: async () => null,
}));

function BackgroundPaneHarness() {
    const appearance = useAppearanceManager();
    const background = useBackgroundManager(true);
    return <BackgroundPane appearance={appearance} background={background} />;
}

describe("BackgroundPane Alim Joldaspayev Artwork Picker & cycling", () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        localStorage.clear();
        resetAutoCycleSession();
        container = document.createElement("div");
        document.body.appendChild(container);
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        localStorage.clear();
        resetAutoCycleSession();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("excludes web gallery and presets, and renders all 60 Alim Joldaspayev artworks by default", async () => {
        settings.set("bg-type", "curated");
        await act(async () => root.render(<BackgroundPaneHarness />));

        expect(container.textContent).not.toContain("Web Gallery");
        expect(container.textContent).not.toContain("Presets");

        expect(container.textContent).toContain(ALIM_DESIGNER_CREDIT.name);
        expect(container.textContent).toContain(ALIM_DESIGNER_CREDIT.handle);

        const links = Array.from(container.querySelectorAll("a"));
        expect(links.some((a) => a.href.startsWith(ALIM_DESIGNER_CREDIT.websiteUrl))).toBe(true);
        expect(links.some((a) => a.href.startsWith(ALIM_DESIGNER_CREDIT.xUrl))).toBe(true);

        const allButtons = container.querySelectorAll('button[aria-label*="by Alim Joldaspayev"]');
        expect(allButtons).toHaveLength(ALL_CURATED_BACKGROUNDS.length);
    });

    it("filters by ASCII Art (40), tone filters, and supports quick cycling & auto-cycle", async () => {
        settings.set("bg-type", "curated");
        await act(async () => root.render(<BackgroundPaneHarness />));

        const asciiTab = Array.from(container.querySelectorAll("button"))
            .find((btn) => btn.textContent?.trim() === "ASCII (40)");
        expect(asciiTab).toBeDefined();

        await act(async () => asciiTab!.click());

        const gridButtons = container.querySelectorAll('button[aria-label*="by Alim Joldaspayev"]');
        expect(gridButtons).toHaveLength(40);

        const nightFilter = Array.from(container.querySelectorAll("button"))
            .find((btn) => btn.textContent?.trim() === "Night (20)");
        expect(nightFilter).toBeDefined();
        await act(async () => nightFilter!.click());
        expect(container.querySelectorAll('button[aria-label*="by Alim Joldaspayev"]')).toHaveLength(20);

        const nextBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Next wallpaper"]')!;
        await act(async () => nextBtn.click());
        expect(settings.get("bg-curated-url")).toBe(ASCII_BACKGROUNDS[0].url);

        await act(async () => nextBtn.click());
        expect(settings.get("bg-curated-url")).toBe(ASCII_BACKGROUNDS[1].url);

        const prevBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Previous wallpaper"]')!;
        await act(async () => prevBtn.click());
        expect(settings.get("bg-curated-url")).toBe(ASCII_BACKGROUNDS[0].url);

        const dailyCycle = Array.from(container.querySelectorAll("button"))
            .find((btn) => btn.textContent?.trim() === "Daily");
        expect(dailyCycle).toBeDefined();
        await act(async () => dailyCycle!.click());
        expect(settings.get("bg-cycle-mode")).toBe("daily");

        const shuffleBtn = Array.from(container.querySelectorAll("button"))
            .find((btn) => btn.textContent?.trim() === "Shuffle");
        expect(shuffleBtn).toBeDefined();
        await act(async () => shuffleBtn!.click());
        expect(settings.get("bg-cycle-order")).toBe("shuffle");
    });

    it("filters by Halftone (20), supports Halftone tone filtering, and cycles Halftone wallpapers", async () => {
        settings.set("bg-type", "curated");
        await act(async () => root.render(<BackgroundPaneHarness />));

        const halftoneTab = Array.from(container.querySelectorAll("button"))
            .find((btn) => btn.textContent?.trim() === "Halftone (20)");
        expect(halftoneTab).toBeDefined();

        await act(async () => halftoneTab!.click());

        const gridButtons = container.querySelectorAll('button[aria-label*="by Alim Joldaspayev"]');
        expect(gridButtons).toHaveLength(20);

        const nightFilter = Array.from(container.querySelectorAll("button"))
            .find((btn) => btn.textContent?.trim() === "Night (9)");
        expect(nightFilter).toBeDefined();
        await act(async () => nightFilter!.click());
        expect(container.querySelectorAll('button[aria-label*="by Alim Joldaspayev"]')).toHaveLength(9);

        const nextBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Next wallpaper"]')!;
        await act(async () => nextBtn.click());
        expect(settings.get("bg-curated-url")).toBe(HALFTONE_BACKGROUNDS[0].url);

        await act(async () => nextBtn.click());
        expect(settings.get("bg-curated-url")).toBe(HALFTONE_BACKGROUNDS[1].url);

        const prevBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Previous wallpaper"]')!;
        await act(async () => prevBtn.click());
        expect(settings.get("bg-curated-url")).toBe(HALFTONE_BACKGROUNDS[0].url);
    });
});
