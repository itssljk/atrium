import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BackgroundPane from "./BackgroundPane";
import { ALIM_DESIGNER_CREDIT, ASCII_BACKGROUNDS } from "@/utils/backgrounds";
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

describe("BackgroundPane ASCII Art & cycling", () => {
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

    it("shows the 40 ASCII art wallpapers, artist links for Alim Joldaspayev, and cycling controls", async () => {
        settings.set("bg-type", "curated");
        await act(async () => root.render(<BackgroundPaneHarness />));

        const asciiTab = Array.from(container.querySelectorAll("button"))
            .find((btn) => btn.textContent?.trim() === "ASCII Art");
        expect(asciiTab).toBeDefined();

        await act(async () => asciiTab!.click());

        expect(container.textContent).toContain(ALIM_DESIGNER_CREDIT.name);
        expect(container.textContent).toContain(ALIM_DESIGNER_CREDIT.handle);
        expect(container.textContent).toContain("40 works");

        const links = Array.from(container.querySelectorAll("a"));
        expect(links.some((a) => a.href.startsWith(ALIM_DESIGNER_CREDIT.websiteUrl))).toBe(true);
        expect(links.some((a) => a.href.startsWith(ALIM_DESIGNER_CREDIT.xUrl))).toBe(true);

        const gridButtons = container.querySelectorAll('button[aria-label*="by Alim Joldaspayev"]');
        expect(gridButtons).toHaveLength(40);

        const nightFilter = Array.from(container.querySelectorAll("button"))
            .find((btn) => btn.textContent?.trim() === "Night (20)");
        expect(nightFilter).toBeDefined();
        await act(async () => nightFilter!.click());
        expect(container.querySelectorAll('button[aria-label*="by Alim Joldaspayev"]')).toHaveLength(20);

        const nextBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Next ASCII wallpaper"]')!;
        await act(async () => nextBtn.click());
        expect(settings.get("bg-curated-url")).toBe(ASCII_BACKGROUNDS[0].url);

        await act(async () => nextBtn.click());
        expect(settings.get("bg-curated-url")).toBe(ASCII_BACKGROUNDS[1].url);

        const prevBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Previous ASCII wallpaper"]')!;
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
});
