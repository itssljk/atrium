"use client";
import { useEffect, useState } from "react";
import { Scale, ShieldCheck, PenLine, Download, Upload, RotateCcw, Compass } from "lucide-react";
import ExternalLink from "@/components/icons/external-link.svg?react";
import ChevronRight from "@/components/icons/chevron-right.svg?react";
import Link from "@/components/core/Link";
import { contributors } from "@/config/contributors";
import { siteConfig } from "@/config/site";
import { exportSettingsToFile, importSettingsFromJson, resetAllSettings } from "@/utils/backup";
import { openOnboarding } from "@/utils/useOnboarding";
import { closeSettingsDrawer } from "@/utils/useSettingsDrawer";
import { SettingsSection } from "./primitives";
import type { SettingsPane } from "@/utils/useSettingsDrawer";

const exploreFeatures = [
    { pane: "search", title: "Search bangs", description: "Start a query with a bang such as !g to search Google directly.", button: "Search" },
    { pane: "quicklinks", title: "Shortcut keys", description: "Press 1\u20139 outside a text field to open the matching shortcut in order.", button: "Shortcuts" },
    { pane: "background", title: "Wallpapers", description: "Try a daily wallpaper, choose a curated image, or use your own.", button: "Wallpaper" },
] as const;

export default function SupportPane({ onNavigate }: { onNavigate: (pane: SettingsPane) => void }) {
    const [copyStatus, setCopyStatus] = useState<"copying" | "success" | "failure" | null>(null);
    useEffect(() => {
        if (copyStatus !== "success" && copyStatus !== "failure")
            return;
        const timeout = setTimeout(() => setCopyStatus(null), 3000);
        return () => clearTimeout(timeout);
    }, [copyStatus]);

    const handleCopyInvite = async () => {
        if (copyStatus === "copying")
            return;
        setCopyStatus("copying");
        try {
            await navigator.clipboard.writeText(siteConfig.links.discord);
            setCopyStatus("success");
        }
        catch {
            setCopyStatus("failure");
        }
    };

    const handleRetakeSetup = () => {
        closeSettingsDrawer();
        openOnboarding();
    };

    const [backupStatus, setBackupStatus] = useState<{
        success: boolean;
        message: string;
        reload?: boolean;
    } | null>(null);
    const [confirmReset, setConfirmReset] = useState(false);
    const [operation, setOperation] = useState<"restore" | "reset" | null>(null);
    const busy = operation !== null;

    const handleExport = () => {
        const success = exportSettingsToFile();
        setBackupStatus({ success, message: success ? "Settings backup download started." : "Could not export settings." });
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.currentTarget.files?.[0];
        e.currentTarget.value = "";
        if (!file || busy)
            return;
        setOperation("restore");
        setBackupStatus(null);
        try {
            const result = await importSettingsFromJson(await file.text());
            const count = `Restored ${result.importedCount} ${result.importedCount === 1 ? "setting" : "settings"}.`;
            const detail = result.success ? result.warning : (result.error ?? "Could not restore settings.");
            const message = [result.importedCount > 0 ? count : "", detail].filter(Boolean).join(" ")
                || (result.success ? "Backup restored. Settings already matched the backup." : "");
            setBackupStatus({ success: result.success, message, reload: result.importedCount > 0 });
        }
        catch {
            setBackupStatus({ success: false, message: "Could not read the settings backup." });
        }
        finally {
            setOperation(null);
        }
    };

    const handleReset = async () => {
        if (busy)
            return;
        if (!confirmReset) {
            setConfirmReset(true);
            return;
        }
        setConfirmReset(false);
        setOperation("reset");
        setBackupStatus(null);
        try {
            await resetAllSettings();
            setBackupStatus({ success: true, message: "Settings reset to defaults. Settings Sync is off and the uploaded wallpaper was cleared.", reload: true });
        }
        catch (error) {
            setBackupStatus({ success: false, message: error instanceof Error ? error.message : "Could not finish resetting settings." });
        }
        finally {
            setOperation(null);
        }
    };

    return (
      <div className="flex flex-col gap-6">
        {/* Backup & Reset — prioritized utility */}
        <SettingsSection label="Backup & Reset" anchor="backup-reset" divided={false}>
          <div className="flex flex-col gap-3 py-3.5 border-y border-[var(--divider)]">
            <p className="text-xs text-[var(--foreground)]/55 leading-relaxed">
              Export or restore preferences as JSON. Backup files exclude uploaded wallpaper images and the Settings Sync switch.
            </p>

            {(operation || backupStatus) && (
              <div
                role="status"
                className={
                  backupStatus
                    ? `p-2.5 rounded-lg text-xs font-medium border ${
                        backupStatus.success
                          ? "bg-[var(--accent)]/10 text-[var(--accent)] border-[var(--accent)]/30"
                          : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                      }`
                    : "text-xs text-[var(--foreground)]/65"
                }
              >
                {operation === "reset"
                    ? "Resetting settings\u2026"
                    : operation === "restore"
                        ? "Restoring settings\u2026"
                        : backupStatus?.message}
              </div>
            )}

            {backupStatus?.reload && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="self-start text-xs font-medium text-[var(--accent)] underline cursor-pointer"
              >
                Reload to apply settings
              </button>
            )}

            {confirmReset && (
              <p id="reset-settings-warning" role="alert" className="text-xs leading-relaxed text-[var(--foreground)]/90 p-3 rounded-lg bg-rose-500/10 border border-rose-500/25">
                Reset restores all preferences to their defaults, permanently removes this device&rsquo;s uploaded wallpaper, and turns off Settings Sync.
                If Settings Sync is on, reset also removes Atrium&rsquo;s synced settings from browser sync storage, affecting other devices that use it.
              </p>
            )}

            <div className="flex items-center gap-2 flex-wrap pt-1">
              <button
                type="button"
                onClick={handleExport}
                disabled={busy || confirmReset}
                className="h-9 sm:h-8 px-3 rounded-lg border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-[var(--foreground)]/85 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45"
              >
                <Download className="w-3.5 h-3.5 text-[var(--accent)]"/>
                <span>Export Backup</span>
              </button>

              <label className="h-9 sm:h-8 px-3 rounded-lg border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-[var(--foreground)]/85 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer has-[:disabled]:opacity-45 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--accent)]">
                <Upload className="w-3.5 h-3.5 text-[var(--accent)]"/>
                <span>Restore Backup</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileChange}
                  disabled={busy || confirmReset}
                  className="sr-only"
                />
              </label>

              {confirmReset && (
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="h-9 sm:h-8 px-3 rounded-lg text-xs font-medium text-[var(--foreground)]/70 hover:bg-[var(--sheet-hover)] cursor-pointer"
                >
                  Cancel
                </button>
              )}

              <button
                type="button"
                onClick={handleReset}
                disabled={busy}
                aria-describedby={confirmReset ? "reset-settings-warning" : undefined}
                className={`h-9 sm:h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer border disabled:opacity-45 ${
                  confirmReset
                    ? "bg-rose-500/20 text-rose-400 border-rose-500/40"
                    : "border-[var(--divider)] text-[var(--foreground)]/60 hover:text-rose-400 hover:border-rose-500/30 hover:bg-rose-500/10"
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5"/>
                <span>{confirmReset ? "Confirm Reset" : "Reset Settings"}</span>
              </button>
            </div>
          </div>
        </SettingsSection>

        {/* Explore & Setup Guide */}
        <SettingsSection label="Explore Atrium">
          <div data-anchor="welcome-setup" className="flex items-center justify-between gap-3 py-3">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-[13px] font-medium text-[var(--foreground)]/95">Welcome Setup Guide</span>
              <span className="text-xs text-[var(--foreground)]/50 leading-snug">
                Retake the walkthrough for greeting, canvas, search, shortcuts, and widgets.
              </span>
            </div>
            <button
              type="button"
              onClick={handleRetakeSetup}
              className="shrink-0 h-9 sm:h-8 px-3 rounded-lg border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-xs font-medium text-[var(--foreground)]/85 hover:text-[var(--accent)] flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              <Compass className="w-3.5 h-3.5 text-[var(--accent)]"/>
              <span>Retake Setup</span>
            </button>
          </div>

          {exploreFeatures.map(({ pane, title, description, button }) => (
            <div key={pane} className="flex items-center justify-between gap-3 py-3">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[13px] font-medium text-[var(--foreground)]/95">{title}</span>
                <span className="text-xs text-[var(--foreground)]/50 leading-snug">{description}</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(pane)}
                className="shrink-0 h-8 px-2.5 rounded-lg border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-xs font-medium text-[var(--foreground)]/80 hover:text-[var(--accent)] flex items-center gap-1 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              >
                {button}
                <ChevronRight className="w-3 h-3"/>
              </button>
            </div>
          ))}
        </SettingsSection>

        {/* Community */}
        <SettingsSection label="Atrium Community" divided={false}>
          <div className="flex flex-col gap-3 py-3.5 border-y border-[var(--divider)]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-medium text-[var(--foreground)]/95">Atrium Discord</span>
                <span className="text-xs text-[var(--foreground)]/50">Feedback, updates &amp; support</span>
              </div>
              <a
                href={siteConfig.links.discord}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 sm:h-8 px-3.5 rounded-lg bg-[var(--accent)] hover:opacity-90 text-[var(--background)] text-xs font-semibold inline-flex items-center gap-1.5 transition-opacity shrink-0"
              >
                Join Server
                <ExternalLink className="w-3 h-3"/>
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-2.5 border-t border-[var(--divider)]">
              <button
                type="button"
                onClick={handleCopyInvite}
                aria-disabled={copyStatus === "copying"}
                className="text-xs text-[var(--accent)] hover:underline cursor-pointer font-medium"
              >
                Copy Discord Invite Link
              </button>
              <span role="status" className="text-xs text-[var(--foreground)]/75">
                {copyStatus === "success" && "Link Copied!"}
                {copyStatus === "failure" && "Couldn\u2019t copy the invite. Use Join Server to open it."}
              </span>
            </div>
          </div>
        </SettingsSection>

        {/* Contributors */}
        <SettingsSection
          label="Contributors"
          anchor="contributors"
          action={
            <a
              href={`${siteConfig.links.github}/graphs/contributors`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-medium text-[var(--foreground)]/55 hover:text-[var(--accent)] inline-flex items-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded"
            >
              <span>GitHub</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true"/>
            </a>
          }
        >
          {contributors.map((contributor) => (
            <a
              key={contributor.id}
              href={contributor.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group/contrib flex items-center justify-between gap-3 py-3 px-1 -mx-1 rounded-lg hover:bg-[var(--sheet-hover)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="flex items-center gap-2 min-w-0">
                  <span className="text-[13px] font-medium text-[var(--foreground)]/95 group-hover/contrib:text-[var(--foreground)] truncate">
                    {contributor.name}
                  </span>
                  <span className="text-[11px] font-mono text-[var(--foreground)]/45 shrink-0">
                    {contributor.handle}
                  </span>
                </span>
                <span className="text-xs text-[var(--foreground)]/50 leading-snug">
                  {contributor.role}
                </span>
              </div>
              <ExternalLink
                className="w-3.5 h-3.5 text-[var(--foreground)]/30 group-hover/contrib:text-[var(--accent)] shrink-0 transition-colors"
                aria-hidden="true"
              />
            </a>
          ))}
        </SettingsSection>

        {/* Legal */}
        <SettingsSection label="Legal">
          <Link
            href="/tos"
            className="flex items-center justify-between gap-3 py-3 px-1 -mx-1 rounded-lg text-[var(--foreground)]/85 hover:text-[var(--foreground)] hover:bg-[var(--sheet-hover)] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5 text-[13px] font-medium">
              <Scale className="w-3.5 h-3.5 text-[var(--accent)]"/>
              Terms of Service
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-[var(--foreground)]/30"/>
          </Link>
          <Link
            href="/privacy"
            className="flex items-center justify-between gap-3 py-3 px-1 -mx-1 rounded-lg text-[var(--foreground)]/85 hover:text-[var(--foreground)] hover:bg-[var(--sheet-hover)] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5 text-[13px] font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]"/>
              Privacy Policy
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-[var(--foreground)]/30"/>
          </Link>
          <Link
            href="/trademarks"
            className="flex items-center justify-between gap-3 py-3 px-1 -mx-1 rounded-lg text-[var(--foreground)]/85 hover:text-[var(--foreground)] hover:bg-[var(--sheet-hover)] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5 text-[13px] font-medium">
              <PenLine className="w-3.5 h-3.5 text-[var(--accent)]"/>
              Trademarks &amp; Branding
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-[var(--foreground)]/30"/>
          </Link>
        </SettingsSection>

        {/* About */}
        <p className="text-xs text-[var(--foreground)]/50 leading-relaxed pb-2">
          <span className="font-medium text-[var(--foreground)]/80">{siteConfig.name} v{siteConfig.version}</span> &mdash; built with privacy in mind. No telemetry, no ad trackers, no profile logging. Preferences stay on your device.
        </p>
      </div>
    );
}
