import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Quicklinks from "./Quicklinks";
import { settings } from "@/utils/settings";

const sampleLinks = [
    { id: "gh", title: "GitHub", url: "https://github.com" },
    { id: "docs", title: "Docs", url: "https://example.com/docs" },
];

describe("Quicklinks redesigned archetypes", () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        localStorage.clear();
        settings.set("settings-quicklinks", "true");
        settings.set("settings-quicklinks-labels", "true");
        settings.set("settings-quicklinks-keycaps", "true");
        settings.set("settings-quicklinks-add-button", "true");
        settings.set("settings-quicklinks-shape", "pill");
        settings.set("quicklinks", JSON.stringify(sampleLinks));
        container = document.createElement("div");
        document.body.appendChild(container);
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        localStorage.clear();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it.each(["pills", "dock", "grid"] as const)("renders %s without nested interactive elements inside anchors", async (style) => {
        settings.set("settings-quicklinks-style", style);
        await act(async () => root.render(<Quicklinks />));

        const anchors = Array.from(container.querySelectorAll("a"));
        expect(anchors).toHaveLength(2);
        for (const anchor of anchors) {
            expect(anchor.querySelector("button")).toBeNull();
        }
        expect(container.querySelector('button[aria-label="Edit GitHub"]')).not.toBeNull();
        expect(container.querySelector('button[aria-label="Add Link"]')).not.toBeNull();
    });

    it("renders Fluid Pills with whisper pill surface and inline keycap hints", async () => {
        settings.set("settings-quicklinks-style", "pills");
        await act(async () => root.render(<Quicklinks />));

        const pills = container.querySelectorAll("a.quicklink-pill");
        expect(pills).toHaveLength(2);
        expect(pills[0].textContent).toContain("GitHub");
        expect(pills[0].textContent).toContain("1");
    });

    it("renders Glass Shelf hugging its items with borderless slots and matching add button shape", async () => {
        settings.set("settings-quicklinks-style", "dock");
        settings.set("settings-quicklinks-shape", "sharp");
        await act(async () => root.render(<Quicklinks />));

        const shelf = container.querySelector(".quicklink-shelf");
        expect(shelf).not.toBeNull();
        expect(shelf!.className).toContain("w-fit");
        expect(shelf!.className).toContain("rounded-xl");

        const items = container.querySelectorAll("a.quicklink-shelf-item");
        expect(items).toHaveLength(2);
        expect(items[0].className).toContain("rounded-lg");

        const addButton = container.querySelector('button[aria-label="Add Link"]')!;
        expect(addButton.className).toContain("rounded-lg");
        expect(addButton.className).not.toContain("rounded-full");
    });

    it("renders Quiet Grid with borderless disc surface, visible keycaps, and protected labels", async () => {
        settings.set("settings-quicklinks-style", "grid");
        await act(async () => root.render(<Quicklinks />));

        const discs = container.querySelectorAll(".quicklink-tile-disc");
        expect(discs).toHaveLength(2);
        expect(discs[0].textContent).toContain("1");

        const labels = container.querySelectorAll(".quicklink-label");
        expect(labels.length).toBeGreaterThanOrEqual(2);
        expect(labels[0].textContent).toBe("GitHub");
    });

    it("omits empty Glass Shelf chrome when there are no shortcuts and Add button is hidden", async () => {
        settings.set("settings-quicklinks-style", "dock");
        settings.set("quicklinks", "[]");
        settings.set("settings-quicklinks-add-button", "false");
        await act(async () => root.render(<Quicklinks />));

        expect(container.querySelector(".quicklink-shelf")).toBeNull();
    });

    it("keeps the widget shortcut modal open with inline storage error when localStorage.setItem throws QuotaExceededError", async () => {
        // jsdom's HTMLDialogElement may lack showModal/close
        if (!HTMLDialogElement.prototype.showModal) {
            HTMLDialogElement.prototype.showModal = function () {
                this.setAttribute("open", "");
            };
        }
        if (!HTMLDialogElement.prototype.close) {
            HTMLDialogElement.prototype.close = function () {
                this.removeAttribute("open");
            };
        }
        await act(async () => root.render(<Quicklinks />));

        const editBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Edit GitHub"]')!;
        await act(async () => editBtn.click());

        const dialog = document.querySelector("dialog")!;
        expect(dialog).not.toBeNull();
        const nameInput = dialog.querySelector<HTMLInputElement>('input[placeholder="e.g. GitHub"]')!;
        const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        await act(async () => {
            setValue.call(nameInput, "GitHub Pro");
            nameInput.dispatchEvent(new Event("input", { bubbles: true }));
        });

        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new DOMException("Quota exceeded", "QuotaExceededError");
        });

        const saveBtn = Array.from(dialog.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Save")!;
        await act(async () => saveBtn.click());

        expect(document.querySelector("dialog")).not.toBeNull();
        expect(dialog.querySelector('[role="alert"]')?.textContent).toContain("Could not save shortcut");
        expect(nameInput.value).toBe("GitHub Pro");
        expect(settings.getValue("quicklinks")).toEqual(sampleLinks);
    });
});
