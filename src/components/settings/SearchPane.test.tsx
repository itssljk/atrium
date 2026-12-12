import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SearchPane from "./SearchPane";
import SearchBar from "@/components/widgets/SearchBar";
import { settings } from "@/utils/settings";
import { useSearchManager } from "@/utils/useSearchManager";

function SearchControls() {
    const search = useSearchManager();
    return <><SearchBar /><SearchPane search={search} drawerOpen /></>;
}

describe("search provider selection", () => {
    let container: HTMLDivElement;
    let root: Root;
    let group: HTMLElement;

    beforeEach(async () => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        localStorage.clear();
        settings.set("search-engine-id", "google");
        settings.set("settings-search-autofocus", "false");
        container = document.createElement("div");
        document.body.appendChild(container);
        root = createRoot(container);
        await act(async () => root.render(<SearchControls />));
        group = container.querySelector<HTMLElement>('[role="radiogroup"]')!;
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        localStorage.clear();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    function radio(name: string) {
        return group.querySelector<HTMLInputElement>(`input[type="radio"][aria-label="${name}"]`)!;
    }

    it("exposes a named native radio group and updates the home search provider on selection", async () => {
        expect(document.getElementById(group.getAttribute("aria-labelledby")!)?.textContent)
            .toBe("Search Provider");
        const google = radio("Google");
        const duckDuckGo = radio("DuckDuckGo");
        expect(google.name).toBe(duckDuckGo.name);
        expect(google.checked).toBe(true);
        expect(duckDuckGo.checked).toBe(false);
        expect(document.getElementById(duckDuckGo.getAttribute("aria-describedby")!)?.getAttribute("aria-label"))
            .toBe("Privacy: Zero Tracking");

        duckDuckGo.focus();
        expect(document.activeElement).toBe(duckDuckGo);
        await act(async () => duckDuckGo.click());
        expect(duckDuckGo.checked).toBe(true);
        expect(google.checked).toBe(false);
        expect(settings.get("search-engine-id")).toBe("duckduckgo");
        expect(container.querySelector('input[inputmode="search"]')?.getAttribute("placeholder")).toBe("Search DuckDuckGo...");
    });

    it("deletes an unselected engine independently and restores focus to the selected radio", async () => {
        const google = radio("Google");
        const deleteBrave = group.querySelector<HTMLButtonElement>('button[aria-label="Delete Brave Search"]')!;
        expect(deleteBrave.closest("label")).toBeNull();
        expect(group.querySelector('button[aria-label="Delete Google"]')).toBeNull();

        deleteBrave.focus();
        await act(async () => deleteBrave.click());
        expect(radio("Brave Search")).toBeNull();
        expect(google.checked).toBe(true);
        expect(settings.get("search-engine-id")).toBe("google");
        expect(document.activeElement).toBe(google);
    });

    it("validates custom engine input inline and closes modal on Escape with focus restoration", async () => {
        const addBtn = Array.from(container.querySelectorAll("button")).find((b) => b.textContent?.includes("Add Engine"))!;
        addBtn.focus();
        await act(async () => addBtn.click());

        const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
        expect(dialog).not.toBeNull();
        const inputs = dialog.querySelectorAll<HTMLInputElement>("input");
        const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        await act(async () => {
            setValue.call(inputs[0], "Bad Engine");
            inputs[0].dispatchEvent(new Event("input", { bubbles: true }));
            setValue.call(inputs[1], "javascript:alert(1)");
            inputs[1].dispatchEvent(new Event("input", { bubbles: true }));
        });
        const saveBtn = Array.from(dialog.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Save Engine")!;
        await act(async () => saveBtn.click());
        expect(dialog.querySelector('[role="alert"]')?.textContent).toContain("valid http:// or https://");

        await act(async () => {
            window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        });
        expect(document.querySelector('[role="dialog"]')).toBeNull();
        expect(document.activeElement).toBe(addBtn);
    });

    it("integrates custom engines into the unified provider radio group for selection and editing", async () => {
        const addBtn = Array.from(container.querySelectorAll("button")).find((b) => b.textContent?.includes("Add Engine"))!;
        await act(async () => addBtn.click());

        const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
        const inputs = dialog.querySelectorAll<HTMLInputElement>("input");
        const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        await act(async () => {
            setValue.call(inputs[0], "Kagi");
            inputs[0].dispatchEvent(new Event("input", { bubbles: true }));
            setValue.call(inputs[1], "https://kagi.com/search?q=%s");
            inputs[1].dispatchEvent(new Event("input", { bubbles: true }));
        });
        const saveBtn = Array.from(dialog.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Save Engine")!;
        await act(async () => saveBtn.click());
        expect(document.querySelector('[role="dialog"]')).toBeNull();

        const kagiRadio = radio("Kagi");
        expect(kagiRadio).not.toBeNull();
        await act(async () => kagiRadio.click());
        expect(kagiRadio.checked).toBe(true);
        expect(container.querySelector('input[inputmode="search"]')?.getAttribute("placeholder")).toBe("Search Kagi...");
        expect(group.querySelector('button[aria-label="Edit Kagi"]')).not.toBeNull();
        expect(group.querySelector('button[aria-label="Delete Kagi"]')).toBeNull();
    });

    it("keeps custom engine and custom bang editors open with inline storage error on QuotaExceededError", async () => {
        const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

        // 1. Create a custom engine while storage works
        const addEngineBtn = Array.from(container.querySelectorAll("button")).find((b) => b.textContent?.includes("Add Engine"))!;
        await act(async () => addEngineBtn.click());
        let dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
        let inputs = dialog.querySelectorAll<HTMLInputElement>("input");
        await act(async () => {
            setValue.call(inputs[0], "Kagi");
            inputs[0].dispatchEvent(new Event("input", { bubbles: true }));
            setValue.call(inputs[1], "https://kagi.com/search?q=%s");
            inputs[1].dispatchEvent(new Event("input", { bubbles: true }));
        });
        await act(async () => {
            Array.from(dialog.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Save Engine")!.click();
        });
        expect(document.querySelector('[role="dialog"]')).toBeNull();

        // 2. Create a custom bang while storage works
        const addBangBtn = Array.from(container.querySelectorAll("button")).find((b) => b.textContent?.includes("Add Bang"))!;
        await act(async () => addBangBtn.click());
        dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
        inputs = dialog.querySelectorAll<HTMLInputElement>("input");
        await act(async () => {
            setValue.call(inputs[0], "!mb");
            inputs[0].dispatchEvent(new Event("input", { bubbles: true }));
            setValue.call(inputs[1], "MyBang");
            inputs[1].dispatchEvent(new Event("input", { bubbles: true }));
            setValue.call(inputs[2], "https://mybang.example/search?q=%s");
            inputs[2].dispatchEvent(new Event("input", { bubbles: true }));
        });
        await act(async () => {
            Array.from(dialog.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Save Shortcut")!.click();
        });
        expect(document.querySelector('[role="dialog"]')).toBeNull();

        // 3. Mock QuotaExceededError and edit custom engine
        const setItemSpy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new DOMException("Quota exceeded", "QuotaExceededError");
        });

        await act(async () => group.querySelector<HTMLButtonElement>('button[aria-label="Edit Kagi"]')!.click());
        dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
        inputs = dialog.querySelectorAll<HTMLInputElement>("input");
        await act(async () => {
            setValue.call(inputs[0], "Kagi Pro");
            inputs[0].dispatchEvent(new Event("input", { bubbles: true }));
        });
        await act(async () => {
            Array.from(dialog.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Save Engine")!.click();
        });
        expect(document.querySelector('[role="dialog"]')).not.toBeNull();
        expect(dialog.querySelector('[role="alert"]')?.textContent).toContain("Could not save custom search engine");
        expect(inputs[0].value).toBe("Kagi Pro");
        expect(settings.getValue("custom-engines").map((e) => e.name)).toEqual(["Kagi"]);

        // Close engine modal before testing custom bang edit
        await act(async () => {
            Array.from(dialog.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Cancel")!.click();
        });

        // 4. Edit custom bang under QuotaExceededError
        await act(async () => container.querySelector<HTMLButtonElement>('button[aria-label="Edit MyBang"]')!.click());
        dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
        inputs = dialog.querySelectorAll<HTMLInputElement>("input");
        await act(async () => {
            setValue.call(inputs[1], "MyBang Pro");
            inputs[1].dispatchEvent(new Event("input", { bubbles: true }));
        });
        await act(async () => {
            Array.from(dialog.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Save Shortcut")!.click();
        });
        expect(document.querySelector('[role="dialog"]')).not.toBeNull();
        expect(dialog.querySelector('[role="alert"]')?.textContent).toContain("Could not save custom bang");
        expect(inputs[1].value).toBe("MyBang Pro");
        expect(settings.getValue("custom-bangs").map((b) => b.name)).toEqual(["MyBang"]);

        setItemSpy.mockRestore();
    });
});
