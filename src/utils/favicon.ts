/**
 * The tab favicon is rendered in its own document, so it cannot inherit
 * `var(--accent)` the way <AtriumLogo /> does inside the page. Instead the
 * resolved accent is baked into an SVG data URL and the <link rel="icon"> is
 * swapped whenever the accent changes, keeping the tab icon in sync with the
 * in-app logo.
 */

export const FAVICON_FALLBACK_ACCENT = "#7ca38e";

const PLATE_TOP = "#0b0e19";
const PLATE_BOTTOM = "#04050a";
const GLYPH_FILL = "#eef2f8";
const GLYPH_PATH = "M12 36V20c0-4.42 3.58-8 8-8h16c2.21 0 4 1.79 4 4s-1.79 4-4 4H22c-1.1 0-2 .9-2 2v14c0 2.21-1.79 4-4 4s-4-1.79-4-4Z";
const ACCENT_PATH = "M52 28v16c0 4.42-3.58 8-8 8H28c-2.21 0-4-1.79-4-4s1.79-4 4-4h14c1.1 0 2-.9 2-2V28c0-2.21 1.79-4 4-4s4 1.79 4 4Z";

const DYNAMIC_FAVICON_ATTR = "data-atrium-favicon";
const FAVICON_ACCENT_ATTR = "data-atrium-favicon-accent";

// Accepts hex, rgb()/hsl() and named colors while rejecting anything that
// could break out of the SVG attribute it is interpolated into.
const SAFE_COLOR = /^[a-zA-Z0-9#(),.%/ -]{1,64}$/;

export function sanitizeAccentColor(value: string | null | undefined): string {
    const color = (value ?? "").trim();
    return color && SAFE_COLOR.test(color) ? color : FAVICON_FALLBACK_ACCENT;
}

export function buildFaviconSvg(accent: string = FAVICON_FALLBACK_ACCENT): string {
    const color = sanitizeAccentColor(accent);
    return [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="Atrium">',
        `<defs><linearGradient id="atrium-favicon-plate" x1="0" y1="0" x2="0" y2="1">`,
        `<stop offset="0" stop-color="${PLATE_TOP}"/><stop offset="1" stop-color="${PLATE_BOTTOM}"/>`,
        "</linearGradient></defs>",
        '<rect width="64" height="64" rx="16" fill="url(#atrium-favicon-plate)"/>',
        `<path d="${GLYPH_PATH}" fill="${GLYPH_FILL}"/>`,
        `<path d="${ACCENT_PATH}" fill="${color}"/>`,
        "</svg>",
    ].join("");
}

export function faviconHref(accent: string = FAVICON_FALLBACK_ACCENT): string {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildFaviconSvg(accent))}`;
}

export function resolveAccentColor(root: HTMLElement | null = typeof document === "undefined" ? null : document.documentElement): string {
    if (!root || typeof window === "undefined")
        return FAVICON_FALLBACK_ACCENT;
    const computed = window.getComputedStyle(root).getPropertyValue("--accent");
    return sanitizeAccentColor(computed);
}

export function syncFavicon(accent?: string): void {
    if (typeof document === "undefined" || !document.head)
        return;
    const head = document.head;
    const color = sanitizeAccentColor(accent ?? resolveAccentColor());
    const current = head.querySelector<HTMLLinkElement>(`link[${DYNAMIC_FAVICON_ATTR}]`);
    if (current && current.getAttribute(FAVICON_ACCENT_ATTR) === color)
        return;
    // Drop the static .ico/.png fallbacks so the browser cannot prefer a
    // fixed-colour icon over the accent-aware one.
    head.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]').forEach((link) => {
        if (link !== current)
            link.remove();
    });
    // Browsers cache icon resources, so a fresh element is the reliable way
    // to make them re-read the data URL after an accent change.
    const link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/svg+xml";
    link.setAttribute("sizes", "any");
    link.setAttribute(DYNAMIC_FAVICON_ATTR, "");
    link.setAttribute(FAVICON_ACCENT_ATTR, color);
    link.href = faviconHref(color);
    current?.remove();
    head.appendChild(link);
}

/**
 * Keeps the favicon in sync with every accent write: presets, custom picks and
 * wallpaper-derived auto accents all funnel through the `data-accent`/`style`
 * attributes on <html>, so observing those covers all of them.
 */
export function installFaviconSync(): () => void {
    if (typeof document === "undefined" || typeof MutationObserver === "undefined")
        return () => { };
    syncFavicon();
    const observer = new MutationObserver(() => syncFavicon());
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-accent", "style"] });
    return () => observer.disconnect();
}
