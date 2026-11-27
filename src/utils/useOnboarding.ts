import { useCallback, useEffect, useRef, useState } from "react";
import { settings } from "./settings";

const ONBOARDING_OPEN_EVENT = "atrium-open-onboarding";

interface OpenOnboardingDetail {
    opener?: HTMLElement;
}

function settingsDeepLinkRequested(): boolean {
    if (typeof window === "undefined")
        return false;
    try {
        const params = new URLSearchParams(window.location.search);
        return params.get("settings") === "open" || params.has("tab") || params.has("pane");
    }
    catch {
        return false;
    }
}

export function shouldAutoShowOnboarding(): boolean {
    if (typeof window === "undefined")
        return false;
    if (settingsDeepLinkRequested())
        return false;
    return settings.getValue("onboarding-completed") !== true;
}

export function openOnboarding(opener?: HTMLElement): void {
    if (typeof window === "undefined")
        return;
    window.dispatchEvent(new CustomEvent<OpenOnboardingDetail>(ONBOARDING_OPEN_EVENT, {
        detail: { opener },
    }));
}

export function useOnboarding() {
    const [isOpen, setIsOpen] = useState<boolean>(() => shouldAutoShowOnboarding());
    const [isRetake, setIsRetake] = useState<boolean>(false);
    const openerRef = useRef<HTMLElement | null>(null);

    const finish = useCallback(() => {
        settings.setValue("onboarding-completed", true);
        setIsOpen(false);
    }, []);

    useEffect(() => {
        if (typeof window === "undefined")
            return;
        const handleOpen = (e: Event) => {
            const custom = e as CustomEvent<OpenOnboardingDetail>;
            openerRef.current = custom.detail?.opener ?? null;
            setIsRetake(true);
            setIsOpen(true);
        };
        window.addEventListener(ONBOARDING_OPEN_EVENT, handleOpen);
        return () => window.removeEventListener(ONBOARDING_OPEN_EVENT, handleOpen);
    }, []);

    return {
        isOpen,
        isRetake,
        finish,
        openerRef,
    };
}
