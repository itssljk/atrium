"use client";
import { Suspense, lazy } from "react";
import { createPortal } from "react-dom";
import { shouldAutoShowOnboarding, useOnboarding } from "@/utils/useOnboarding";

const importOnboardingFlow = () => import("./OnboardingFlow");
const OnboardingFlow = lazy(importOnboardingFlow);

// Preload the setup bundle immediately on first visit so there is no serial wait after mount.
if (typeof window !== "undefined" && shouldAutoShowOnboarding()) {
    void importOnboardingFlow();
}

function OnboardingFallback() {
    return (
      <div
        data-onboarding-overlay
        className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[var(--background)]"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Loading Atrium setup"
          className="w-full max-w-[440px] px-6 flex flex-col items-center gap-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-[var(--foreground)]/[0.05]" />
          <div className="h-7 w-48 rounded-full bg-[var(--foreground)]/[0.06]" />
          <div className="h-4 w-64 rounded-full bg-[var(--foreground)]/[0.04]" />
        </div>
      </div>
    );
}

export default function OnboardingHost() {
    const { isOpen, isRetake, finish, openerRef } = useOnboarding();

    if (!isOpen || typeof document === "undefined")
        return null;

    return createPortal(
      <Suspense fallback={<OnboardingFallback />}>
        <OnboardingFlow
          isRetake={isRetake}
          onFinish={finish}
          openerRef={openerRef}
        />
      </Suspense>,
      document.body
    );
}
