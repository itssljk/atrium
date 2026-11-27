import { useState, useCallback, useEffect, useRef } from "react";
import { DEFAULT_QUICKLINKS, type Quicklink } from "./quicklinks";
import { settings } from "./settings";
import { SETTINGS_SCHEMA, type QuicklinksStyle, type QuicklinksShape } from "./settingsSchema";
import { sanitizeUrl } from "./url";

export function useQuicklinksManager() {
    const [showQuicklinks, setShowQuicklinksState] = useState(() => {
        if (typeof window === "undefined")
            return true;
        return settings.get("settings-quicklinks") !== "false";
    });
    const [quicklinksStyle, setQuicklinksStyleState] = useState<QuicklinksStyle>(() => {
        if (typeof window === "undefined")
            return "pills";
        return settings.getValue("settings-quicklinks-style");
    });
    const [quicklinksShape, setQuicklinksShapeState] = useState<QuicklinksShape>(() => {
        if (typeof window === "undefined")
            return "pill";
        return settings.getValue("settings-quicklinks-shape");
    });
    const [showKeycaps, setShowKeycapsState] = useState(() => {
        if (typeof window === "undefined")
            return true;
        return settings.get("settings-quicklinks-keycaps") !== "false";
    });
    const [showLabels, setShowLabelsState] = useState(() => {
        if (typeof window === "undefined")
            return true;
        return settings.get("settings-quicklinks-labels") !== "false";
    });
    const [showAddButton, setShowAddButtonState] = useState(() => {
        if (typeof window === "undefined")
            return true;
        return settings.get("settings-quicklinks-add-button") !== "false";
    });
    const [quicklinks, setQuicklinksState] = useState<Quicklink[]>(() => {
        if (typeof window === "undefined")
            return [];
        return settings.getValue("quicklinks");
    });
    const quicklinksRef = useRef(quicklinks);
    quicklinksRef.current = quicklinks;

    useEffect(() => {
        const handleUpdate = () => {
            setShowQuicklinksState(settings.get("settings-quicklinks") !== "false");
            setQuicklinksStyleState(settings.getValue("settings-quicklinks-style"));
            setQuicklinksShapeState(settings.getValue("settings-quicklinks-shape"));
            setShowKeycapsState(settings.get("settings-quicklinks-keycaps") !== "false");
            setShowLabelsState(settings.get("settings-quicklinks-labels") !== "false");
            setShowAddButtonState(settings.get("settings-quicklinks-add-button") !== "false");
            const savedLinks = settings.get("quicklinks");
            setQuicklinksState(savedLinks ? SETTINGS_SCHEMA.quicklinks.parse(savedLinks) : DEFAULT_QUICKLINKS);
        };
        const unsubscribe = settings.subscribe((key) => {
            if (key === "quicklinks" || key.startsWith("settings-quicklinks")) {
                handleUpdate();
            }
        });
        return unsubscribe;
    }, []);

    const setShowQuicklinks = useCallback((val: boolean) => {
        setShowQuicklinksState(val);
        settings.set("settings-quicklinks", val ? "true" : "false");
    }, []);
    const setQuicklinksStyle = useCallback((val: QuicklinksStyle) => {
        setQuicklinksStyleState(val);
        settings.set("settings-quicklinks-style", val);
    }, []);
    const setQuicklinksShape = useCallback((val: QuicklinksShape) => {
        setQuicklinksShapeState(val);
        settings.set("settings-quicklinks-shape", val);
    }, []);
    const setShowKeycaps = useCallback((val: boolean) => {
        setShowKeycapsState(val);
        settings.set("settings-quicklinks-keycaps", val ? "true" : "false");
    }, []);
    const setShowLabels = useCallback((val: boolean) => {
        setShowLabelsState(val);
        settings.set("settings-quicklinks-labels", val ? "true" : "false");
    }, []);
    const setShowAddButton = useCallback((val: boolean) => {
        setShowAddButtonState(val);
        settings.set("settings-quicklinks-add-button", val ? "true" : "false");
    }, []);
    const saveLinks = useCallback((updated: Quicklink[]) => {
        quicklinksRef.current = updated;
        setQuicklinksState(updated);
        settings.set("quicklinks", JSON.stringify(updated));
    }, []);

    const addOrEditLink = useCallback((title: string, url: string, iconType: "auto" | "emoji" | "text" = "auto", customIcon?: string, editingId?: string | null): boolean => {
        if (!title.trim() || !url.trim())
            return false;
        const safeUrl = sanitizeUrl(url, { allowHash: true, allowRelative: true, defaultHttps: true });
        if (!safeUrl)
            return false;
        const current = quicklinksRef.current;
        let updated: Quicklink[];
        if (editingId) {
            updated = current.map((l) => l.id === editingId
                ? {
                    ...l,
                    title: title.trim(),
                    url: safeUrl,
                    iconType,
                    customIcon: iconType !== "auto" && customIcon ? customIcon.trim() : undefined,
                }
                : l);
        }
        else {
            if (current.length >= 12)
                return false;
            const newLink: Quicklink = {
                id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
                title: title.trim(),
                url: safeUrl,
                iconType,
                customIcon: iconType !== "auto" && customIcon ? customIcon.trim() : undefined,
            };
            updated = [...current, newLink];
        }
        saveLinks(updated);
        return true;
    }, [saveLinks]);

    const deleteLink = useCallback((id: string) => {
        const updated = quicklinksRef.current.filter((l) => l.id !== id);
        saveLinks(updated);
    }, [saveLinks]);

    const moveLink = useCallback((index: number, direction: "up" | "down") => {
        const updated = [...quicklinksRef.current];
        const targetIdx = direction === "up" ? index - 1 : index + 1;
        if (index < 0 || index >= updated.length || targetIdx < 0 || targetIdx >= updated.length)
            return;
        const temp = updated[index];
        updated[index] = updated[targetIdx];
        updated[targetIdx] = temp;
        saveLinks(updated);
    }, [saveLinks]);

    return {
        showQuicklinks,
        setShowQuicklinks,
        quicklinksStyle,
        setQuicklinksStyle,
        quicklinksShape,
        setQuicklinksShape,
        showKeycaps,
        setShowKeycaps,
        showLabels,
        setShowLabels,
        showAddButton,
        setShowAddButton,
        quicklinks,
        saveLinks,
        addOrEditLink,
        deleteLink,
        moveLink,
    };
}
