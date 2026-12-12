import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BACKUP_FORMAT_VERSION, getExportData, importSettingsFromJson, resetAllSettings } from "./backup";
import { settings } from "./settings";
import { SETTINGS_SCHEMA, SYNC_KEYS } from "./settingsSchema";
import * as wallpaper from "./backgroundDb";
import { getEngines } from "@/config/searchEngines";

describe("backup and reset", () => {
    beforeEach(() => {
        localStorage.clear();
        vi.useFakeTimers();
        let lock = Promise.resolve();
        vi.stubGlobal("browser", { storage: {
            sync: { set: vi.fn(), remove: vi.fn() },
            onChanged: { addListener: vi.fn() },
        } });
        vi.stubGlobal("navigator", {
            locks: {
                request: (_name: string, run: () => Promise<void>) => {
                    const result = lock.then(run);
                    lock = result.catch(() => {});
                    return result;
                },
            },
        });
    });

    afterEach(() => {
        vi.clearAllTimers();
        vi.useRealTimers();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        localStorage.clear();
    });

    it("round-trips local-only preferences and excludes device sync consent and cached image data", async () => {
        settings.set("username", "Alex");
        settings.set("settings-greeting", "false");
        localStorage.setItem("atrium-settings-sync", "true");
        localStorage.setItem("atrium-bg-bing-cache", "derived");
        localStorage.setItem("atrium-bg-cycle-last", "123456789");
        const data = getExportData();
        expect(data.app).toBe("atrium");
        expect(data.settings).toEqual({ username: "Alex", "settings-greeting": "false" });

        localStorage.clear();
        expect(await importSettingsFromJson(JSON.stringify(data))).toMatchObject({ success: true, importedCount: 2 });
        expect(settings.getValue("settings-greeting")).toBe(false);
        expect(settings.isSyncEnabled()).toBe(false);
    });

    it("round-trips wallpaper cycle mode & order and rejects invalid cycle settings", async () => {
        settings.set("bg-cycle-mode", "daily");
        settings.set("bg-cycle-order", "shuffle");
        const exported = getExportData();
        expect(exported.settings["bg-cycle-mode"]).toBe("daily");
        expect(exported.settings["bg-cycle-order"]).toBe("shuffle");

        localStorage.clear();
        expect(await importSettingsFromJson(JSON.stringify(exported))).toMatchObject({ success: true, importedCount: 2 });
        expect(settings.getValue("bg-cycle-mode")).toBe("daily");
        expect(settings.getValue("bg-cycle-order")).toBe("shuffle");

        expect((await importSettingsFromJson('{"settings":{"bg-cycle-mode":"every-second"}}')).success).toBe(false);
        expect((await importSettingsFromJson('{"settings":{"bg-cycle-order":"reverse"}}')).success).toBe(false);
    });

    it("restores version 1 and legacy flat backups and ignores unknown keys and sync consent", async () => {
        const versionOne = { app: "atrium-tabs", version: "1.0.0", settings: {
            "atrium-username": "Imported", "temp-unit": "fahrenheit", "settings-sync": "true",
        } };
        expect(await importSettingsFromJson(JSON.stringify(versionOne))).toMatchObject({ success: true, importedCount: 2 });
        expect(await importSettingsFromJson('{"slate-settings-greeting":"false","unknown":"ignore"}'))
            .toMatchObject({ success: true, importedCount: 1 });
        expect(settings.get("username")).toBe("Imported");
        expect(settings.get("temp-unit")).toBe("fahrenheit");
        expect(settings.getValue("settings-greeting")).toBe(false);
        expect(settings.isSyncEnabled()).toBe(false);
    });

    it("rejects malformed payloads and reports storage write failures", async () => {
        expect((await importSettingsFromJson("not json")).success).toBe(false);
        expect((await importSettingsFromJson("[1, 2]")).success).toBe(false);
        vi.spyOn(settings, "set").mockReturnValue(false);
        expect(await importSettingsFromJson('{"username":"Alex"}')).toMatchObject({ success: false, importedCount: 0 });
    });

    it.each([
        ["null", "null"],
        ["object", '{"id":"one","title":"One","url":"https://example.com"}'],
        ["number", "42"],
        ["malformed JSON", "[not json"],
        ["null entry", '[null]'],
        ["missing title", '[{"id":"one","url":"https://example.com"}]'],
        ["invalid icon type", '[{"id":"one","title":"One","url":"https://example.com","iconType":"image"}]'],
        ["invalid custom icon", '[{"id":"one","title":"One","url":"https://example.com","customIcon":{}}]'],
        ["unsafe javascript URL", '[{"id":"one","title":"One","url":"javascript:alert(1)"}]'],
        ["unsafe data URL", '[{"id":"one","title":"One","url":"data:text/html,<script>"}]'],
    ])("rejects %s Quicklinks without importing any settings", async (_case, quicklinks) => {
        settings.set("username", "Existing");
        const set = vi.spyOn(settings, "set");
        const result = await importSettingsFromJson(JSON.stringify({ settings: {
            username: "Imported", quicklinks, "settings-greeting": "false",
        } }));

        expect(result).toMatchObject({ success: false, importedCount: 0, error: expect.stringContaining("Quicklinks") });
        expect(set).not.toHaveBeenCalled();
        expect(settings.get("username")).toBe("Existing");
        expect(settings.get("settings-greeting")).toBe("");
        expect(settings.get("quicklinks")).toBe("");
    });

    it("rejects dangerous URLs and invalid hex colors on backup import", async () => {
        expect((await importSettingsFromJson('{"settings":{"custom-mail-url":"javascript:alert(1)"}}')).success).toBe(false);
        expect((await importSettingsFromJson('{"settings":{"bg-url-link":"data:text/html,<script>"}}')).success).toBe(false);
        expect((await importSettingsFromJson('{"settings":{"custom-accent":"expression(alert(1))"}}')).success).toBe(false);
        expect((await importSettingsFromJson(JSON.stringify({
            settings: { "custom-engines": JSON.stringify([{ id: "bad", name: "Bad", url: "javascript:alert(1)", domain: "evil.test" }]) },
        }))).success).toBe(false);
        expect((await importSettingsFromJson(JSON.stringify({
            settings: { "custom-bangs": JSON.stringify([{ id: "bad", bang: "!x", name: "Bad", url: "vbscript:msgbox(1)", domain: "evil.test" }]) },
        }))).success).toBe(false);
    });

    it("sanitizes corrupted URLs, hex colors, and out-of-range numbers when reading schema values", () => {
        settings.set("custom-mail-url", "javascript:alert(1)");
        settings.set("bg-url-link", "data:text/html,<script>");
        settings.set("custom-accent", "expression(alert(1))");
        settings.set("bg-opacity", "999");
        settings.set("custom-engines", JSON.stringify([
            { id: "bad", name: "Bad", url: "javascript:alert(1)", domain: "evil.test" },
            { id: "good", name: "Kagi", url: "https://kagi.com/search?q=%s", domain: "kagi.com" },
        ]));
        settings.set("custom-bangs", JSON.stringify([
            { id: "bad-b", bang: "!x", name: "Bad", url: "vbscript:msgbox(1)", domain: "evil.test" },
        ]));

        expect(settings.getValue("custom-mail-url")).toBe("");
        expect(settings.getValue("bg-url-link")).toBe("");
        expect(settings.getValue("custom-accent")).toBe("#7ca38e");
        expect(settings.getValue("bg-opacity")).toBe(100);
        expect(settings.getValue("custom-engines")).toEqual([
            { id: "good", name: "Kagi", url: "https://kagi.com/search?q=%s", domain: "kagi.com" },
        ]);
        expect(settings.getValue("custom-bangs")).toEqual([]);
    });

    it("rejects a non-string recognized setting before writing another setting", async () => {
        const set = vi.spyOn(settings, "set");
        const result = await importSettingsFromJson(JSON.stringify({ settings: {
            username: "Imported", quicklinks: null,
        } }));

        expect(result).toMatchObject({ success: false, importedCount: 0, error: expect.stringContaining("Quicklinks") });
        expect(set).not.toHaveBeenCalled();
    });

    it("imports a valid Quicklinks backup with optional icon fields", async () => {
        const quicklinks = [
            { id: "one", title: "Example", url: "https://example.com" },
            { id: "two", title: "Search", url: "https://example.com/search", iconType: "text", customIcon: "SE" },
        ];
        const result = await importSettingsFromJson(JSON.stringify({ settings: {
            username: "Imported", quicklinks: JSON.stringify(quicklinks),
        } }));

        expect(result).toMatchObject({ success: true, importedCount: 2 });
        expect(settings.getValue("quicklinks")).toEqual(quicklinks);
        expect(settings.get("username")).toBe("Imported");
    });

    it("uses the default background with a warning if an imported upload is not available locally", async () => {
        vi.spyOn(wallpaper, "getBackgroundBlob").mockResolvedValue(null);
        expect(await importSettingsFromJson('{"settings":{"bg-type":"upload"}}')).toMatchObject({
            success: true, importedCount: 1, warning: expect.stringContaining("No local upload was available"),
        });
        expect(settings.get("bg-type")).toBe("default");
    });

    it("preserves the local image and only changes the active background when requested", async () => {
        const read = vi.spyOn(wallpaper, "getBackgroundBlob").mockResolvedValue(new Blob(["photo"]));
        const clear = vi.spyOn(wallpaper, "clearBackgroundBlob");
        settings.set("bg-type", "upload");
        await importSettingsFromJson('{"username":"Alex"}');
        expect(settings.get("bg-type")).toBe("upload");
        expect(read).not.toHaveBeenCalled();

        await importSettingsFromJson('{"bg-type":"bing"}');
        expect(settings.get("bg-type")).toBe("bing");
        expect(await importSettingsFromJson('{"bg-type":"upload"}')).toMatchObject({ success: true, warning: undefined });
        expect(settings.get("bg-type")).toBe("upload");
        expect(clear).not.toHaveBeenCalled();
    });

    async function freshSyncSettings() {
        vi.resetModules();
        const { settings: fresh } = await import("./settings");
        const { sync, onChanged } = (window as unknown as { browser: { storage: {
            sync: { set: ReturnType<typeof vi.fn>; remove: ReturnType<typeof vi.fn> };
            onChanged: { addListener: ReturnType<typeof vi.fn> };
        } } }).browser.storage;
        return { fresh, sync, onChanged };
    }

    it("resets all schema keys and both prefixes with sync off, preserving unrelated data", async () => {
        const { fresh, sync } = await freshSyncSettings();
        for (const key of Object.keys(SETTINGS_SCHEMA)) {
            localStorage.setItem(`atrium-${key}`, "value");
            localStorage.setItem(`slate-${key}`, "old");
        }
        localStorage.setItem("atrium-settings-sync", "false");
        localStorage.setItem("other-app", "keep");
        await fresh.resetUserSettings();

        expect(localStorage.length).toBe(1);
        expect(localStorage.getItem("other-app")).toBe("keep");
        expect(fresh.isSyncEnabled()).toBe(false);
        expect(sync.remove).not.toHaveBeenCalled();
    });

    it("waits for a write in flight, removes only sync keys, then disables sync and drops stale queued writes", async () => {
        const { fresh, sync, onChanged } = await freshSyncSettings();
        let completeWrite!: () => void;
        let completeRemoval!: () => void;
        fresh.startExternalSyncObserver();
        const applySyncChange = onChanged.addListener.mock.calls[0][0];
        sync.set.mockImplementation(() => new Promise<void>((resolve) => { completeWrite = resolve; }));
        sync.remove.mockImplementation(() => new Promise<void>((resolve) => { completeRemoval = resolve; }));
        fresh.setValue("settings-sync", true);
        fresh.set("username", "Alex");
        await vi.advanceTimersByTimeAsync(400);
        expect(sync.set).toHaveBeenCalledWith({ "atrium-username": "Alex" });

        fresh.set("accent", "cyan");
        const reset = fresh.resetUserSettings();
        expect(sync.remove).not.toHaveBeenCalled();
        completeWrite();
        // Let the debounced accent write queue behind the reset lock.
        await vi.advanceTimersByTimeAsync(400);
        expect(sync.remove).toHaveBeenCalledOnce();
        expect(sync.remove).toHaveBeenCalledWith([...SYNC_KEYS].flatMap((key) => [`atrium-${key}`, `slate-${key}`]));
        expect(fresh.isSyncEnabled()).toBe(true);
        applySyncChange({ "atrium-settings-glow": { newValue: "false" } }, "sync");
        completeRemoval();
        await reset;
        await vi.advanceTimersByTimeAsync(400);
        expect(fresh.isSyncEnabled()).toBe(false);
        expect(fresh.get("username")).toBe("");
        expect(fresh.get("settings-glow")).toBe("");
        expect(sync.set).toHaveBeenCalledOnce();
    });

    it("keeps local settings and sync enabled when the browser rejects sync removal", async () => {
        const { fresh, sync } = await freshSyncSettings();
        sync.remove.mockRejectedValue(new Error("Sync unavailable"));
        localStorage.setItem("atrium-settings-sync", "true");
        localStorage.setItem("atrium-username", "Alex");

        await expect(fresh.resetUserSettings()).rejects.toThrow("Could not remove settings from browser sync");
        expect(fresh.isSyncEnabled()).toBe(true);
        expect(fresh.get("username")).toBe("Alex");
    });

    it("reports IndexedDB cleanup failure after resetting settings and permits a retry", async () => {
        const clear = vi.spyOn(wallpaper, "clearBackgroundBlob").mockRejectedValueOnce(new Error("IndexedDB blocked")).mockResolvedValueOnce();
        settings.set("settings-greeting", "false");
        await expect(resetAllSettings()).rejects.toThrow("could not remove the uploaded wallpaper");
        expect(settings.get("settings-greeting")).toBe("");
        await expect(resetAllSettings()).resolves.toBeUndefined();
        expect(clear).toHaveBeenCalledTimes(2);
    });

    it("restores unset values from full-snapshot v2 backups and clears post-export changes while keeping legacy merge behavior", async () => {
        settings.set("username", "Alex");
        const exported = getExportData();
        expect(exported.formatVersion).toBe(BACKUP_FORMAT_VERSION);
        expect(exported.unset).toContain("deleted-engines");
        expect(exported.unset).toContain("accent");

        settings.set("deleted-engines", JSON.stringify(["brave"]));
        settings.set("accent", "cyan");
        expect(getEngines().some((e) => e.id === "brave")).toBe(false);

        const result = await importSettingsFromJson(JSON.stringify(exported));
        expect(result.success).toBe(true);
        expect(settings.get("deleted-engines")).toBe("");
        expect(settings.get("accent")).toBe("");
        expect(settings.get("username")).toBe("Alex");
        expect(getEngines().some((e) => e.id === "brave")).toBe(true);

        // Partial/legacy merge backup must keep existing values for omitted keys.
        settings.set("accent", "violet");
        const partialResult = await importSettingsFromJson(JSON.stringify({ username: "Sam" }));
        expect(partialResult).toMatchObject({ success: true, importedCount: 1 });
        expect(settings.get("username")).toBe("Sam");
        expect(settings.get("accent")).toBe("violet");
    });

    it("validates every recognized setting before writing anything, including mail-style, weather-manual-location, duplicate/excess quicklinks, and non-string values", async () => {
        settings.set("username", "KeepMe");
        const setSpy = vi.spyOn(settings, "set");

        const combinedBad = await importSettingsFromJson(JSON.stringify({
            settings: {
                username: "ShouldNotWrite",
                "mail-style": "bogus",
                "weather-manual-location": "{",
                quicklinks: JSON.stringify([
                    { id: "dup", title: "One", url: "https://one.example" },
                    { id: "dup", title: "Two", url: "https://two.example" },
                ]),
            },
        }));
        expect(combinedBad).toMatchObject({ success: false, importedCount: 0 });
        expect(combinedBad.error).toBeTruthy();
        expect(setSpy).not.toHaveBeenCalled();
        expect(settings.get("username")).toBe("KeepMe");

        const cases: Array<Record<string, unknown>> = [
            { username: "NoWrite", "mail-style": "bogus" },
            { username: "NoWrite", "weather-manual-location": "{" },
            {
                username: "NoWrite",
                quicklinks: JSON.stringify([
                    { id: "dup", title: "One", url: "https://one.example" },
                    { id: "dup", title: "Two", url: "https://two.example" },
                ]),
            },
            {
                username: "NoWrite",
                quicklinks: JSON.stringify(Array.from({ length: 13 }, (_, i) => ({
                    id: `id-${i}`,
                    title: `Link ${i}`,
                    url: `https://example.com/${i}`,
                }))),
            },
            { username: 123 },
            { "settings-glow": true },
            { "bg-opacity": "5" },
        ];
        for (const badSettings of cases) {
            setSpy.mockClear();
            const res = await importSettingsFromJson(JSON.stringify({ settings: badSettings }));
            expect(res).toMatchObject({ success: false, importedCount: 0 });
            expect(res.error).toBeTruthy();
            expect(setSpy).not.toHaveBeenCalled();
        }

        const validPartial = await importSettingsFromJson(JSON.stringify({
            settings: {
                "mail-style": "glass",
                "weather-manual-location": JSON.stringify({ name: "Zurich, Switzerland", lat: 47.37, lon: 8.54 }),
            },
        }));
        expect(validPartial).toMatchObject({ success: true, importedCount: 2 });
        expect(settings.getValue("mail-style")).toBe("glass");
        expect(settings.getValue("weather-manual-location")).toEqual({ name: "Zurich, Switzerland", lat: 47.37, lon: 8.54 });
    });
});
