import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AppearancePane from "./AppearancePane";
import { ThemeProvider } from "@/components/core/ThemeProvider";
import { settings } from "@/utils/settings";
import { useAppearanceManager } from "@/utils/useAppearanceManager";
import { useSearchManager } from "@/utils/useSearchManager";
import { useBackgroundManager } from "@/utils/useBackgroundManager";
import * as backgroundDb from "@/utils/backgroundDb";

describe("AppearancePane & settings performance regressions", () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(async () => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        localStorage.clear();
        document.documentElement.removeAttribute("data-accent");
        document.documentElement.style.removeProperty("--custom-accent");
        container = document.createElement("div");
        document.body.appendChild(container);
        root = createRoot(container);
        await import("@/components/shared/CustomPickerPanel");
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        localStorage.clear();
        document.documentElement.removeAttribute("data-accent");
        document.documentElement.style.removeProperty("--custom-accent");
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("isolates custom Search Bar tint from the global theme accent", async () => {
        function Harness() {
            const appearance = useAppearanceManager();
            const search = useSearchManager();
            return <AppearancePane appearance={appearance} search={search} />;
        }

        await act(async () => {
            root.render(<ThemeProvider><Harness /></ThemeProvider>);
        });

        expect(document.documentElement.dataset.accent).toBe("sage");

        const searchColorSection = container.querySelector('[data-anchor="search-color"]')!;
        const customBtn = searchColorSection.querySelector<HTMLButtonElement>('button[aria-label="Custom Color"]')!;
        await act(async () => customBtn.click());

        const hexInput = searchColorSection.querySelector<HTMLInputElement>('input[aria-label="Hex color code"]')!;
        const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        await act(async () => {
            setValue.call(hexInput, "336699");
            hexInput.dispatchEvent(new Event("input", { bubbles: true }));
        });

        // Global theme accent must remain untouched when picking a custom Search Bar tint
        expect(document.documentElement.dataset.accent).toBe("sage");
        expect(document.documentElement.style.getPropertyValue("--custom-accent")).toBe("");
        expect(settings.getValue("search-bar-color")).toBe("custom");
        expect(settings.getValue("search-bar-custom-color")).toBe("#336699");
    });

    it("updates search bar surface material and corner shape via element preview cards", async () => {
        function Harness() {
            const appearance = useAppearanceManager();
            const search = useSearchManager();
            return <AppearancePane appearance={appearance} search={search} />;
        }

        await act(async () => {
            root.render(<ThemeProvider><Harness /></ThemeProvider>);
        });

        const styleSection = container.querySelector('[data-anchor="search-style"]')!;
        const styleButtons = Array.from(styleSection.querySelectorAll("button"));
        const glassyBtn = styleButtons.find((btn) => btn.textContent?.includes("Glassy"))!;
        const solidBtn = styleButtons.find((btn) => btn.textContent?.includes("Solid"))!;

        expect(glassyBtn.getAttribute("aria-pressed")).toBe("true");
        expect(solidBtn.getAttribute("aria-pressed")).toBe("false");

        await act(async () => solidBtn.click());
        expect(solidBtn.getAttribute("aria-pressed")).toBe("true");
        expect(glassyBtn.getAttribute("aria-pressed")).toBe("false");
        expect(settings.getValue("search-bar-style")).toBe("solid");

        const shapeSection = container.querySelector('[data-anchor="search-shape"]')!;
        const shapeButtons = Array.from(shapeSection.querySelectorAll("button"));
        const pillBtn = shapeButtons.find((btn) => btn.textContent?.includes("Pill"))!;
        const roundedBtn = shapeButtons.find((btn) => btn.textContent?.includes("Rounded"))!;
        const sharpBtn = shapeButtons.find((btn) => btn.textContent?.includes("Sharp"))!;

        expect(pillBtn.getAttribute("aria-pressed")).toBe("true");
        await act(async () => roundedBtn.click());
        expect(roundedBtn.getAttribute("aria-pressed")).toBe("true");
        expect(settings.getValue("search-bar-shape")).toBe("rounded");

        await act(async () => sharpBtn.click());
        expect(sharpBtn.getAttribute("aria-pressed")).toBe("true");
        expect(settings.getValue("search-bar-shape")).toBe("sharp");
    });

    it("defers IndexedDB wallpaper blob read until the Wallpaper pane activates", async () => {
        const getBlobSpy = vi.spyOn(backgroundDb, "getBackgroundBlob").mockResolvedValue(null);

        function BgHarness({ active }: { active: boolean }) {
            useBackgroundManager(active);
            return null;
        }

        await act(async () => {
            root.render(<BgHarness active={false} />);
        });
        expect(getBlobSpy).not.toHaveBeenCalled();

        await act(async () => {
            root.render(<BgHarness active={true} />);
        });
        expect(getBlobSpy).toHaveBeenCalledOnce();
    });
});
