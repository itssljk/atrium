import { beforeEach, describe, expect, it } from "vitest";
import {
    FAVICON_FALLBACK_ACCENT,
    buildFaviconSvg,
    faviconHref,
    installFaviconSync,
    resolveAccentColor,
    syncFavicon,
} from "./favicon";

const STATIC_ICONS = [
    '<link rel="icon" type="image/svg+xml" href="/favicon.svg">',
    '<link rel="icon" type="image/x-icon" href="/favicon.ico">',
    '<link rel="icon" type="image/png" sizes="32x32" href="/icon-32.png">',
    '<link rel="apple-touch-icon" href="/icon-128.png">',
].join("");

const iconLinks = () => Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]'));
const svgOf = (link: HTMLLinkElement) => decodeURIComponent((link.getAttribute("href") ?? "").split(",")[1] ?? "");

beforeEach(() => {
    document.head.innerHTML = STATIC_ICONS;
    document.documentElement.removeAttribute("style");
    document.documentElement.removeAttribute("data-accent");
});

describe("buildFaviconSvg", () => {
    it("bakes the accent into the logo mark while keeping the plate fixed", () => {
        const svg = buildFaviconSvg("#A78BFA");
        expect(svg).toContain('fill="#A78BFA"');
        expect(svg).toContain('fill="#eef2f8"');
        expect(svg).toContain("atrium-favicon-plate");
    });

    it("falls back to sage for missing or unsafe values", () => {
        expect(buildFaviconSvg("")).toContain(`fill="${FAVICON_FALLBACK_ACCENT}"`);
        expect(buildFaviconSvg('red" onload="alert(1)')).toContain(`fill="${FAVICON_FALLBACK_ACCENT}"`);
    });
});

describe("faviconHref", () => {
    it("returns an encoded svg data url", () => {
        const href = faviconHref("#22D3EE");
        expect(href.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
        expect(href).not.toContain("<svg");
        expect(decodeURIComponent(href.split(",")[1])).toContain('fill="#22D3EE"');
    });
});

describe("syncFavicon", () => {
    it("replaces the fixed icons with a single accent-aware icon", () => {
        syncFavicon("#FB7185");
        const links = iconLinks();
        expect(links).toHaveLength(1);
        expect(links[0].getAttribute("type")).toBe("image/svg+xml");
        expect(links[0].getAttribute("sizes")).toBe("any");
        expect(svgOf(links[0])).toContain('fill="#FB7185"');
        expect(document.head.querySelector('link[rel="apple-touch-icon"]')).not.toBeNull();
    });

    it("recreates the link only when the accent actually changes", () => {
        syncFavicon("#FB7185");
        const first = iconLinks()[0];
        syncFavicon("#FB7185");
        expect(iconLinks()[0]).toBe(first);

        syncFavicon("#22D3EE");
        const second = iconLinks()[0];
        expect(second).not.toBe(first);
        expect(iconLinks()).toHaveLength(1);
        expect(svgOf(second)).toContain('fill="#22D3EE"');
    });

    it("resolves the accent from the document when none is passed", () => {
        document.documentElement.style.setProperty("--accent", "#FBBF24");
        syncFavicon();
        expect(svgOf(iconLinks()[0])).toContain('fill="#FBBF24"');
    });
});

describe("resolveAccentColor", () => {
    it("falls back to sage when no accent is resolved", () => {
        expect(resolveAccentColor()).toBe(FAVICON_FALLBACK_ACCENT);
    });
});

describe("installFaviconSync", () => {
    it("follows accent attribute writes on the root element", async () => {
        document.documentElement.style.setProperty("--accent", "#22D3EE");
        const stop = installFaviconSync();
        expect(svgOf(iconLinks()[0])).toContain('fill="#22D3EE"');

        document.documentElement.style.setProperty("--accent", "#FB7185");
        document.documentElement.setAttribute("data-accent", "rose");
        await new Promise((resolve) => setTimeout(resolve, 0));

        expect(svgOf(iconLinks()[0])).toContain('fill="#FB7185"');
        stop();
    });
});
