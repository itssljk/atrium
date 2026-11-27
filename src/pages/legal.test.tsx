import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PrivacyPage from "./PrivacyPage";
import TermsPage from "./TermsPage";
import TrademarksPage from "./TrademarksPage";

describe("legal pages", () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        localStorage.clear();
        sessionStorage.clear();
        window.history.replaceState({}, "", "/");
        container = document.createElement("div");
        document.body.appendChild(container);
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        localStorage.clear();
        sessionStorage.clear();
        vi.unstubAllGlobals();
    });

    it.each([
        ["Privacy Policy", PrivacyPage, 7, "Core Privacy Architecture", "The short version"],
        ["Terms of Service", TermsPage, 8, "Open Source Application Terms", "The short version"],
        ["Trademarks & Branding", TrademarksPage, 6, "Code is MIT; the Brand is Not", "The short version"],
    ] as const)("%s uses Atrium branding and toggles between Full Legal and Plain English", async (heading, Page, sectionCount, fullCallout, plainCallout) => {
        await act(async () => root.render(<Page />));

        expect(container.querySelector("h1")?.textContent).toBe(heading);
        expect(container.textContent).not.toMatch(/Atrium Tabs/i);
        expect(container.querySelectorAll("main section")).toHaveLength(sectionCount);
        expect(container.textContent).toContain(fullCallout);

        const fullBtn = Array.from(container.querySelectorAll("button")).find((b) => b.textContent?.includes("Full Legal"))!;
        const plainBtn = Array.from(container.querySelectorAll("button")).find((b) => b.textContent?.includes("Plain English"))!;
        expect(fullBtn.getAttribute("aria-pressed")).toBe("true");
        expect(plainBtn.getAttribute("aria-pressed")).toBe("false");

        await act(async () => {
            plainBtn.click();
        });

        expect(fullBtn.getAttribute("aria-pressed")).toBe("false");
        expect(plainBtn.getAttribute("aria-pressed")).toBe("true");
        expect(container.querySelectorAll("main section")).toHaveLength(sectionCount);
        expect(container.textContent).toContain(plainCallout);
        expect(sessionStorage.getItem("atrium-legal-reading-mode")).toBe("plain");
    });

    it("honors ?mode=plain URL query parameter on initial load", async () => {
        window.history.replaceState({}, "", "/privacy.html?mode=plain");
        await act(async () => root.render(<PrivacyPage />));

        const plainBtn = Array.from(container.querySelectorAll("button")).find((b) => b.textContent?.includes("Plain English"))!;
        expect(plainBtn.getAttribute("aria-pressed")).toBe("true");
        expect(container.textContent).toContain("The short version");
    });
});
