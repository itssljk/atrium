import { useState, useCallback, useEffect, useRef } from "react";
import { type Quicklink } from "./quicklinks";
import { settings } from "./settings";
import { type QuicklinksStyle, type QuicklinksShape } from "./settingsSchema";
import { sanitizeUrl } from "./url";

export interface QuicklinkSaveResult {
    success: boolean;
    error?: string;
}

const QUICKLINKS_MAX = 12;

function readPersistedQuicklinks(): Quicklink[] {
    if (typeof window === "undefined")
        return [];
    return settings.getValue("quicklinks");
}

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
            const nextLinks = readPersistedQuicklinks();
            quicklinksRef.current = nextLinks;
            setQuicklinksState(nextLinks);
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
    const saveLinks = useCallback((updated: Quicklink[]): boolean => {
        if (!settings.set("quicklinks", JSON.stringify(updated)))
            return false;
        quicklinksRef.current = updated;
        setQuicklinksState(updated);
        return true;
    }, []);

    const addOrEditLink = useCallback((title: string, url: string, iconType: "auto" | "emoji" | "text" = "auto", customIcon?: string, editingId?: string | null): QuicklinkSaveResult => {
        if (!title.trim() || !url.trim()) {
            return { success: false, error: "Please enter a valid shortcut name and http:// or https:// URL." };
        }
        const safeUrl = sanitizeUrl(url, { allowHash: true, allowRelative: true, defaultHttps: true });
        if (!safeUrl) {
            return { success: false, error: "Please enter a valid http:// or https:// URL." };
        }
        const current = readPersistedQuicklinks();
        const trimmedIcon = iconType !== "auto" && customIcon ? customIcon.trim() : undefined;
        let updated: Quicklink[];
        if (editingId) {
            if (current.some((l) => l.id === editingId)) {
                updated = current.map((l) => l.id === editingId
                    ? {
                        ...l,
                        title: title.trim(),
                        url: safeUrl,
                        iconType,
                        customIcon: trimmedIcon,
                    }
                    : l);
            }
            else {
                if (current.length >= QUICKLINKS_MAX) {
                    return { success: false, error: `Maximum of ${QUICKLINKS_MAX} shortcuts reached.` };
                }
                updated = [
                    ...current,
                    {
                        id: editingId,
                        title: title.trim(),
                        url: safeUrl,
                        iconType,
                        customIcon: trimmedIcon,
                    },
                ];
            }
        }
        else {
            if (current.length >= QUICKLINKS_MAX) {
                return { success: false, error: `Maximum of ${QUICKLINKS_MAX} shortcuts reached.` };
            }
            const newLink: Quicklink = {
                id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
                title: title.trim(),
                url: safeUrl,
                iconType,
                customIcon: trimmedIcon,
            };
            updated = [...current, newLink];
        }
        if (!saveLinks(updated)) {
            return {
                success: false,
                error: "Could not save shortcut. Browser storage may be full or unavailable. Free up space and try again.",
            };
        }
        return { success: true };
    }, [saveLinks]);

    const deleteLink = useCallback((id: string): boolean => {
        const current = readPersistedQuicklinks();
        const updated = current.filter((l) => l.id !== id);
        return saveLinks(updated);
    }, [saveLinks]);

    const moveLink = useCallback((idOrIndex: string | number, direction: "up" | "down"): boolean => {
        const current = readPersistedQuicklinks();
        const targetId = typeof idOrIndex === "string"
            ? idOrIndex
            : quicklinksRef.current[idOrIndex]?.id;
        const index = targetId
            ? current.findIndex((l) => l.id === targetId)
            : (typeof idOrIndex === "number" ? idOrIndex : -1);
        const targetIdx = direction === "up" ? index - 1 : index + 1;
        if (index < 0 || index >= current.length || targetIdx < 0 || targetIdx >= current.length)
            return false;
        const updated = [...current];
        const temp = updated[index];
        updated[index] = updated[targetIdx];
        updated[targetIdx] = temp;
        return saveLinks(updated);
    }, [saveLinks]);

    const reorderLink = useCallback((sourceId: string, targetId: string): boolean => {
        if (!sourceId || !targetId || sourceId === targetId)
            return false;
        const current = readPersistedQuicklinks();
        const sourceIndex = current.findIndex((l) => l.id === sourceId);
        const targetIndex = current.findIndex((l) => l.id === targetId);
        if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex)
            return false;
        const updated = [...current];
        const [draggedItem] = updated.splice(sourceIndex, 1);
        updated.splice(targetIndex, 0, draggedItem);
        return saveLinks(updated);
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
        reorderLink,
    };
}
