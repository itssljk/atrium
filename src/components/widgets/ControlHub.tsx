"use client";
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from "react";
import Pencil from "@/components/icons/pencil.svg?react";
import { useSettingsDrawer } from "@/utils/useSettingsDrawer";

const importPreferencesDrawer = () => import("@/components/widgets/PreferencesDrawer");
const PreferencesDrawer = lazy(importPreferencesDrawer);

function prefetchPreferencesDrawer() {
    void importPreferencesDrawer();
}

function canPrefetchDrawer(): boolean {
    try {
        const connection = (navigator as Navigator & {
            connection?: { saveData?: boolean; effectiveType?: string };
        }).connection;
        if (connection?.saveData)
            return false;
        if (connection?.effectiveType && /(^|-)2g$/.test(connection.effectiveType))
            return false;
    }
    catch { }
    return true;
}

function settingsRequestedOnBoot(): boolean {
    try {
        const params = new URLSearchParams(window.location.search);
        return params.get("settings") === "open" || params.has("tab") || params.has("pane");
    }
    catch {
        return false;
    }
}

// When the URL asks for the drawer, start its chunk alongside the entry bundle
// instead of waiting for React to mount ControlHub (removes a serial round trip).
if (typeof window !== "undefined" && settingsRequestedOnBoot()) {
    prefetchPreferencesDrawer();
}

function DrawerSkeleton() {
    return (
      <div role="status" className="w-full h-full flex flex-col">
        <span className="sr-only">Loading preferences</span>
        <div aria-hidden="true" className="w-full h-full flex flex-col">
          <div className="px-5 sm:px-6 pt-2 sm:pt-5 pb-3.5 border-b border-[var(--divider)] shrink-0">
            <div className="h-[15px] w-28 rounded-[3px] bg-[var(--foreground)]/8"/>
            <div className="h-2.5 w-24 rounded-[3px] bg-[var(--foreground)]/5 mt-2"/>
          </div>
          <div className="flex-1 px-5 sm:px-6 py-4">
            <div className="flex flex-col divide-y divide-[var(--divider)] border-y border-[var(--divider)]">
              {[0, 1, 2, 3, 4].map((row) => (
                <div key={row} className="flex items-center gap-3 py-3.5 min-h-[56px]">
                  <div className="w-4 h-4 rounded-[3px] bg-[var(--foreground)]/8 shrink-0"/>
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <div className="h-3 w-24 rounded-[3px] bg-[var(--foreground)]/8"/>
                    <div className="h-2.5 w-16 rounded-[3px] bg-[var(--foreground)]/5"/>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
}

export default function ControlHub() {
    const [mounted, setMounted] = useState(false);
    const [sheetSettled, setSheetSettled] = useState(false);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const wasOpenRef = useRef(false);
    const { isOpen, hasOpened, activePane, setActivePane, open, close, openerRef } = useSettingsDrawer();

    useEffect(() => {
        setMounted(true);
    }, []);

    // Warm the drawer chunk during idle time so the first open never pays for
    // downloading + parsing the drawer before it can paint.
    useEffect(() => {
        if (!canPrefetchDrawer())
            return;
        let idleId: number | null = null;
        let timeoutId: ReturnType<typeof setTimeout> | null = null;
        const run = () => prefetchPreferencesDrawer();
        const idle = (window as Window & {
            requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number;
        }).requestIdleCallback;
        if (typeof idle === "function") {
            idleId = idle(run, { timeout: 2000 });
        }
        else {
            timeoutId = setTimeout(run, 1200);
        }
        return () => {
            const cancelIdle = (window as Window & {
                cancelIdleCallback?: (id: number) => void;
            }).cancelIdleCallback;
            if (idleId !== null && typeof cancelIdle === "function")
                cancelIdle(idleId);
            if (timeoutId !== null)
                clearTimeout(timeoutId);
        };
    }, []);

    // Keep the expensive backdrop raster out of the slide animation: the sheet
    // is matte while it moves, then becomes glass once it has settled.
    useEffect(() => {
        if (!isOpen) {
            setSheetSettled(false);
            return;
        }
        const timer = setTimeout(() => setSheetSettled(true), 380);
        return () => clearTimeout(timer);
    }, [isOpen]);

    useLayoutEffect(() => {
        if (!isOpen && wasOpenRef.current) {
            openerRef.current?.focus({ preventScroll: true });
            if (!openerRef.current?.isConnected || document.activeElement !== openerRef.current) {
                triggerRef.current?.focus({ preventScroll: true });
            }
            openerRef.current = null;
        }
        wasOpenRef.current = isOpen;
    }, [isOpen, openerRef]);

    if (!mounted)
        return null;

    return (
      <div>
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 mb-[var(--safe-area-bottom)] mr-[var(--safe-area-right)] z-30 pointer-events-none select-none animate-fade-in-up">
          <button
            ref={triggerRef}
            onClick={(e) => (isOpen ? close() : open(activePane, e.currentTarget))}
            aria-expanded={isOpen}
            aria-haspopup="dialog"
            onPointerEnter={prefetchPreferencesDrawer}
            onPointerDown={prefetchPreferencesDrawer}
            onFocus={prefetchPreferencesDrawer}
            className="group flex items-center rounded-full px-3 py-3 customize-trigger-btn text-[var(--foreground)]/45 pointer-coarse:text-[var(--foreground)]/55 pointer-coarse:bg-[var(--foreground)]/4 pointer-coarse:border pointer-coarse:border-[var(--glass-border)] pointer-coarse:backdrop-blur-md hover:bg-[var(--foreground)]/5 hover:scale-110 hover:shadow-[0_0_20px_var(--accent-glow)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] transition-[transform,background-color,color,box-shadow] duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)] pointer-events-auto cursor-pointer active:scale-90"
            aria-label="Customize start page"
          >
            <Pencil className="w-4 h-4 group-hover:text-[var(--accent)] group-hover:rotate-15 group-hover:scale-120 transition-[transform,color] duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)]"/>
          </button>
        </div>

        {/* Pure opacity scrim — zero animated backdrop-filter */}
        <div
          aria-hidden="true"
          className={`fixed inset-0 bg-[#030307]/60 z-40 transition-opacity duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
          onClick={close}
        />

        {/* Adaptive Obsidian Sheet: right side sheet on desktop, ergonomic bottom sheet on mobile */}
        <div
          inert={!isOpen}
          data-sheet-state={sheetSettled ? "settled" : "sliding"}
          className={`fixed z-50 overflow-hidden settings-sheet transition-[transform,opacity] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)]
            max-sm:inset-x-0 max-sm:bottom-0 max-sm:h-[92dvh] max-sm:rounded-t-[24px] max-sm:border-t
            sm:top-0 sm:right-0 sm:bottom-0 sm:h-dvh sm:w-[400px] sm:max-w-[100vw] sm:border-l
            ${
              isOpen
                ? "translate-x-0 translate-y-0 opacity-100 pointer-events-auto will-change-transform"
                : "max-sm:translate-y-full sm:translate-x-full opacity-0 pointer-events-none"
            }`}
        >
          {hasOpened && (
            <Suspense fallback={<DrawerSkeleton/>}>
              <PreferencesDrawer
                isOpen={isOpen}
                activePane={activePane}
                setActivePane={setActivePane}
                close={close}
              />
            </Suspense>
          )}
        </div>
      </div>
    );
}
