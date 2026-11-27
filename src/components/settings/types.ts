import type { useAppearanceManager } from "@/utils/useAppearanceManager";
import type { useBackgroundManager } from "@/utils/useBackgroundManager";
import type { useSearchManager } from "@/utils/useSearchManager";
import type { useQuicklinksManager } from "@/utils/useQuicklinksManager";
import type { useGeneralManager } from "@/utils/useGeneralManager";

export type AppearanceManager = ReturnType<typeof useAppearanceManager>;
export type BackgroundManager = ReturnType<typeof useBackgroundManager>;
export type SearchManager = ReturnType<typeof useSearchManager>;
export type QuicklinksManager = ReturnType<typeof useQuicklinksManager>;
export type GeneralManager = ReturnType<typeof useGeneralManager>;

export interface ToggleProps {
    checked: boolean;
    onChange: (next: boolean) => void;
    size?: "md" | "sm";
    label?: string;
}

export const PANE_TITLES: Record<string, {
    title: string;
    subtitle: string;
}> = {
    main: { title: "Preferences", subtitle: "Customize Atrium" },
    appearance: { title: "Appearance", subtitle: "Accent, effects & search bar" },
    layout: { title: "Appearance", subtitle: "Accent, effects & search bar" },
    background: { title: "Wallpaper", subtitle: "Background & readability" },
    search: { title: "Search", subtitle: "Providers, bangs & behavior" },
    quicklinks: { title: "Shortcuts", subtitle: "Style, layout & links" },
    general: { title: "General & Widgets", subtitle: "Greeting, weather, mail & sync" },
    support: { title: "Data & About", subtitle: "Backup, reset & info" },
};
