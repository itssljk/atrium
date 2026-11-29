"use client";
import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo } from "react";
import { settings } from "@/utils/settings";
import { normalizeAccent } from "@/utils/accent";
import { applyAccentAttributes, applyGlowAttribute, useAppearanceManager } from "@/utils/useAppearanceManager";
import { installFaviconSync } from "@/utils/favicon";
import { REDUCED_MOTION_QUERY } from "@/themeBoot";
interface ThemeContextType {
    theme: "dark";
}
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
export function ThemeProvider({ children }: {
    children: React.ReactNode;
}) {
    // Wallpaper changes must refresh auto accents even before the lazily
    // mounted preferences drawer has been opened.
    useAppearanceManager();

    useLayoutEffect(() => {
        const preference = window.matchMedia?.(REDUCED_MOTION_QUERY);
        const syncMotion = () => {
            const reduced = settings.getValue("settings-perf") || preference?.matches;
            document.documentElement.dataset.perf = reduced ? "true" : "false";
        };
        const syncGlow = () => {
            applyGlowAttribute(settings.getValue("settings-glow"));
        };
        syncMotion();
        syncGlow();
        preference?.addEventListener("change", syncMotion);
        const unsubscribe = settings.subscribe((key) => {
            if (key === "settings-perf")
                syncMotion();
            if (key === "settings-glow")
                syncGlow();
        });
        return () => {
            preference?.removeEventListener("change", syncMotion);
            unsubscribe();
        };
    }, []);
    useEffect(() => {
        const storedAccent = settings.get("accent");
        if (storedAccent && storedAccent !== normalizeAccent(storedAccent)) {
            settings.set("accent", normalizeAccent(storedAccent));
        }
        if (settings.get("theme") === "light") {
            settings.set("theme", "dark");
        }
        document.documentElement.setAttribute("data-theme", "dark");
        const savedAccent = normalizeAccent(settings.get("accent", "sage"));
        applyAccentAttributes(savedAccent);
        const unsubscribe = settings.subscribe((key) => {
            if (key === "accent" || key === "custom-accent" || key === "auto-accent-color") {
                applyAccentAttributes(normalizeAccent(settings.get("accent", "sage")));
            }
        });
        settings.startExternalSyncObserver();
        void settings.hydrate().then(() => {
            if (settings.get("theme") === "light") {
                settings.set("theme", "dark");
            }
            const hydratedAccent = settings.get("accent");
            if (hydratedAccent && hydratedAccent !== normalizeAccent(hydratedAccent)) {
                settings.set("accent", normalizeAccent(hydratedAccent));
            }
            applyAccentAttributes(normalizeAccent(settings.get("accent", "sage")));
            applyGlowAttribute(settings.getValue("settings-glow"));
        });
        return () => {
            unsubscribe();
        };
    }, []);
    // Mirror the accent-driven logo into the tab favicon. The observer is
    // installed after the pre-paint boot has already set data-accent.
    useEffect(() => installFaviconSync(), []);
    const contextValue = useMemo(() => ({ theme: "dark" as const }), []);
    return (<ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>);
}
export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error("useTheme must be used within a ThemeProvider");
    }
    return context;
}
