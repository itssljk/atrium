import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import QuicklinksPane from "./QuicklinksPane";
import { settings } from "@/utils/settings";
import { useQuicklinksManager } from "@/utils/useQuicklinksManager";

const longTitle = "A very long shortcut title from an existing backup";
const initialShortcuts = [
    { id: "long", title: longTitle, url: "https://example.com/long" },
    { id: "docs", title: "Docs", url: "https://example.com/docs" },
];

function ShortcutSettings() {
    const quicklinksManager = useQuicklinksManager();
    return <QuicklinksPane quicklinksManager={quicklinksManager}/>;
}

describe("Quicklinks settings editor", () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(async () => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        localStorage.clear();
        settings.set("quicklinks", JSON.stringify(initialShortcuts));
        container = document.createElement("div");
        document.body.appendChild(container);
        root = createRoot(container);
        await act(async () => root.render(<ShortcutSettings />));
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        localStorage.clear();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    function button(name: string) {
        return Array.from(container.querySelectorAll("button"))
            .find((button) => (button.getAttribute("aria-label") ?? button.textContent?.trim()) === name)!;
    }

    function field(name: string) {
        const label = Array.from(container.querySelectorAll("label"))
            .find((label) => label.textContent?.trim() === name);
        return label?.control as HTMLInputElement;
    }

    async function fill(input: HTMLInputElement, value: string) {
        const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        await act(async () => {
            setValue.call(input, value);
            input.dispatchEvent(new Event("input", { bubbles: true }));
        });
    }

    it("adds and edits a shortcut through labeled fields and restores focus to the opener", async () => {
        await act(async () => button("Add Link").click());
        expect(document.activeElement?.textContent).toBe("Add Shortcut");
        await fill(field("Name"), "Work");
        await fill(field("URL"), "example.com/work");
        await act(async () => button("Badge").click());
        expect(button("Badge").getAttribute("aria-pressed")).toBe("true");
        await fill(field("Badge (1-2 chars)"), "WK");
        await act(async () => button("Save").click());
        expect(document.activeElement).toBe(button("Add Link"));
        expect(JSON.parse(settings.get("quicklinks")).at(-1)).toMatchObject({
            title: "Work", url: "https://example.com/work", iconType: "text", customIcon: "WK",
        });

        await act(async () => button("Edit Work").click());
        expect(document.activeElement?.textContent).toBe("Edit Shortcut");
        expect(field("Badge (1-2 chars)").value).toBe("WK");
        await fill(field("Name"), "Work links");
        await act(async () => button("Save").click());
        expect(document.activeElement).toBe(button("Edit Work links"));
        expect(JSON.parse(settings.get("quicklinks")).at(-1)?.title).toBe("Work links");
    });

    it("provides named independent actions for long titles and enforces reorder boundaries", async () => {
        expect(button(`Move ${longTitle} up`).disabled).toBe(true);
        expect(button(`Move ${longTitle} down`).disabled).toBe(false);
        expect(button("Move Docs down").disabled).toBe(true);
        expect(button(`Edit ${longTitle}`)).toBeDefined();

        await act(async () => button(`Move ${longTitle} down`).click());
        expect(button(`Move ${longTitle} down`).disabled).toBe(true);
        expect(JSON.parse(settings.get("quicklinks"))).toEqual(initialShortcuts.toReversed());
        await act(async () => button("Delete Docs").click());
        expect(button("Edit Docs")).toBeUndefined();
        expect(JSON.parse(settings.get("quicklinks"))).toEqual([initialShortcuts[0]]);
    });

    it("updates shortcuts style via element preview cards", async () => {
        const styleSection = container.querySelector('[data-anchor="quicklinks-style"]')!;
        const styleButtons = Array.from(styleSection.querySelectorAll("button"));
        const pillsBtn = styleButtons.find((btn) => btn.textContent?.includes("Fluid Pills"))!;
        const dockBtn = styleButtons.find((btn) => btn.textContent?.includes("Glass Shelf"))!;
        const gridBtn = styleButtons.find((btn) => btn.textContent?.includes("Quiet Grid"))!;

        expect(pillsBtn.getAttribute("aria-pressed")).toBe("true");
        await act(async () => dockBtn.click());
        expect(dockBtn.getAttribute("aria-pressed")).toBe("true");
        expect(pillsBtn.getAttribute("aria-pressed")).toBe("false");
        expect(settings.getValue("settings-quicklinks-style")).toBe("dock");

        await act(async () => gridBtn.click());
        expect(gridBtn.getAttribute("aria-pressed")).toBe("true");
        expect(settings.getValue("settings-quicklinks-style")).toBe("grid");
    });

    it("preserves shortcuts added in two un-reloaded tabs and syncs via storage events", async () => {
        const container2 = document.createElement("div");
        document.body.appendChild(container2);
        const root2 = createRoot(container2);
        await act(async () => root2.render(<ShortcutSettings />));

        const buttonIn = (el: HTMLElement, name: string) => Array.from(el.querySelectorAll("button"))
            .find((b) => (b.getAttribute("aria-label") ?? b.textContent?.trim()) === name)!;
        const fieldIn = (el: HTMLElement, name: string) => Array.from(el.querySelectorAll("label"))
            .find((l) => l.textContent?.trim() === name)?.control as HTMLInputElement;

        // Tab 1 adds Alpha
        await act(async () => buttonIn(container, "Add Link").click());
        await fill(fieldIn(container, "Name"), "Alpha");
        await fill(fieldIn(container, "URL"), "https://alpha.example");
        await act(async () => buttonIn(container, "Save").click());

        // Tab 2 (without reloading or receiving storage event yet) adds Beta
        await act(async () => buttonIn(container2, "Add Link").click());
        await fill(fieldIn(container2, "Name"), "Beta");
        await fill(fieldIn(container2, "URL"), "https://beta.example");
        await act(async () => buttonIn(container2, "Save").click());

        // Simulate storage event reaching Tab 1 without reload
        await act(async () => {
            window.dispatchEvent(new StorageEvent("storage", {
                key: "atrium-quicklinks",
                newValue: localStorage.getItem("atrium-quicklinks"),
            }));
            await Promise.resolve();
        });
        expect(container.textContent).toContain("Alpha");
        expect(container.textContent).toContain("Beta");

        // Reload both tabs and verify both shortcuts survive
        act(() => {
            root.unmount();
            root2.unmount();
        });
        root = createRoot(container);
        const reloadedRoot2 = createRoot(container2);
        await act(async () => {
            root.render(<ShortcutSettings />);
            reloadedRoot2.render(<ShortcutSettings />);
        });

        expect(container.textContent).toContain("Alpha");
        expect(container.textContent).toContain("Beta");
        expect(container2.textContent).toContain("Alpha");
        expect(container2.textContent).toContain("Beta");

        act(() => reloadedRoot2.unmount());
        container2.remove();
    });

    it("keeps shortcut editor open with an inline storage error when localStorage.setItem throws QuotaExceededError", async () => {
        await act(async () => button("Edit Docs").click());
        await fill(field("Name"), "Docs Updated");

        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new DOMException("Quota exceeded", "QuotaExceededError");
        });

        await act(async () => button("Save").click());

        const alert = container.querySelector('[role="alert"]');
        expect(alert?.textContent).toContain("Could not save shortcut");
        expect(field("Name").value).toBe("Docs Updated");
        expect(field("URL").value).toBe("https://example.com/docs");
        expect(settings.getValue("quicklinks")).toEqual(initialShortcuts);
    });
});
