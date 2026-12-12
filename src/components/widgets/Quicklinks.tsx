"use client";
import { useEffect, useId, useLayoutEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { Pencil } from "lucide-react";
import Plus from "@/components/icons/plus.svg?react";
import X from "@/components/icons/x.svg?react";
import TrashIcon from "@/components/icons/trash.svg?react";
import { type Quicklink } from "@/utils/quicklinks";
import { useQuicklinksManager } from "@/utils/useQuicklinksManager";
import type { QuicklinksShape } from "@/utils/settingsSchema";
import Favicon from "@/components/shared/Favicon";
import { sanitizeUrl } from "@/utils/url";

function getItemShapeClass(shape: QuicklinksShape): string {
    switch (shape) {
        case "sharp":
            return "rounded-lg";
        case "rounded":
            return "rounded-xl";
        case "pill":
        default:
            return "rounded-full";
    }
}

function getDockShapeClass(shape: QuicklinksShape): string {
    switch (shape) {
        case "sharp":
            return "rounded-xl";
        case "rounded":
            return "rounded-2xl";
        case "pill":
        default:
            return "rounded-[26px]";
    }
}

function hasOpenModalDialog(): boolean {
    if (typeof document === "undefined")
        return false;
    const dialogs = document.querySelectorAll('[role="dialog"], dialog[open]');
    for (const el of dialogs) {
        if (!el.closest("[inert]"))
            return true;
    }
    return false;
}

export default function Quicklinks() {
    const [mounted, setMounted] = useState(false);
    const { showQuicklinks, quicklinksStyle = "pills", quicklinksShape = "pill", showKeycaps = true, showLabels, showAddButton, quicklinks: links, addOrEditLink, deleteLink, reorderLink } = useQuicklinksManager();
    const linksRef = useRef<Quicklink[]>(links);
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    const draggedIndexRef = useRef<number | null>(null);
    const draggedIdRef = useRef<string | null>(null);
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
    const dragOverIndexRef = useRef<number | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingLink, setEditingLink] = useState<Quicklink | null>(null);
    const [nameInput, setNameInput] = useState("");
    const [urlInput, setUrlInput] = useState("");
    const [iconTypeInput, setIconTypeInput] = useState<"auto" | "emoji" | "text">("auto");
    const [customIconInput, setCustomIconInput] = useState("");
    const [modalError, setModalError] = useState<string | null>(null);
    const dialogId = useId();
    const modalRef = useRef<HTMLDialogElement>(null);
    const openerRef = useRef<HTMLButtonElement | null>(null);
    const quicklinksRef = useRef<HTMLDivElement>(null);
    const nameInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        linksRef.current = links;
    }, [links]);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!showQuicklinks)
            return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (modalRef.current?.open || e.isComposing || hasOpenModalDialog())
                return;
            const activeEl = document.activeElement;
            const tag = activeEl?.tagName;
            const isInput = tag === "INPUT" ||
                tag === "TEXTAREA" ||
                tag === "SELECT" ||
                (activeEl instanceof HTMLElement && activeEl.isContentEditable) ||
                activeEl?.getAttribute("contenteditable") === "true";
            if (isInput || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey)
                return;
            const num = parseInt(e.key, 10);
            if (!isNaN(num) && num >= 1 && num <= 9) {
                const linkIndex = num - 1;
                const currentLinks = linksRef.current;
                const targetLink = currentLinks[linkIndex];
                if (targetLink) {
                    const safeTarget = sanitizeUrl(targetLink.url, { allowHash: true, allowRelative: true });
                    if (safeTarget) {
                        e.preventDefault();
                        window.location.href = safeTarget;
                    }
                }
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [showQuicklinks]);

    const openAddModal = (e: React.MouseEvent<HTMLButtonElement>) => {
        openerRef.current = e.currentTarget;
        setEditingLink(null);
        setNameInput("");
        setUrlInput("");
        setIconTypeInput("auto");
        setCustomIconInput("");
        setModalError(null);
        setIsModalOpen(true);
    };

    const openEditModal = (link: Quicklink, opener: HTMLButtonElement) => {
        openerRef.current = opener;
        setEditingLink(link);
        setNameInput(link.title);
        setUrlInput(link.url);
        setIconTypeInput(link.iconType || "auto");
        setCustomIconInput(link.customIcon || "");
        setModalError(null);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        modalRef.current?.close();
        setIsModalOpen(false);
        setEditingLink(null);
        setNameInput("");
        setUrlInput("");
        setIconTypeInput("auto");
        setCustomIconInput("");
        setModalError(null);
    };

    useLayoutEffect(() => {
        const modal = modalRef.current;
        if (modal && !modal.open) {
            modal.showModal();
            nameInputRef.current?.focus();
        }
        if (!isModalOpen && openerRef.current) {
            const opener = openerRef.current;
            openerRef.current = null;
            opener.focus({ preventScroll: true });
            if (document.activeElement !== opener) {
                quicklinksRef.current?.focus({ preventScroll: true });
            }
        }
    }, [isModalOpen, showQuicklinks, quicklinksStyle]);

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (!nameInput.trim() || !urlInput.trim())
            return;
        const result = addOrEditLink(nameInput.trim(), urlInput.trim(), iconTypeInput, customIconInput.trim(), editingLink?.id);
        if (!result.success) {
            setModalError(result.error || "Could not save shortcut.");
            return;
        }
        closeModal();
    };

    const handleDelete = () => {
        if (!editingLink)
            return;
        if (!deleteLink(editingLink.id)) {
            setModalError("Could not delete shortcut. Browser storage may be full or unavailable. Free up space and try again.");
            return;
        }
        closeModal();
    };

    const handleDragStart = (e: React.DragEvent, index: number) => {
        setDraggedIndex(index);
        draggedIndexRef.current = index;
        draggedIdRef.current = linksRef.current[index]?.id ?? null;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", index.toString());
    };

    const handleDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        if (draggedIndexRef.current === null || draggedIndexRef.current === index)
            return;
        if (dragOverIndexRef.current === index)
            return;
        setDragOverIndex(index);
        dragOverIndexRef.current = index;
    };

    const handleDragEnd = () => {
        setDraggedIndex(null);
        setDragOverIndex(null);
        draggedIndexRef.current = null;
        draggedIdRef.current = null;
        dragOverIndexRef.current = null;
    };

    const handleDrop = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        const sourceId = draggedIdRef.current;
        const targetId = linksRef.current[index]?.id ?? null;
        if (!sourceId || !targetId || sourceId === targetId)
            return;
        reorderLink(sourceId, targetId);
        setDraggedIndex(null);
        setDragOverIndex(null);
        draggedIndexRef.current = null;
        draggedIdRef.current = null;
        dragOverIndexRef.current = null;
    };

    if (!mounted || !showQuicklinks)
        return null;

    const itemShape = getItemShapeClass(quicklinksShape);
    const dockShape = getDockShapeClass(quicklinksShape);

    const renderModal = () => {
        if (!isModalOpen || !mounted || typeof document === "undefined")
            return null;
        return createPortal(<dialog ref={modalRef} aria-labelledby={`${dialogId}-title`} onCancel={(e) => {
                e.preventDefault();
                closeModal();
            }} onKeyDown={(e) => e.stopPropagation()} onMouseDown={(e) => {
                if (e.target === e.currentTarget) {
                    e.preventDefault();
                    closeModal();
                }
            }} className="fixed inset-0 m-0 h-full w-full max-h-none max-w-none items-end sm:items-center justify-center bg-[#030307]/72 sm:p-4 backdrop:bg-transparent animate-fade-in open:flex">
        <div className="w-full max-w-sm max-h-[88dvh] sm:max-h-[85dvh] overflow-y-auto rounded-t-[24px] sm:rounded-2xl settings-modal-surface p-6 flex flex-col gap-4 animate-scale-up text-left relative pb-[max(1.5rem,var(--safe-area-bottom))] sm:pb-6">
          <button type="button" onClick={closeModal} aria-label="Close shortcut dialog" className="absolute top-4 right-4 p-1.5 rounded-full text-[var(--foreground)]/50 hover:text-[var(--foreground)] hover:bg-[var(--sheet-hover)] cursor-pointer transition-colors duration-200">
            <X className="w-4 h-4"/>
          </button>

          <h3 id={`${dialogId}-title`} className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
            {editingLink ? "Edit Shortcut" : "Add Shortcut"}
          </h3>

          {modalError && (<div role="alert" className="p-3 text-xs text-rose-500 bg-rose-500/10 rounded-xl border border-rose-500/20">
              {modalError}
            </div>)}

          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${dialogId}-name`} className="text-[11px] font-medium tracking-wide uppercase text-[var(--foreground)]/50">
                Name
              </label>
              <input id={`${dialogId}-name`} ref={nameInputRef} type="text" placeholder="e.g. GitHub" value={nameInput} onChange={(e) => setNameInput(e.target.value)} required maxLength={20} className="w-full h-11 sm:h-9 px-3.5 rounded-lg bg-[var(--foreground)]/5 border border-[var(--glass-border)] text-base sm:text-sm text-[var(--foreground)] placeholder-[var(--foreground)]/30 focus:outline-none focus:border-[var(--accent)] focus:bg-[var(--foreground)]/8 transition-colors duration-200"/>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${dialogId}-url`} className="text-[11px] font-medium tracking-wide uppercase text-[var(--foreground)]/50">
                URL
              </label>
              <input id={`${dialogId}-url`} type="text" inputMode="url" placeholder="e.g. https://github.com" value={urlInput} onChange={(e) => {
                setUrlInput(e.target.value);
                if (modalError)
                    setModalError(null);
            }} required className="w-full h-11 sm:h-9 px-3.5 rounded-lg bg-[var(--foreground)]/5 border border-[var(--glass-border)] text-base sm:text-sm text-[var(--foreground)] placeholder-[var(--foreground)]/30 focus:outline-none focus:border-[var(--accent)] focus:bg-[var(--foreground)]/8 transition-colors duration-200"/>
            </div>

            <div className="flex flex-col gap-1.5">
              <span id={`${dialogId}-icon-style`} className="text-[11px] font-medium tracking-wide uppercase text-[var(--foreground)]/50">
                Icon Style
              </span>
              <div role="group" aria-labelledby={`${dialogId}-icon-style`} className="flex gap-1.5 bg-[var(--foreground)]/5 p-1 rounded-lg border border-[var(--glass-border)]">
                <button type="button" aria-pressed={iconTypeInput === "auto"} onClick={() => setIconTypeInput("auto")} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95 cursor-pointer ${iconTypeInput === "auto"
                ? "bg-[var(--accent)] text-[var(--background)] font-semibold shadow-sm"
                : "text-[var(--foreground)]/60 hover:text-[var(--foreground)]"}`}>
                  Auto Favicon
                </button>
                <button type="button" aria-pressed={iconTypeInput === "emoji"} onClick={() => setIconTypeInput("emoji")} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95 cursor-pointer ${iconTypeInput === "emoji"
                ? "bg-[var(--accent)] text-[var(--background)] font-semibold shadow-sm"
                : "text-[var(--foreground)]/60 hover:text-[var(--foreground)]"}`}>
                  Emoji
                </button>
                <button type="button" aria-pressed={iconTypeInput === "text"} onClick={() => setIconTypeInput("text")} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95 cursor-pointer ${iconTypeInput === "text"
                ? "bg-[var(--accent)] text-[var(--background)] font-semibold shadow-sm"
                : "text-[var(--foreground)]/60 hover:text-[var(--foreground)]"}`}>
                  Badge
                </button>
              </div>
            </div>

            {iconTypeInput !== "auto" && (<div className="flex flex-col gap-1.5 animate-liquid-drop">
                <label htmlFor={`${dialogId}-custom-icon`} className="text-[11px] font-medium tracking-wide uppercase text-[var(--foreground)]/50">
                  {iconTypeInput === "emoji" ? "Emoji Icon" : "Badge Text (1-2 chars)"}
                </label>
                <input id={`${dialogId}-custom-icon`} type="text" placeholder={iconTypeInput === "emoji" ? "e.g. \ud83d\ude80 or \ud83d\udcbb" : "e.g. GH"} value={customIconInput} onChange={(e) => setCustomIconInput(e.target.value)} maxLength={iconTypeInput === "emoji" ? 16 : 2} className="w-full h-11 sm:h-9 px-3.5 rounded-lg bg-[var(--foreground)]/5 border border-[var(--glass-border)] text-base sm:text-sm text-[var(--foreground)] placeholder-[var(--foreground)]/30 focus:outline-none focus:border-[var(--accent)] focus:bg-[var(--foreground)]/8 transition-colors duration-200"/>
              </div>)}

            <div className="flex items-center justify-between gap-3 mt-2">
              {editingLink ? (<button type="button" onClick={handleDelete} className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-500 hover:text-rose-400 bg-rose-500/10 hover:bg-rose-500/15 rounded-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95 cursor-pointer">
                  <TrashIcon className="w-3.5 h-3.5"/>
                  Delete
                </button>) : (<div />)}

              <div className="flex gap-2">
                <button type="button" onClick={closeModal} className="px-4 py-2 text-xs font-semibold text-[var(--foreground)]/70 hover:text-[var(--foreground)] border border-[var(--glass-border)] rounded-xl hover:bg-[var(--foreground)]/5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 text-xs font-semibold bg-[var(--accent)] text-[var(--background)] hover:bg-[var(--accent)]/90 rounded-xl hover:shadow-[0_0_14px_var(--accent-glow)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95 cursor-pointer">
                  Save
                </button>
              </div>
            </div>
          </form>
        </div>
      </dialog>, document.body);
    };

    if (links.length === 0 && !showAddButton) {
        return renderModal();
    }

    const safeHref = (rawUrl: string) => sanitizeUrl(rawUrl, { allowHash: true, allowRelative: true }) ?? "#";

    if (quicklinksStyle === "dock") {
        return (<div ref={quicklinksRef} tabIndex={-1} className="w-full flex items-center justify-center py-1 select-none animate-fade-in-up">
        <div className={`quicklink-shelf inline-flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 px-2 py-1.5 w-fit max-w-full sm:max-w-xl ${dockShape}`}>
          {links.map((link, index) => {
                const isDragging = index === draggedIndex;
                const isOver = index === dragOverIndex;
                return (<div key={link.id} draggable onDragStart={(e) => handleDragStart(e, index)} onDragOver={(e) => handleDragOver(e, index)} onDragEnd={handleDragEnd} onDrop={(e) => handleDrop(e, index)} className="relative group/slot shrink-0">
                <a href={safeHref(link.url)} aria-label={link.title} className={`quicklink-shelf-item relative w-10 h-10 flex items-center justify-center cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-95 ${itemShape} ${isDragging ? "opacity-35 scale-90" : "opacity-100"} ${isOver
                        ? "!bg-[var(--accent)]/20 ring-1 ring-[var(--accent)] shadow-[0_0_16px_var(--accent-glow)] scale-105"
                        : "group-hover/slot:-translate-y-0.5"}`}>
                  <span className="flex items-center justify-center transition-transform duration-200 ease-[cubic-bezier(0.34,1.35,0.64,1)] group-hover/slot:scale-110">
                    <Favicon link={link} size="sm"/>
                  </span>
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[var(--accent)] opacity-0 scale-50 group-hover/slot:opacity-100 group-hover/slot:scale-100 group-focus-within/slot:opacity-100 group-focus-within/slot:scale-100 transition-all duration-200"/>
                </a>

                <button type="button" onClick={(e) => openEditModal(link, e.currentTarget)} className="sm:hidden absolute -top-1 -right-1 p-1 rounded-full bg-[var(--solid-bg)] border border-[var(--glass-border)] text-[var(--foreground)]/55 active:text-[var(--accent)] cursor-pointer shadow-xs" aria-label={`Edit ${link.title}`}>
                  <Pencil className="w-2.5 h-2.5"/>
                </button>

                <div className="hidden sm:flex flex-col items-center absolute bottom-full left-1/2 -translate-x-1/2 pb-2 opacity-0 translate-y-1 pointer-events-none group-hover/slot:opacity-100 group-hover/slot:translate-y-0 group-hover/slot:pointer-events-auto group-focus-within/slot:opacity-100 group-focus-within/slot:translate-y-0 group-focus-within/slot:pointer-events-auto transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] z-30">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[var(--glass-bg-dropdown)] backdrop-blur-xl border border-[var(--glass-border)] shadow-[0_10px_24px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)] whitespace-nowrap">
                    <span className="text-[11px] font-medium text-[var(--foreground)]">{link.title}</span>
                    {showKeycaps && index < 9 && (<>
                        <span aria-hidden="true" className="text-[var(--foreground)]/30 text-[10px]">&middot;</span>
                        <span className="text-[10px] font-mono tabular-nums font-medium text-[var(--accent)]">
                          {index + 1}
                        </span>
                      </>)}
                    <button type="button" onClick={(e) => openEditModal(link, e.currentTarget)} className="ml-0.5 p-0.5 rounded-md text-[var(--foreground)]/40 hover:text-[var(--accent)] hover:bg-[var(--foreground)]/8 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]" aria-label={`Edit ${link.title}`} title="Edit shortcut">
                      <Pencil className="w-2.5 h-2.5"/>
                    </button>
                  </div>
                </div>
              </div>);
            })}

          {showAddButton && links.length < 12 && (<>
              {links.length > 0 && (<span aria-hidden="true" className="w-[1px] h-5 bg-[var(--divider)] mx-0.5 shrink-0"/>)}
              <button type="button" onClick={openAddModal} aria-label="Add Link" title="Add Link" className={`quicklink-shelf-item group/add w-10 h-10 flex items-center justify-center text-[var(--foreground)]/50 hover:text-[var(--accent)] hover:-translate-y-0.5 active:scale-95 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${itemShape}`}>
                <Plus className="w-4 h-4 transition-transform duration-250 group-hover/add:rotate-90"/>
              </button>
            </>)}
        </div>
        {renderModal()}
      </div>);
    }

    if (quicklinksStyle === "grid") {
        return (<div ref={quicklinksRef} tabIndex={-1} className="w-full max-w-xl mx-auto flex flex-wrap items-start justify-center gap-x-3 gap-y-4 sm:gap-x-5 sm:gap-y-5 py-1 select-none animate-fade-in-up">
        {links.map((link, index) => {
                const isDragging = index === draggedIndex;
                const isOver = index === dragOverIndex;
                return (<div key={link.id} draggable onDragStart={(e) => handleDragStart(e, index)} onDragOver={(e) => handleDragOver(e, index)} onDragEnd={handleDragEnd} onDrop={(e) => handleDrop(e, index)} className={`relative group flex flex-col items-center w-[72px] sm:w-[84px] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${isDragging ? "opacity-35 scale-90" : "opacity-100"}`}>
              <a href={safeHref(link.url)} aria-label={!showLabels ? link.title : undefined} className="w-full flex flex-col items-center cursor-pointer outline-none group/link">
                <div className={`quicklink-tile-disc w-12 h-12 sm:w-[52px] sm:h-[52px] flex items-center justify-center relative ${itemShape} group-hover:-translate-y-0.5 group-hover:scale-[1.05] group-focus-visible/link:ring-2 group-focus-visible/link:ring-[var(--accent)] group-active/link:scale-95 ${isOver
                        ? "!bg-[var(--accent)]/20 !border-[var(--accent)] shadow-[0_0_20px_var(--accent-glow)] scale-105"
                        : ""}`}>
                  <span className="flex items-center justify-center transition-transform duration-250 ease-[cubic-bezier(0.34,1.35,0.64,1)] group-hover:scale-105">
                    <Favicon link={link} size="md"/>
                  </span>

                  {showKeycaps && index < 9 && (<span aria-hidden="true" className="absolute -bottom-1 -left-1 min-w-[18px] h-[18px] px-1 inline-flex items-center justify-center rounded-full bg-[var(--solid-bg)]/90 border border-[var(--glass-border)] text-[9px] font-mono tabular-nums font-medium text-[var(--foreground)]/60 group-hover:text-[var(--accent)] group-hover:border-[var(--accent)]/40 transition-colors pointer-events-none shadow-xs">
                      {index + 1}
                    </span>)}
                </div>

                {showLabels && (<span className="quicklink-label mt-2 text-xs font-normal tracking-wide text-[var(--foreground)]/80 group-hover:text-[var(--foreground)] text-center truncate max-w-full px-1 transition-colors duration-200">
                    {link.title}
                  </span>)}
              </a>

              <button type="button" onClick={(e) => openEditModal(link, e.currentTarget)} className="absolute -top-1 right-2 sm:right-3 opacity-80 sm:opacity-0 sm:scale-90 sm:group-hover:opacity-100 sm:group-hover:scale-100 sm:group-focus-within:opacity-100 sm:group-focus-within:scale-100 focus-visible:opacity-100 focus-visible:scale-100 transition-all duration-200 p-1 rounded-full bg-[var(--solid-bg)] border border-[var(--glass-border)] text-[var(--foreground)]/50 hover:text-[var(--accent)] hover:border-[var(--accent)]/40 cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]" aria-label={`Edit ${link.title}`} title="Edit shortcut">
                <Pencil className="w-2.5 h-2.5"/>
              </button>
            </div>);
            })}

        {showAddButton && links.length < 12 && (<button type="button" onClick={openAddModal} aria-label="Add Link" className="group flex flex-col items-center select-none w-[72px] sm:w-[84px] cursor-pointer outline-none">
            <div className={`w-12 h-12 sm:w-[52px] sm:h-[52px] flex items-center justify-center border border-dashed border-[var(--foreground)]/15 group-hover:border-[var(--accent)]/50 group-focus-visible:border-[var(--accent)] group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent)] bg-[var(--foreground)]/[0.025] group-hover:bg-[var(--foreground)]/[0.06] text-[var(--foreground)]/45 group-hover:text-[var(--accent)] group-hover:-translate-y-0.5 group-hover:scale-[1.05] group-active:scale-95 transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] ${itemShape}`}>
              <Plus className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-300 group-hover:rotate-90"/>
            </div>
            {showLabels && (<span className="quicklink-label mt-2 text-xs font-normal tracking-wide text-[var(--foreground)]/50 group-hover:text-[var(--accent)] text-center transition-colors duration-200">
                Add Link
              </span>)}
          </button>)}
        {renderModal()}
      </div>);
    }

    return (<div ref={quicklinksRef} tabIndex={-1} className="w-full max-w-2xl mx-auto flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 py-1 select-none animate-fade-in-up">
      {links.map((link, index) => {
            const isDragging = index === draggedIndex;
            const isOver = index === dragOverIndex;
            const hasKeycap = showKeycaps && index < 9;
            return (<div key={link.id} draggable onDragStart={(e) => handleDragStart(e, index)} onDragOver={(e) => handleDragOver(e, index)} onDragEnd={handleDragEnd} onDrop={(e) => handleDrop(e, index)} className={`relative group flex items-center transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${isDragging ? "opacity-35 scale-95" : "opacity-100"}`}>
            <a href={safeHref(link.url)} aria-label={!showLabels ? link.title : undefined} className={`quicklink-pill h-9 flex items-center cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[0.97] ${showLabels
                    ? `gap-2 pl-2.5 ${hasKeycap ? "pr-3" : "pr-3.5"}`
                    : "gap-1.5 px-2.5"} ${itemShape} ${isOver
                    ? "!bg-[var(--accent)]/20 !border-[var(--accent)] shadow-[0_0_18px_var(--accent-glow)] scale-105"
                    : "group-hover:-translate-y-0.5"}`}>
              <span className="shrink-0 w-5 h-5 flex items-center justify-center transition-transform duration-200 ease-[cubic-bezier(0.34,1.35,0.64,1)] group-hover:scale-110">
                <Favicon link={link} size="sm"/>
              </span>

              {showLabels && (<span className="text-xs font-medium tracking-tight text-[var(--foreground)]/85 group-hover:text-[var(--foreground)] truncate max-w-[104px] sm:max-w-[136px] transition-colors duration-200">
                  {link.title}
                </span>)}

              {hasKeycap && (<span aria-hidden="true" className="inline-flex items-center justify-center text-[10px] font-mono tabular-nums font-medium text-[var(--foreground)]/50 group-hover:text-[var(--accent)] transition-colors select-none pointer-events-none pl-1.5 border-l border-[var(--divider)] leading-none">
                  {index + 1}
                </span>)}
            </a>

            <button type="button" onClick={(e) => openEditModal(link, e.currentTarget)} className="absolute -top-1.5 -right-1.5 opacity-80 sm:opacity-0 sm:scale-90 sm:group-hover:opacity-100 sm:group-hover:scale-100 sm:group-focus-within:opacity-100 sm:group-focus-within:scale-100 focus-visible:opacity-100 focus-visible:scale-100 p-1 rounded-full bg-[var(--solid-bg)] border border-[var(--glass-border)] text-[var(--foreground)]/50 hover:text-[var(--accent)] hover:border-[var(--accent)]/40 shadow-sm transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]" aria-label={`Edit ${link.title}`} title="Edit shortcut">
              <Pencil className="w-2.5 h-2.5"/>
            </button>
          </div>);
        })}

      {showAddButton && links.length < 12 && (<button type="button" onClick={openAddModal} aria-label="Add Link" className={`group h-9 flex items-center gap-1.5 ${showLabels ? "px-3.5" : "w-9 justify-center"} select-none border border-dashed border-[var(--foreground)]/15 bg-[var(--foreground)]/[0.025] hover:border-[var(--accent)]/55 hover:bg-[var(--foreground)]/[0.06] text-[var(--foreground)]/45 hover:text-[var(--accent)] hover:-translate-y-0.5 hover:shadow-[0_0_14px_var(--accent-glow)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${itemShape}`}>
          <Plus className="w-3.5 h-3.5 transition-transform duration-300 group-hover:rotate-90"/>
          {showLabels && <span className="quicklink-label text-xs font-medium">Add Link</span>}
        </button>)}

      {renderModal()}
    </div>);
}
