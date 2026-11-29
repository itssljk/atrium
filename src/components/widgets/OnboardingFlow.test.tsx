import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import OnboardingHost from "./OnboardingHost";
import OnboardingFlow from "./OnboardingFlow";
import SearchBar from "./SearchBar";
import Greeting from "./Greeting";
import SupportPane from "../settings/SupportPane";
import { settings } from "@/utils/settings";
import { openOnboarding, shouldAutoShowOnboarding } from "@/utils/useOnboarding";
import { getExportData } from "@/utils/backup";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function setInputValue(input: HTMLInputElement, value: string) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
}

function findButton(root: ParentNode, text: string): HTMLButtonElement | undefined {
    return Array.from(root.querySelectorAll<HTMLButtonElement>("button")).find(
        (btn) => btn.textContent?.trim() === text
    );
}

describe("Onboarding experience", () => {
    let container: HTMLDivElement;
    let root: Root;
    let initialUrl: string;

    beforeEach(() => {
        initialUrl = window.location.href;
        window.history.replaceState(null, "", "/");
        localStorage.clear();
        document.documentElement.removeAttribute("data-accent");
        document.documentElement.style.removeProperty("--custom-accent");
        container = document.createElement("div");
        document.body.appendChild(container);
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        document.body.innerHTML = "";
        localStorage.clear();
        window.history.replaceState(null, "", initialUrl);
        vi.restoreAllMocks();
    });

    it("auto-opens on first visit, prevents SearchBar from stealing focus, and stays hidden after completion", async () => {
        expect(shouldAutoShowOnboarding()).toBe(true);

        await act(async () => {
            root.render(
              <>
                <SearchBar />
                <OnboardingHost />
              </>
            );
            // Allow lazy OnboardingFlow chunk to resolve
            await new Promise((r) => setTimeout(r, 20));
        });

        const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
        expect(dialog).not.toBeNull();
        expect(dialog?.textContent).toContain("Welcome to Atrium");

        // SearchBar should not hold focus while onboarding is open
        const searchInput = container.querySelector<HTMLInputElement>('input[aria-label="Search the web"]');
        expect(searchInput).not.toBeNull();
        expect(document.activeElement).not.toBe(searchInput);

        // Skip finishes and persists completion
        const skipBtn = findButton(dialog!, "Skip")!;
        expect(skipBtn).toBeDefined();
        await act(async () => skipBtn.click());

        expect(document.body.querySelector('[role="dialog"]')).toBeNull();
        expect(settings.getValue("onboarding-completed")).toBe(true);
        expect(shouldAutoShowOnboarding()).toBe(false);

        // Remounting OnboardingHost does not open again
        act(() => root.unmount());
        root = createRoot(container);
        await act(async () => {
            root.render(<OnboardingHost />);
            await new Promise((r) => setTimeout(r, 20));
        });
        expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    });

    it("does not auto-open when a settings deep link is present in the URL", () => {
        window.history.replaceState(null, "", "/?settings=open&tab=search");
        expect(shouldAutoShowOnboarding()).toBe(false);
    });

    it("introduces Atrium on step 1 and previews all header and search styles across dedicated steps", async () => {
        await act(async () => {
            root.render(<OnboardingFlow isRetake={false} onFinish={() => {}} />);
        });

        const dialog = container.querySelector<HTMLElement>('[role="dialog"]')!;
        expect(dialog.className).toContain("fixed");
        expect(dialog.className).toContain("inset-0");
        expect(dialog.querySelector('svg[role="img"][aria-label="Atrium"]')).not.toBeNull();

        // Step 1: Welcome intro, creator credit, core features, and display name
        expect(dialog.textContent).toContain("Welcome to Atrium");
        expect(dialog.textContent).toContain("Ambient canvas");
        expect(dialog.textContent).toContain("Fast search & shortcuts");
        expect(dialog.textContent).toContain("Private & open source");
        expect(dialog.textContent).toContain("LJK");
        expect(dialog.textContent).toContain("@itssljk");
        expect(container.querySelector("[data-onboarding-greeting-preview]")).toBeNull();

        const nameInput = container.querySelector<HTMLInputElement>('input[placeholder="e.g. Alex"]')!;
        await act(async () => setInputValue(nameInput, "Elena"));
        expect(settings.get("username")).toBe("Elena");

        // Step 2: Dedicated Header customization & live preview
        await act(async () => findButton(container, "Continue")!.click());
        expect(dialog.textContent).toContain("Style your header");

        const bothPreview = container.querySelector<HTMLElement>("[data-onboarding-greeting-preview]")!;
        expect(bothPreview.textContent).toContain("Elena");
        expect(bothPreview.textContent).toContain("Simplicity is the ultimate sophistication.");
        expect(bothPreview.querySelector(".greeting-gradient")).not.toBeNull();
        expect(bothPreview.querySelector(".greeting-gradient + span")).not.toBeNull();

        // Gradient direction updates live setting
        await act(async () => findButton(container, "Right")!.click());
        expect(settings.get("greeting-gradient-start")).toBe("right");

        // Header style "Greeting" shows only the greeting + accent dot (no quote)
        await act(async () => findButton(container, "Greeting")!.click());
        expect(settings.get("settings-greeting-mode")).toBe("greeting");
        const greetingOnlyPreview = container.querySelector<HTMLElement>("[data-onboarding-greeting-preview]")!;
        expect(greetingOnlyPreview.textContent).toContain("Elena");
        expect(greetingOnlyPreview.textContent).not.toContain("Simplicity is the ultimate sophistication.");

        // Header style "Quote" shows only the quote (no greeting) and hides gradient direction
        await act(async () => findButton(container, "Quote")!.click());
        expect(settings.get("settings-greeting-mode")).toBe("quote");
        const quoteOnlyPreview = container.querySelector<HTMLElement>("[data-onboarding-greeting-preview]")!;
        expect(quoteOnlyPreview.textContent).toContain("Simplicity is the ultimate sophistication.");
        expect(quoteOnlyPreview.textContent).not.toContain("Elena");
        expect(quoteOnlyPreview.querySelector(".greeting-gradient")).toBeNull();
        expect(findButton(container, "Right")).toBeUndefined();

        // Header style "Hidden" hides greeting preview
        await act(async () => findButton(container, "Hidden")!.click());
        expect(settings.get("settings-greeting")).toBe("false");
        expect(container.querySelector("[data-onboarding-greeting-preview]")).toBeNull();

        // Step 3: Search bar corners & style update live search preview
        await act(async () => findButton(container, "Continue")!.click());
        expect(dialog.textContent).toContain("Set your canvas");
        await act(async () => findButton(container, "Sharp")!.click());
        expect(settings.get("search-bar-shape")).toBe("sharp");
        const searchPreview = container.querySelector<HTMLElement>("[data-onboarding-search-preview]")!;
        expect(searchPreview.className).toContain("rounded-lg");
    });

    it("writes first-time choices live to canonical settings and allows later Settings edits to completely overhaul them", async () => {
        const onFinish = vi.fn();
        await act(async () => {
            root.render(
              <>
                <Greeting />
                <OnboardingFlow isRetake={false} onFinish={onFinish} />
              </>
            );
        });

        // Step 1: Enter display name — updates Greeting live
        const nameInput = container.querySelector<HTMLInputElement>('input[placeholder="e.g. Alex"]')!;
        await act(async () => setInputValue(nameInput, "Maya"));
        expect(settings.get("username")).toBe("Maya");
        expect(container.querySelector("h1")?.textContent).toContain("Maya");

        // Step 2: Header style
        await act(async () => findButton(container, "Continue")!.click());
        expect(container.textContent).toContain("Style your header");
        await act(async () => findButton(container, "Greeting")!.click());
        expect(settings.get("settings-greeting-mode")).toBe("greeting");

        // Step 3: Accent + Alim Joldaspayev artwork + Search bar style
        await act(async () => findButton(container, "Continue")!.click());
        expect(container.textContent).toContain("Set your canvas");
        expect(container.textContent).toContain("Artwork by Alim Joldaspayev");

        const violetSwatch = container.querySelector<HTMLButtonElement>('button[aria-label="Violet"]')!;
        expect(violetSwatch).not.toBeNull();
        await act(async () => violetSwatch.click());
        expect(settings.get("accent")).toBe("violet");

        const amberArchwayTile = Array.from(container.querySelectorAll<HTMLButtonElement>("button")).find(
            (btn) => btn.textContent?.includes("Amber Archway")
        )!;
        expect(amberArchwayTile).toBeDefined();
        await act(async () => amberArchwayTile.click());
        expect(settings.get("bg-type")).toBe("curated");
        expect(settings.get("bg-curated-url")).toContain("imgbox.com");

        const shuffleBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Shuffle Alim Joldaspayev artwork"]')!;
        expect(shuffleBtn).not.toBeNull();
        const prevUrl = settings.get("bg-curated-url");
        await act(async () => shuffleBtn.click());
        expect(settings.get("bg-type")).toBe("curated");
        expect(settings.get("bg-curated-url")).toContain("imgbox.com");
        expect(settings.get("bg-curated-url")).not.toBe(prevUrl);

        const solidBtn = findButton(container, "Solid")!;
        await act(async () => solidBtn.click());
        expect(settings.get("search-bar-style")).toBe("solid");

        // Step 4: Default search engine + Starter shortcuts
        await act(async () => findButton(container, "Continue")!.click());
        expect(container.textContent).toContain("Search & quick launch");

        const radios = Array.from(container.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
        const ddgRadio = radios.find((el) => el.textContent?.includes("DuckDuckGo"))!;
        expect(ddgRadio).toBeDefined();
        await act(async () => ddgRadio.click());
        expect(settings.get("search-engine-id")).toBe("duckduckgo");

        // ArrowDown navigates to the next engine cleanly
        await act(async () => {
            ddgRadio.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
        });
        expect(settings.get("search-engine-id")).not.toBe("duckduckgo");
        // Switch back to DuckDuckGo for summary check
        await act(async () => ddgRadio.click());
        expect(settings.get("search-engine-id")).toBe("duckduckgo");

        // Pin GitHub & YouTube
        const githubChip = findButton(container, "GitHub")!;
        const youtubeChip = findButton(container, "YouTube")!;
        await act(async () => {
            githubChip.click();
            youtubeChip.click();
        });
        const savedLinks = settings.getValue("quicklinks");
        expect(savedLinks.map((l) => l.title)).toEqual(["GitHub", "YouTube"]);
        expect(settings.getValue("settings-quicklinks")).toBe(true);

        // Step 5: Weather & Mail
        await act(async () => findButton(container, "Continue")!.click());
        expect(container.textContent).toContain("Tune your corners");

        const weatherSwitch = container.querySelector<HTMLButtonElement>('button[aria-label="Toggle weather widget"]')!;
        await act(async () => weatherSwitch.click());
        expect(settings.get("settings-weather")).toBe("false");

        const protonBtn = findButton(container, "Proton")!;
        await act(async () => protonBtn.click());
        expect(settings.get("mail-service")).toBe("proton");

        // Step 6: Summary & Finish
        await act(async () => findButton(container, "Continue")!.click());
        expect(container.textContent).toContain("Ready to focus");
        expect(container.textContent).toContain("DuckDuckGo");
        expect(container.textContent).toContain("Violet");

        const finishBtn = findButton(container, "Get started")!;
        await act(async () => finishBtn.click());
        expect(onFinish).toHaveBeenCalledOnce();

        // Later changes in Settings completely overhaul onboarding choices
        settings.set("username", "Overhauled Name");
        settings.set("accent", "rose");
        settings.set("search-engine-id", "brave");
        settings.set("bg-type", "default");
        settings.set("settings-weather", "true");
        settings.set("mail-service", "fastmail");

        // Retaking onboarding reflects overhauled Settings and never reverts untouched keys
        const onRetakeFinish = vi.fn();
        await act(async () => {
            root.render(<OnboardingFlow isRetake={true} onFinish={onRetakeFinish} />);
        });
        expect(container.textContent).toContain("Atrium Setup");
        const retakeNameInput = container.querySelector<HTMLInputElement>('input[placeholder="e.g. Alex"]')!;
        expect(retakeNameInput.value).toBe("Overhauled Name");

        // Step all the way through without changing anything
        for (let i = 0; i < 5; i++) {
            await act(async () => findButton(container, "Continue")!.click());
        }
        expect(container.textContent).toContain("Brave");
        expect(container.textContent).toContain("Rose");
        await act(async () => findButton(container, "Done")!.click());
        expect(onRetakeFinish).toHaveBeenCalledOnce();

        // Verify all overhauled Settings remain intact
        expect(settings.get("username")).toBe("Overhauled Name");
        expect(settings.get("accent")).toBe("rose");
        expect(settings.get("search-engine-id")).toBe("brave");
        expect(settings.get("bg-type")).toBe("default");
        expect(settings.get("settings-weather")).toBe("true");
        expect(settings.get("mail-service")).toBe("fastmail");
    });

    it("preserves custom shortcuts and respects the 12-shortcut limit when toggling starter chips", async () => {
        const customLinks = Array.from({ length: 11 }, (_, i) => ({
            id: `custom-${i}`,
            title: `Custom ${i}`,
            url: `https://example-${i}.test`,
            iconType: "auto" as const,
        }));
        settings.setValue("quicklinks", customLinks);

        await act(async () => {
            root.render(<OnboardingFlow isRetake={true} onFinish={() => {}} />);
        });
        // Jump straight to Step 4 (Search) via progress rail
        const step4Btn = container.querySelector<HTMLButtonElement>('button[aria-label="Step 4: Search"]')!;
        await act(async () => step4Btn.click());

        const githubChip = findButton(container, "GitHub")!;
        const redditChip = findButton(container, "Reddit")!;
        expect(githubChip.disabled).toBe(false);
        expect(redditChip.disabled).toBe(false);

        // Pinning GitHub hits 12/12, disabling remaining unpinned starter chips
        await act(async () => githubChip.click());
        expect(settings.getValue("quicklinks")).toHaveLength(12);
        expect(settings.getValue("quicklinks")[0].title).toBe("Custom 0");
        expect(redditChip.disabled).toBe(true);

        // Unpinning GitHub removes only GitHub and preserves all 11 custom shortcuts
        await act(async () => githubChip.click());
        expect(settings.getValue("quicklinks")).toHaveLength(11);
        expect(settings.getValue("quicklinks").every((l) => l.title.startsWith("Custom "))).toBe(true);
    });

    it("reopens onboarding in retake mode from Settings SupportPane and closes on Escape", async () => {
        settings.setValue("onboarding-completed", true);
        expect(shouldAutoShowOnboarding()).toBe(false);

        await act(async () => {
            root.render(
              <>
                <SupportPane onNavigate={() => {}} />
                <OnboardingHost />
              </>
            );
        });

        expect(document.body.querySelector('[role="dialog"]')).toBeNull();

        const retakeBtn = findButton(container, "Retake Setup")!;
        expect(retakeBtn).toBeDefined();
        await act(async () => {
            retakeBtn.click();
            await new Promise((r) => setTimeout(r, 20));
        });

        const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
        expect(dialog).not.toBeNull();
        expect(dialog?.textContent).toContain("Atrium Setup");

        // Escape dismisses onboarding
        await act(async () => {
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        });
        expect(document.body.querySelector('[role="dialog"]')).toBeNull();

        // Programmatic openOnboarding also works
        await act(async () => {
            openOnboarding();
            await new Promise((r) => setTimeout(r, 20));
        });
        expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();
    });

    it("excludes onboarding-completed from backup exports and resets it on full settings reset", async () => {
        settings.setValue("onboarding-completed", true);
        const exported = getExportData();
        expect("onboarding-completed" in exported.settings).toBe(false);

        await settings.resetUserSettings();
        expect(settings.getValue("onboarding-completed")).toBe(false);
        expect(shouldAutoShowOnboarding()).toBe(true);
    });
});
