import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, BookOpen, Scale, ExternalLink } from "lucide-react";
import Link from "@/components/core/Link";
import BackgroundOverlay from "@/components/widgets/BackgroundOverlay";
import { siteConfig } from "@/config/site";

export type ReadingMode = "full" | "plain";

export interface LegalTocItem {
    id: string;
    number: string;
    title: string;
}

interface LegalLayoutProps {
    activePage: "privacy" | "tos" | "trademarks";
    title: string;
    subtitle: string;
    lastUpdated: string;
    mode: ReadingMode;
    onModeChange: (mode: ReadingMode) => void;
    toc: readonly LegalTocItem[];
    children: ReactNode;
}

const MODE_STORAGE_KEY = "atrium-legal-reading-mode";

export function useReadingMode(defaultMode: ReadingMode = "full"): [ReadingMode, (next: ReadingMode) => void] {
    const [mode, setMode] = useState<ReadingMode>(() => {
        if (typeof window === "undefined")
            return defaultMode;
        try {
            const param = new URLSearchParams(window.location.search).get("mode");
            if (param === "plain" || param === "full")
                return param;
            const saved = window.sessionStorage.getItem(MODE_STORAGE_KEY);
            if (saved === "plain" || saved === "full")
                return saved;
        }
        catch {
            // Ignore restricted storage environments
        }
        return defaultMode;
    });

    const updateMode = (next: ReadingMode) => {
        setMode(next);
        if (typeof window === "undefined")
            return;
        try {
            window.sessionStorage.setItem(MODE_STORAGE_KEY, next);
        }
        catch {
            // Ignore restricted storage environments
        }
    };

    useEffect(() => {
        if (typeof window === "undefined")
            return;
        try {
            window.sessionStorage.setItem(MODE_STORAGE_KEY, mode);
        }
        catch {
            // Ignore restricted storage environments
        }
    }, [mode]);

    return [mode, updateMode];
}

const DOC_TABS = [
    { id: "privacy", href: "/privacy", label: "Privacy Policy" },
    { id: "tos", href: "/tos", label: "Terms of Service" },
    { id: "trademarks", href: "/trademarks", label: "Trademarks" },
] as const;

export function LegalLayout({
    activePage,
    title,
    subtitle,
    lastUpdated,
    mode,
    onModeChange,
    toc,
    children,
}: LegalLayoutProps) {
    return (
      <div className="relative isolate min-h-screen min-h-dvh w-full flex flex-col bg-[var(--background)] text-[var(--foreground)] transition-colors duration-300">
        <BackgroundOverlay />

        {/* Subtle obsidian reading backdrop so copy keeps high APCA contrast over any wallpaper */}
        <div
          aria-hidden="true"
          className="fixed inset-0 -z-10 bg-[#0a0b14]/92 pointer-events-none"
        />

        {/* Top Bar */}
        <nav
          aria-label="Legal navigation"
          className="w-full max-w-5xl mx-auto px-4 sm:px-8 pt-[max(1.5rem,var(--safe-area-top))] pb-4 flex flex-wrap items-center justify-between gap-4"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-2 h-10 px-3.5 -ml-2 rounded-full bg-[var(--foreground)]/[0.04] hover:bg-[var(--foreground)]/[0.08] text-sm font-medium text-[var(--foreground)]/90 hover:text-[var(--foreground)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <ChevronLeft className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Back to {siteConfig.name}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-[var(--foreground)]/[0.035]">
              {DOC_TABS.map((tab) => {
                const isActive = tab.id === activePage;
                return (
                  <Link
                    key={tab.id}
                    href={tab.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                      isActive
                        ? "bg-[var(--accent)] text-[var(--background)]"
                        : "text-[var(--foreground)]/80 hover:text-[var(--foreground)] hover:bg-[var(--foreground)]/[0.06]"
                    }`}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </div>

            <span className="hidden sm:inline-block font-mono text-xs tracking-[0.14em] uppercase text-[var(--foreground)]/65 pl-2">
              v{siteConfig.version}
            </span>
          </div>
        </nav>

        {/* Document Header */}
        <header className="w-full max-w-5xl mx-auto px-4 sm:px-8 pt-6 pb-8 border-b border-[var(--divider)]">
          <div className="max-w-[68ch] flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs tracking-[0.14em] uppercase text-[var(--foreground)]/70">
              <span className="text-[var(--accent)] font-medium">{siteConfig.name} Legal</span>
              <span aria-hidden="true">&middot;</span>
              <span>Updated {lastUpdated}</span>
              <span aria-hidden="true">&middot;</span>
              <span>Web &amp; Extension</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-light tracking-tight text-[var(--foreground)]">
              {title}
            </h1>

            <p className="text-base sm:text-lg text-[var(--foreground)]/85 leading-relaxed">
              {subtitle}
            </p>

            {/* Plain English / Full Legal Switcher */}
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <div
                role="group"
                aria-label="Document reading mode"
                className="inline-flex self-start p-1 rounded-xl bg-[var(--foreground)]/[0.045]"
              >
                <button
                  type="button"
                  aria-pressed={mode === "full"}
                  onClick={() => onModeChange("full")}
                  className={`inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                    mode === "full"
                      ? "bg-[var(--accent)] text-[var(--background)]"
                      : "text-[var(--foreground)]/85 hover:text-[var(--foreground)] hover:bg-[var(--foreground)]/[0.05]"
                  }`}
                >
                  <Scale className="w-4 h-4" aria-hidden="true" />
                  <span>Full Legal</span>
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "plain"}
                  onClick={() => onModeChange("plain")}
                  className={`inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                    mode === "plain"
                      ? "bg-[var(--accent)] text-[var(--background)]"
                      : "text-[var(--foreground)]/85 hover:text-[var(--foreground)] hover:bg-[var(--foreground)]/[0.05]"
                  }`}
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>Plain English</span>
                </button>
              </div>

              <p aria-live="polite" className="text-sm text-[var(--foreground)]/75 leading-snug">
                {mode === "plain"
                  ? "Everyday language with zero jargon — covers every single detail."
                  : "Complete policy text with full technical and legal specifics."}
              </p>
            </div>
          </div>
        </header>

        {/* Main Editorial Grid */}
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-12 flex-1 grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-8 lg:gap-12 items-start">
          {/* Desktop Sticky Table of Contents */}
          <aside aria-label="On this page" className="hidden lg:flex flex-col gap-6 sticky top-8">
            <div className="flex flex-col gap-2">
              <span className="font-mono text-xs tracking-[0.14em] uppercase text-[var(--foreground)]/65 px-2">
                On this page
              </span>
              <ol className="flex flex-col gap-1">
                {toc.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="flex items-baseline gap-2.5 px-2 py-1.5 rounded-lg text-sm text-[var(--foreground)]/80 hover:text-[var(--foreground)] hover:bg-[var(--foreground)]/[0.04] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      <span className="font-mono text-xs text-[var(--accent)] shrink-0">
                        {item.number}
                      </span>
                      <span className="leading-snug">{item.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-4 border-t border-[var(--divider)] flex flex-col gap-2 px-2">
              <span className="font-mono text-xs tracking-[0.14em] uppercase text-[var(--foreground)]/65">
                Repository Docs
              </span>
              <a
                href={`${siteConfig.links.github}/blob/main/LICENSE`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-[var(--foreground)]/80 hover:text-[var(--accent)] inline-flex items-center gap-1.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <span>MIT License</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <a
                href={`${siteConfig.links.github}/blob/main/THIRD-PARTY-NOTICES.md`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-[var(--foreground)]/80 hover:text-[var(--accent)] inline-flex items-center gap-1.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <span>Third-Party Notices</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <a
                href={`${siteConfig.links.github}/blob/main/TRADEMARKS.md`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-[var(--foreground)]/80 hover:text-[var(--accent)] inline-flex items-center gap-1.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <span>TRADEMARKS.md</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <a
                href={`${siteConfig.links.github}/blob/main/SECURITY.md`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-[var(--foreground)]/80 hover:text-[var(--accent)] inline-flex items-center gap-1.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <span>Security Policy</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </aside>

          {/* Main Reading Column */}
          <main className="min-w-0 max-w-[68ch] flex flex-col gap-10">
            {/* Mobile Section Jump List */}
            <nav aria-label="Jump to section" className="lg:hidden rounded-xl bg-[var(--foreground)]/[0.035] p-4">
              <span className="block font-mono text-xs tracking-[0.14em] uppercase text-[var(--foreground)]/65 mb-2.5">
                Jump to section
              </span>
              <div className="flex flex-wrap gap-2">
                {toc.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--foreground)]/[0.04] hover:bg-[var(--foreground)]/[0.08] text-sm text-[var(--foreground)]/85 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  >
                    <span className="font-mono text-xs text-[var(--accent)]">{item.number}</span>
                    <span>{item.title}</span>
                  </a>
                ))}
              </div>
            </nav>

            {children}
          </main>
        </div>

        {/* Footer */}
        <footer className="w-full max-w-5xl mx-auto px-4 sm:px-8 pt-8 pb-[max(2rem,var(--safe-area-bottom))] border-t border-[var(--divider)] flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[var(--foreground)]/70">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span>&copy; {new Date().getFullYear()} {siteConfig.name}</span>
            <span aria-hidden="true">&middot;</span>
            <span className="font-mono text-xs">v{siteConfig.version}</span>
            <span aria-hidden="true">&middot;</span>
            <a
              href={siteConfig.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--accent)] underline underline-offset-4 decoration-[var(--foreground)]/30 hover:decoration-[var(--accent)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              GitHub
            </a>
            <span aria-hidden="true">&middot;</span>
            <a
              href={siteConfig.links.discord}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--accent)] underline underline-offset-4 decoration-[var(--foreground)]/30 hover:decoration-[var(--accent)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              Discord
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            {DOC_TABS.map((tab) => (
              <Link
                key={tab.id}
                href={tab.href}
                className={`transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                  tab.id === activePage
                    ? "text-[var(--accent)] font-medium"
                    : "hover:text-[var(--foreground)] underline underline-offset-4 decoration-[var(--foreground)]/30"
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </div>
        </footer>
      </div>
    );
}

export function LegalSection({
    id,
    number,
    title,
    children,
}: {
    id: string;
    number: string;
    title: string;
    children: ReactNode;
}) {
    return (
      <section id={id} className="scroll-mt-8 flex flex-col gap-4 pb-8 border-b border-[var(--divider)] last:border-b-0 last:pb-0">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-sm font-medium text-[var(--accent)] shrink-0">
            {number}
          </span>
          <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[var(--foreground)]">
            {title}
          </h2>
        </div>
        <div className="flex flex-col gap-4 text-base text-[var(--foreground)]/88 leading-[1.7]">
          {children}
        </div>
      </section>
    );
}

export function LegalCallout({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
      <div className="rounded-xl bg-[var(--foreground)]/[0.04] p-5 flex flex-col gap-2">
        <h3 className="text-base font-semibold text-[var(--foreground)]">
          {title}
        </h3>
        <div className="text-base text-[var(--foreground)]/85 leading-[1.65] flex flex-col gap-2">
          {children}
        </div>
      </div>
    );
}

export function LegalList({ children }: { children: ReactNode }) {
    return (
      <ul className="list-disc pl-5 flex flex-col gap-3 text-base text-[var(--foreground)]/85 leading-[1.7]">
        {children}
      </ul>
    );
}

export function LegalExternalLink({
    href,
    children,
}: {
    href: string;
    children: ReactNode;
}) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[var(--accent)] font-medium underline underline-offset-4 decoration-[var(--accent)]/50 hover:decoration-[var(--accent)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        {children}
      </a>
    );
}

export function LegalCode({ children }: { children: ReactNode }) {
    return (
      <code className="font-mono text-[0.875em] px-1.5 py-0.5 rounded bg-[var(--foreground)]/[0.06] text-[var(--foreground)]/95">
        {children}
      </code>
    );
}
