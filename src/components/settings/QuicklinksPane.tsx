"use client";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import PlusIcon from "@/components/icons/plus.svg?react";
import ArrowUp from "@/components/icons/arrow-up.svg?react";
import ArrowDown from "@/components/icons/arrow-down.svg?react";
import PencilIcon from "@/components/icons/pencil.svg?react";
import TrashIcon from "@/components/icons/trash.svg?react";
import Favicon from "@/components/shared/Favicon";
import {
    SettingsPreviewCard,
    SettingsRow,
    SettingsSection,
    SettingsSegmented,
    SettingsSwitch,
} from "./primitives";
import type { Quicklink } from "@/utils/quicklinks";
import type { QuicklinksStyle, QuicklinksShape } from "@/utils/settingsSchema";
import type { QuicklinksManager } from "./types";

interface QuicklinksPaneProps {
    quicklinksManager: QuicklinksManager;
}

const shortcutInputClass = "h-11 sm:h-9 min-w-0 w-full px-3 rounded-lg bg-[var(--foreground)]/[0.04] border border-[var(--glass-border)] text-base sm:text-[13px] text-[var(--foreground)] placeholder-[var(--foreground)]/30 focus:outline-none focus:border-[var(--accent)] transition-colors";
const shortcutActionClass = "grid h-11 min-w-11 place-items-center rounded-lg sm:h-7 sm:min-w-7 text-[var(--foreground)]/45 hover:bg-[var(--sheet-hover)] disabled:opacity-20 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)]";

export default function QuicklinksPane({ quicklinksManager }: QuicklinksPaneProps) {
    const formId = useId();
    const formHeadingRef = useRef<HTMLHeadingElement>(null);
    const listHeadingRef = useRef<HTMLSpanElement>(null);
    const addShortcutRef = useRef<HTMLButtonElement>(null);
    const editShortcutRef = useRef<HTMLButtonElement>(null);
    const returnFocusRef = useRef(false);
    const [isEditingShortcut, setIsEditingShortcut] = useState(false);
    const [editingShortcutId, setEditingShortcutId] = useState<string | null>(null);
    const [shortcutNameInput, setShortcutNameInput] = useState("");
    const [shortcutUrlInput, setShortcutUrlInput] = useState("");
    const [shortcutIconTypeInput, setShortcutIconTypeInput] = useState<"auto" | "emoji" | "text">("auto");
    const [shortcutCustomIconInput, setShortcutCustomIconInput] = useState("");
    const [shortcutError, setShortcutError] = useState<string | null>(null);

    useLayoutEffect(() => {
        if (isEditingShortcut) {
            returnFocusRef.current = true;
            formHeadingRef.current?.focus();
        }
        else if (returnFocusRef.current) {
            returnFocusRef.current = false;
            const opener = editingShortcutId ? editShortcutRef.current : addShortcutRef.current;
            (opener && !opener.disabled ? opener : listHeadingRef.current)?.focus();
        }
    }, [isEditingShortcut, editingShortcutId]);

    const openAddShortcut = () => {
        setEditingShortcutId(null);
        setShortcutNameInput("");
        setShortcutUrlInput("");
        setShortcutIconTypeInput("auto");
        setShortcutCustomIconInput("");
        setShortcutError(null);
        setIsEditingShortcut(true);
    };

    const openEditShortcut = (link: Quicklink) => {
        setEditingShortcutId(link.id);
        setShortcutNameInput(link.title);
        setShortcutUrlInput(link.url);
        setShortcutIconTypeInput(link.iconType || "auto");
        setShortcutCustomIconInput(link.customIcon || "");
        setShortcutError(null);
        setIsEditingShortcut(true);
    };

    const handleSaveShortcut = (e: React.FormEvent) => {
        e.preventDefault();
        const saved = quicklinksManager.addOrEditLink(
            shortcutNameInput,
            shortcutUrlInput,
            shortcutIconTypeInput,
            shortcutCustomIconInput,
            editingShortcutId
        );
        if (!saved) {
            setShortcutError(!editingShortcutId && quicklinksManager.quicklinks.length >= 12
                ? "Maximum of 12 shortcuts reached."
                : "Please enter a valid shortcut name and http:// or https:// URL.");
            return;
        }
        setShortcutError(null);
        setIsEditingShortcut(false);
    };

    const activeShape = quicklinksManager.quicklinksShape || "pill";
    const previewItemShape = activeShape === "sharp"
        ? "rounded-[3px]"
        : activeShape === "rounded"
            ? "rounded-[5px]"
            : "rounded-full";
    const previewDockShape = activeShape === "sharp"
        ? "rounded-[5px]"
        : activeShape === "rounded"
            ? "rounded-[9px]"
            : "rounded-full";
    const previewGridShape = activeShape === "sharp"
        ? "rounded-[3px]"
        : activeShape === "rounded"
            ? "rounded-[6px]"
            : "rounded-full";

    return (
      <div className="flex flex-col gap-6">
        <SettingsSection label="Display">
          <SettingsRow
            title="Enable Shortcuts Bar"
            description="Show quick links below the search bar"
            control={
              <SettingsSwitch
                checked={quicklinksManager.showQuicklinks}
                onChange={quicklinksManager.setShowQuicklinks}
                ariaLabel="Enable Shortcuts Bar"
              />
            }
          />
          <SettingsRow
            title="Show Shortcut Numbers (1–9)"
            description="Display keyboard hotkey hints on shortcuts"
            control={
              <SettingsSwitch
                checked={quicklinksManager.showKeycaps}
                onChange={quicklinksManager.setShowKeycaps}
                ariaLabel="Show Shortcut Numbers (1–9)"
              />
            }
          />
          <SettingsRow
            title="Show Text Labels"
            control={
              <SettingsSwitch
                checked={quicklinksManager.showLabels}
                onChange={quicklinksManager.setShowLabels}
                ariaLabel="Show Text Labels"
              />
            }
          />
          <SettingsRow
            title={<>Show &ldquo;+&rdquo; Add Button</>}
            control={
              <SettingsSwitch
                checked={quicklinksManager.showAddButton}
                onChange={quicklinksManager.setShowAddButton}
                ariaLabel="Show “+” Add Button"
              />
            }
          />
        </SettingsSection>

        <SettingsSection label="Layout" divided={false}>
          <div className="divide-y divide-[var(--divider)] border-y border-[var(--divider)]">
            <div data-anchor="quicklinks-style" className="flex flex-col gap-3 py-3.5">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-medium text-[var(--foreground)]/95">
                  Shortcuts Style
                </span>
                <span className="text-xs text-[var(--foreground)]/50">
                  Fluid pills, unified shelf, or quiet grid
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([
                    {
                        id: "pills" as const,
                        label: "Fluid Pills",
                        preview: (isSel: boolean) => (
                          <div className="flex flex-col items-center gap-1.5">
                            <div className="flex items-center gap-1">
                              <span
                                className={`h-[14px] px-1.5 border flex items-center gap-1 ${previewItemShape} ${
                                  isSel
                                    ? "border-[var(--accent)]/45 bg-[var(--accent)]/10"
                                    : "border-white/10 bg-white/[0.045]"
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${isSel ? "bg-[var(--accent)]" : "bg-[var(--foreground)]/60"}`}/>
                                <span className="w-3.5 h-[2.5px] rounded-full bg-[var(--foreground)]/70"/>
                                <span className="w-[1px] h-2 bg-white/12"/>
                                <span className="w-1 h-[2.5px] rounded-full bg-[var(--foreground)]/35"/>
                              </span>
                              <span className={`h-[14px] px-1.5 border border-white/10 bg-white/[0.04] flex items-center gap-1 ${previewItemShape}`}>
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--foreground)]/40"/>
                                <span className="w-3 h-[2.5px] rounded-full bg-[var(--foreground)]/45"/>
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className={`h-[14px] px-1.5 border border-white/10 bg-white/[0.04] flex items-center gap-1 ${previewItemShape}`}>
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--foreground)]/40"/>
                                <span className="w-4 h-[2.5px] rounded-full bg-[var(--foreground)]/45"/>
                              </span>
                              <span className={`h-[14px] w-[14px] border border-dashed border-white/18 flex items-center justify-center ${previewItemShape}`}>
                                <Plus className="w-2 h-2 text-[var(--foreground)]/40" strokeWidth={2.2}/>
                              </span>
                            </div>
                          </div>
                        ),
                    },
                    {
                        id: "dock" as const,
                        label: "Glass Shelf",
                        preview: (isSel: boolean) => (
                          <div className="relative flex flex-col items-center">
                            <div className="mb-1 px-1.5 py-[2px] rounded-full bg-[#0a0b14] border border-white/12 flex items-center gap-1 shadow-sm">
                              <span className="w-3.5 h-[2px] rounded-full bg-[var(--foreground)]/65"/>
                              <span className={`w-1 h-1 rounded-full ${isSel ? "bg-[var(--accent)]" : "bg-[var(--foreground)]/45"}`}/>
                            </div>
                            <div
                              className={`px-1.5 py-1 border flex items-center gap-1 ${previewDockShape} ${
                                isSel
                                  ? "border-[var(--accent)]/35 bg-white/[0.06]"
                                  : "border-white/12 bg-white/[0.045]"
                              }`}
                              style={{
                                boxShadow: "inset 0 1px 0 0 rgba(255,255,255,0.12), 0 6px 14px rgba(0,0,0,0.45)",
                              }}
                            >
                              <span className={`w-3 h-3 flex items-center justify-center ${previewItemShape}`}>
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--foreground)]/45"/>
                              </span>
                              <span
                                className={`relative w-3.5 h-3.5 -translate-y-[1px] flex items-center justify-center ${previewItemShape} ${
                                  isSel
                                    ? "bg-white/[0.12]"
                                    : "bg-white/[0.09]"
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${isSel ? "bg-[var(--accent)]" : "bg-[var(--foreground)]/80"}`}/>
                                <span className={`absolute bottom-[1px] w-1 h-[1.5px] rounded-full ${isSel ? "bg-[var(--accent)]" : "bg-[var(--foreground)]/60"}`}/>
                              </span>
                              <span className={`w-3 h-3 flex items-center justify-center ${previewItemShape}`}>
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--foreground)]/45"/>
                              </span>
                              <span className="w-[1px] h-2.5 bg-white/12 mx-0.5"/>
                              <span className={`w-3 h-3 flex items-center justify-center ${previewItemShape}`}>
                                <Plus className="w-2 h-2 text-[var(--foreground)]/45" strokeWidth={2.2}/>
                              </span>
                            </div>
                          </div>
                        ),
                    },
                    {
                        id: "grid" as const,
                        label: "Quiet Grid",
                        preview: (isSel: boolean) => (
                          <div className="flex items-center justify-center gap-2.5">
                            <div className="flex flex-col items-center gap-1.5">
                              <span className={`w-4 h-4 bg-white/[0.045] flex items-center justify-center ${previewGridShape}`}>
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--foreground)]/45"/>
                              </span>
                              <span className="w-3.5 h-[2.5px] rounded-full bg-[var(--foreground)]/40"/>
                            </div>
                            <div className="flex flex-col items-center gap-1.5">
                              <span
                                className={`relative w-4 h-4 border flex items-center justify-center ${previewGridShape} ${
                                  isSel
                                    ? "border-[var(--accent)]/50 bg-[var(--accent)]/14"
                                    : "border-white/14 bg-white/[0.08]"
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${isSel ? "bg-[var(--accent)]" : "bg-[var(--foreground)]/75"}`}/>
                                <span className="absolute -bottom-0.5 -left-0.5 w-1.5 h-1.5 rounded-full bg-[#0e0f1a] border border-white/15"/>
                              </span>
                              <span className="w-4 h-[2.5px] rounded-full bg-[var(--foreground)]/75"/>
                            </div>
                            <div className="flex flex-col items-center gap-1.5">
                              <span className={`w-4 h-4 bg-white/[0.045] flex items-center justify-center ${previewGridShape}`}>
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--foreground)]/45"/>
                              </span>
                              <span className="w-3 h-[2.5px] rounded-full bg-[var(--foreground)]/40"/>
                            </div>
                          </div>
                        ),
                    },
                ]).map((item) => {
                  const isSel = (quicklinksManager.quicklinksStyle || "pills") === item.id;
                  return (
                    <SettingsPreviewCard
                      key={item.id}
                      selected={isSel}
                      onClick={() => quicklinksManager.setQuicklinksStyle(item.id as QuicklinksStyle)}
                      label={item.label}
                      stageClassName="h-[58px]"
                      footerClassName="px-2.5 py-2"
                      preview={item.preview(isSel)}
                    />
                  );
                })}
              </div>
            </div>

            <div data-anchor="quicklinks-shape" className="flex items-center justify-between gap-4 py-3.5 max-sm:flex-col max-sm:items-start max-sm:gap-2.5">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-medium text-[var(--foreground)]/95">
                  Corner Shape
                </span>
                <span className="text-xs text-[var(--foreground)]/50">
                  Item &amp; container radius
                </span>
              </div>
              <SettingsSegmented
                ariaLabel="Corner Shape"
                value={quicklinksManager.quicklinksShape || "pill"}
                onChange={(val) => quicklinksManager.setQuicklinksShape(val as QuicklinksShape)}
                options={[
                    { id: "pill", label: "Pill" },
                    { id: "rounded", label: "Rounded" },
                    { id: "sharp", label: "Sharp" },
                ]}
              />
            </div>
          </div>
        </SettingsSection>

        {isEditingShortcut ? (
          <form onSubmit={handleSaveShortcut} className="flex flex-col gap-3.5 py-4 border-y border-[var(--divider)] animate-suggest-in">
            <h4 ref={formHeadingRef} tabIndex={-1} className="text-sm font-semibold text-[var(--foreground)] focus:outline-none">
              {editingShortcutId ? "Edit Shortcut" : "Add Shortcut"}
            </h4>

            {shortcutError && (
              <div role="alert" className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-lg">
                {shortcutError}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-name`} className="text-[11px] uppercase tracking-wider font-medium text-[var(--foreground)]/50">
                Name
              </label>
              <input
                id={`${formId}-name`}
                type="text"
                value={shortcutNameInput}
                onChange={(e) => {
                    setShortcutNameInput(e.target.value);
                    setShortcutError(null);
                }}
                placeholder="e.g. GitHub"
                required
                maxLength={20}
                className={shortcutInputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-url`} className="text-[11px] uppercase tracking-wider font-medium text-[var(--foreground)]/50">
                URL
              </label>
              <input
                id={`${formId}-url`}
                type="text"
                inputMode="url"
                value={shortcutUrlInput}
                onChange={(e) => {
                    setShortcutUrlInput(e.target.value);
                    setShortcutError(null);
                }}
                placeholder="https://github.com"
                required
                className={shortcutInputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span id={`${formId}-icon-style`} className="text-[11px] uppercase tracking-wider font-medium text-[var(--foreground)]/50">
                Icon Style
              </span>
              <div role="group" aria-labelledby={`${formId}-icon-style`} className="flex gap-0.5 bg-[var(--foreground)]/[0.05] p-0.5 rounded-lg border border-[var(--glass-border)]">
                {(["auto", "emoji", "text"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={shortcutIconTypeInput === mode}
                    onClick={() => setShortcutIconTypeInput(mode)}
                    className={`flex-1 min-h-[36px] sm:min-h-[28px] rounded-md text-xs sm:text-[11px] font-medium transition-colors cursor-pointer ${
                      shortcutIconTypeInput === mode
                        ? "bg-[var(--accent)] text-[var(--background)]"
                        : "text-[var(--foreground)]/60 hover:text-[var(--foreground)]"
                    }`}
                  >
                    {mode === "auto" ? "Favicon" : mode === "emoji" ? "Emoji" : "Badge"}
                  </button>
                ))}
              </div>
            </div>

            {shortcutIconTypeInput !== "auto" && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${formId}-custom-icon`} className="text-[11px] uppercase tracking-wider font-medium text-[var(--foreground)]/50">
                  {shortcutIconTypeInput === "emoji" ? "Emoji" : "Badge (1-2 chars)"}
                </label>
                <input
                  id={`${formId}-custom-icon`}
                  type="text"
                  value={shortcutCustomIconInput}
                  onChange={(e) => setShortcutCustomIconInput(e.target.value)}
                  placeholder={shortcutIconTypeInput === "emoji" ? "🚀" : "GH"}
                  maxLength={shortcutIconTypeInput === "emoji" ? 16 : 2}
                  className={shortcutInputClass}
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                    setShortcutError(null);
                    setIsEditingShortcut(false);
                }}
                className="h-10 sm:h-8 px-3 text-xs font-medium text-[var(--foreground)]/70 hover:text-[var(--foreground)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 sm:h-8 px-4 text-xs font-semibold bg-[var(--accent)] text-[var(--background)] rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        ) : (
          <SettingsSection
            divided={false}
            action={
              <div className="flex items-center justify-between w-full">
                <span
                  ref={listHeadingRef}
                  tabIndex={-1}
                  className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--foreground)]/45 focus:outline-none"
                >
                  Shortcuts List ({quicklinksManager.quicklinks.length}/12)
                </span>
                <button
                  ref={addShortcutRef}
                  type="button"
                  onClick={openAddShortcut}
                  disabled={quicklinksManager.quicklinks.length >= 12}
                  className="inline-flex items-center gap-1 h-8 sm:h-7 px-2.5 text-xs font-medium bg-[var(--accent)] text-[var(--background)] hover:opacity-90 disabled:opacity-40 rounded-lg transition-opacity cursor-pointer"
                >
                  <PlusIcon className="w-3.5 h-3.5"/> Add Link
                </button>
              </div>
            }
          >
            <div className="divide-y divide-[var(--divider)] border-y border-[var(--divider)]">
              {quicklinksManager.quicklinks.map((link, idx) => (
                <div
                  key={link.id}
                  className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-2 py-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Favicon link={link} size="sm"/>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[13px] font-medium text-[var(--foreground)]/95 [overflow-wrap:anywhere] sm:truncate">
                        {link.title}
                      </span>
                      <span className="text-[11px] font-mono text-[var(--foreground)]/40 truncate">
                        {link.url}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1 shrink-0 sm:flex sm:items-center sm:gap-0.5">
                    <button
                      type="button"
                      onClick={() => quicklinksManager.moveLink(idx, "up")}
                      disabled={idx === 0}
                      className={`${shortcutActionClass} hover:text-[var(--accent)]`}
                      aria-label={`Move ${link.title} up`}
                      title="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5"/>
                    </button>
                    <button
                      type="button"
                      onClick={() => quicklinksManager.moveLink(idx, "down")}
                      disabled={idx === quicklinksManager.quicklinks.length - 1}
                      className={`${shortcutActionClass} hover:text-[var(--accent)]`}
                      aria-label={`Move ${link.title} down`}
                      title="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5"/>
                    </button>
                    <button
                      ref={link.id === editingShortcutId ? editShortcutRef : undefined}
                      type="button"
                      onClick={() => openEditShortcut(link)}
                      className={`${shortcutActionClass} hover:text-[var(--accent)]`}
                      aria-label={`Edit ${link.title}`}
                      title="Edit"
                    >
                      <PencilIcon className="w-3.5 h-3.5"/>
                    </button>
                    <button
                      type="button"
                      onClick={() => quicklinksManager.deleteLink(link.id)}
                      className={`${shortcutActionClass} hover:text-rose-400`}
                      aria-label={`Delete ${link.title}`}
                      title="Delete"
                    >
                      <TrashIcon className="w-3.5 h-3.5"/>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </SettingsSection>
        )}
      </div>
    );
}
