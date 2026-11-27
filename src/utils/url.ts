const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/;
const EXPLICIT_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
const DANGEROUS_COMPACT_SCHEME_RE = /^(?:javascript|data|vbscript|file):/i;
const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export interface SanitizeUrlOptions {
    allowHash?: boolean;
    allowRelative?: boolean;
    allowMailto?: boolean;
    allowBlob?: boolean;
    defaultHttps?: boolean;
}

export function sanitizeUrl(raw: string, opts: SanitizeUrlOptions = {}): string | null {
    if (typeof raw !== "string")
        return null;
    const trimmed = raw.trim();
    if (!trimmed || CONTROL_CHARS_RE.test(trimmed))
        return null;

    const compact = trimmed.replace(/\s+/g, "");
    if (DANGEROUS_COMPACT_SCHEME_RE.test(compact))
        return null;

    if (opts.allowHash && trimmed.startsWith("#"))
        return trimmed;

    if (opts.allowRelative && trimmed.startsWith("/") && !trimmed.startsWith("//"))
        return trimmed;

    if (opts.allowMailto && /^mailto:/i.test(trimmed)) {
        try {
            const parsed = new URL(trimmed);
            if (parsed.protocol === "mailto:" && (parsed.pathname.trim().length > 0 || parsed.search.length > 0)) {
                return trimmed;
            }
        }
        catch {
            return null;
        }
        return null;
    }

    if (opts.allowBlob && /^blob:/i.test(trimmed)) {
        try {
            const parsed = new URL(trimmed);
            return parsed.protocol === "blob:" ? parsed.href : null;
        }
        catch {
            return null;
        }
    }

    let candidate = trimmed;
    if (EXPLICIT_SCHEME_RE.test(trimmed)) {
        if (!/^https?:/i.test(trimmed))
            return null;
    }
    else {
        if (trimmed.startsWith("//") || !opts.defaultHttps)
            return null;
        candidate = `https://${trimmed}`;
    }

    try {
        const parsed = new URL(candidate);
        if ((parsed.protocol === "http:" || parsed.protocol === "https:") && parsed.hostname.length > 0) {
            return candidate;
        }
        return null;
    }
    catch {
        return null;
    }
}

export function sanitizeHttpUrl(raw: string, defaultHttps = false): string | null {
    return sanitizeUrl(raw, { defaultHttps });
}

export function sanitizeCssUrl(raw: string): string | null {
    const valid = sanitizeUrl(raw, { allowBlob: true, allowRelative: true });
    if (!valid || valid.includes("\\"))
        return null;
    return valid.replace(/["'()]/g, (ch) => encodeURIComponent(ch));
}

export function sanitizeHexColor(raw: string, fallback: string): string {
    if (typeof raw !== "string")
        return fallback;
    const trimmed = raw.trim();
    return HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

export function isValidHexColor(raw: string): boolean {
    return typeof raw === "string" && HEX_COLOR_RE.test(raw.trim());
}
