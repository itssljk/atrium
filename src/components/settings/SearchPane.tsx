"use client";
import { useState, useRef, useMemo, useEffect, useId, useCallback } from "react";
import { ShieldCheck, Leaf, Eye, Wrench } from "lucide-react";
import TrashIcon from "@/components/icons/trash.svg?react";
import PlusIcon from "@/components/icons/plus.svg?react";
import PencilIcon from "@/components/icons/pencil.svg?react";
import X from "@/components/icons/x.svg?react";
import ArrowUp from "@/components/icons/arrow-up.svg?react";
import ArrowDown from "@/components/icons/arrow-down.svg?react";
import Search from "@/components/icons/search.svg?react";
import ChevronRight from "@/components/icons/chevron-right.svg?react";
import { SEARCH_BANGS, faviconUrl } from "@/config/searchEngines";
import { CUSTOM_ENGINE_MAX, CUSTOM_BANGS_MAX, type CustomEngine, type CustomBang } from "@/settings/types";
import {
    SettingsModal,
    SettingsRow,
    SettingsSection,
    SettingsSwitch,
} from "./primitives";
import type { SearchManager } from "./types";

interface SearchPaneProps {
    search: SearchManager;
    drawerOpen: boolean;
}

function PrivacyIcon({ level }: { level?: string }) {
    const cls = "w-3 h-3 shrink-0";
    switch (level) {
        case "private":
            return <ShieldCheck className={`${cls} text-[var(--accent)]`} strokeWidth={1.9}/>;
        case "eco":
            return <Leaf className={`${cls} text-[var(--accent)]`} strokeWidth={1.9}/>;
        case "custom":
            return <Wrench className={`${cls} text-[var(--foreground)]/50`} strokeWidth={1.9}/>;
        default:
            return <Eye className={`${cls} text-[var(--foreground)]/50`} strokeWidth={1.9}/>;
    }
}

function PrivacyBadge({ id, level, label, detail }: {
    id: string;
    level?: string;
    label?: string;
    detail?: string;
}) {
    const text = label || "Standard";
    const isHighlighted = level === "private" || level === "eco";
    return (
      <span
        id={id}
        aria-label={`Privacy: ${text}`}
        title={detail ? `${text}: ${detail}` : text}
        className={`inline-flex items-center gap-1 shrink-0 text-[11px] leading-none select-none ${
          isHighlighted
            ? "font-medium text-[var(--accent)]"
            : "text-[var(--foreground)]/55"
        }`}
      >
        <PrivacyIcon level={level}/>
        <span>{text}</span>
      </span>
    );
}

const inputCls = "w-full h-11 sm:h-9 px-3 rounded-lg bg-[var(--foreground)]/[0.04] border border-[var(--glass-border)] text-base sm:text-[13px] text-[var(--foreground)] placeholder-[var(--foreground)]/35 focus:outline-none focus:border-[var(--accent)] transition-colors";
const actionBtnCls = "w-10 h-10 sm:w-7 sm:h-7 flex items-center justify-center rounded-lg text-[var(--foreground)]/55 hover:bg-[var(--sheet-hover)] disabled:opacity-20 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)]";

export default function SearchPane({ search, drawerOpen }: SearchPaneProps) {
    const formId = useId();
    const providerGroupId = useId();
    const selectedProviderRef = useRef<HTMLInputElement>(null);
    const modalOpenerRef = useRef<HTMLElement | null>(null);
    const [failedFavicons, setFailedFavicons] = useState<Record<string, boolean>>({});
    const selectedProvider = search.availableEngines.find((engine) => engine.id === search.searchEngineId)
        ?? search.availableEngines[0];

    const builtInEngines = useMemo(
        () => search.availableEngines.filter((engine) => engine.privacyLevel !== "custom"),
        [search.availableEngines]
    );

    const restoreModalFocus = useCallback(() => {
        const opener = modalOpenerRef.current;
        modalOpenerRef.current = null;
        if (opener && opener.isConnected) {
            requestAnimationFrame(() => opener.focus());
        }
    }, []);

    const [isViewingDirectory, setIsViewingDirectory] = useState(false);
    const [directoryFilter, setDirectoryFilter] = useState("");
    const directoryFilterInputRef = useRef<HTMLInputElement>(null);

    const closeDirectoryModal = useCallback(() => {
        setIsViewingDirectory(false);
        restoreModalFocus();
    }, [restoreModalFocus]);

    const openDirectoryModal = () => {
        modalOpenerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setDirectoryFilter("");
        setIsViewingDirectory(true);
        setTimeout(() => directoryFilterInputRef.current?.focus(), 50);
    };

    const builtInBangs = useMemo(() => {
        const list: Array<{
            bang: string;
            name: string;
            url: string;
            domain: string;
            aliases: string[];
        }> = [];
        const aliasEntries = Object.values(SEARCH_BANGS).filter((b) => b.alias);
        for (const b of Object.values(SEARCH_BANGS)) {
            if (b.alias)
                continue;
            const aliases = aliasEntries
                .filter((a) => a.name === b.name && a.bang !== b.bang)
                .map((a) => a.bang);
            list.push({ ...b, aliases });
        }
        return list.sort((a, b) => a.name.localeCompare(b.name));
    }, []);

    const deletedBangSet = useMemo(
        () => new Set(search.deletedBangs.map((d) => d.toLowerCase())),
        [search.deletedBangs]
    );

    const activeBuiltInBangs = useMemo(() => {
        return builtInBangs.filter((b) => !deletedBangSet.has(b.bang.toLowerCase()));
    }, [builtInBangs, deletedBangSet]);

    const normalizedFilter = directoryFilter.trim().toLowerCase();
    const filteredCustomBangs = useMemo(() => {
        if (!normalizedFilter)
            return search.customBangs;
        return search.customBangs.filter((b) => b.bang.toLowerCase().includes(normalizedFilter) ||
            b.name.toLowerCase().includes(normalizedFilter) ||
            b.domain.toLowerCase().includes(normalizedFilter));
    }, [search.customBangs, normalizedFilter]);

    const filteredBuiltInBangs = useMemo(() => {
        if (!normalizedFilter)
            return activeBuiltInBangs;
        return activeBuiltInBangs.filter((b) => b.bang.toLowerCase().includes(normalizedFilter) ||
            b.name.toLowerCase().includes(normalizedFilter) ||
            b.domain.toLowerCase().includes(normalizedFilter) ||
            b.aliases.some((alias) => alias.toLowerCase().includes(normalizedFilter)));
    }, [activeBuiltInBangs, normalizedFilter]);

    const [isEditingBang, setIsEditingBang] = useState(false);
    const [editingBangId, setEditingBangId] = useState<string | null>(null);
    const [bangTriggerInput, setBangTriggerInput] = useState("");
    const [bangNameInput, setBangNameInput] = useState("");
    const [bangUrlInput, setBangUrlInput] = useState("");
    const [bangError, setBangError] = useState<string | null>(null);
    const bangTriggerInputRef = useRef<HTMLInputElement>(null);

    const closeBangModal = useCallback(() => {
        setIsEditingBang(false);
        setBangError(null);
        restoreModalFocus();
    }, [restoreModalFocus]);

    const openAddBangModal = () => {
        if (!modalOpenerRef.current && document.activeElement instanceof HTMLElement) {
            modalOpenerRef.current = document.activeElement;
        }
        setEditingBangId(null);
        setBangTriggerInput("");
        setBangNameInput("");
        setBangUrlInput("");
        setBangError(null);
        setIsEditingBang(true);
        setTimeout(() => bangTriggerInputRef.current?.focus(), 50);
    };

    const openEditBangModal = (bang: CustomBang) => {
        if (!modalOpenerRef.current && document.activeElement instanceof HTMLElement) {
            modalOpenerRef.current = document.activeElement;
        }
        setEditingBangId(bang.id);
        setBangTriggerInput(bang.bang);
        setBangNameInput(bang.name);
        setBangUrlInput(bang.url);
        setBangError(null);
        setIsEditingBang(true);
        setTimeout(() => bangTriggerInputRef.current?.focus(), 50);
    };

    const handleSaveBang = (e: React.FormEvent) => {
        e.preventDefault();
        const result = search.saveCustomBang(bangTriggerInput, bangNameInput, bangUrlInput, editingBangId);
        if (result.success) {
            closeBangModal();
        }
        else {
            setBangError(result.error || "Failed to save shortcut.");
        }
    };

    const [isEditingEngine, setIsEditingEngine] = useState(false);
    const [editingEngineId, setEditingEngineId] = useState<string | null>(null);
    const [engineNameInput, setEngineNameInput] = useState("");
    const [engineUrlInput, setEngineUrlInput] = useState("");
    const [engineError, setEngineError] = useState<string | null>(null);
    const engineNameInputRef = useRef<HTMLInputElement>(null);

    const closeEngineModal = useCallback(() => {
        setIsEditingEngine(false);
        setEngineError(null);
        restoreModalFocus();
    }, [restoreModalFocus]);

    const openAddEngineModal = () => {
        modalOpenerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setEditingEngineId(null);
        setEngineNameInput("");
        setEngineUrlInput("");
        setEngineError(null);
        setIsEditingEngine(true);
        setTimeout(() => engineNameInputRef.current?.focus(), 50);
    };

    const openEditEngineModal = (engine: CustomEngine) => {
        modalOpenerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setEditingEngineId(engine.id);
        setEngineNameInput(engine.name);
        setEngineUrlInput(engine.url);
        setEngineError(null);
        setIsEditingEngine(true);
        setTimeout(() => engineNameInputRef.current?.focus(), 50);
    };

    const handleSaveEngine = (e: React.FormEvent) => {
        e.preventDefault();
        const result = search.saveCustomEngine(engineNameInput, engineUrlInput, editingEngineId);
        if (result.success) {
            closeEngineModal();
        }
        else {
            setEngineError(result.error || "Failed to save custom engine.");
        }
    };

    useEffect(() => {
        if (!drawerOpen || (!isViewingDirectory && !isEditingBang && !isEditingEngine))
            return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.stopPropagation();
                if (isEditingBang)
                    closeBangModal();
                else if (isEditingEngine)
                    closeEngineModal();
                else if (isViewingDirectory)
                    closeDirectoryModal();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [drawerOpen, isViewingDirectory, isEditingBang, isEditingEngine, closeBangModal, closeEngineModal, closeDirectoryModal]);

    const renderEngineRow = ({
        id,
        name,
        domain,
        subtitle,
        privacyId,
        privacyLevel,
        privacyLabel,
        privacyDetail,
        isSelected,
        actions,
    }: {
        id: string;
        name: string;
        domain: string;
        subtitle: string;
        privacyId: string;
        privacyLevel?: string;
        privacyLabel?: string;
        privacyDetail?: string;
        isSelected: boolean;
        actions?: React.ReactNode;
    }) => {
        const faviconKey = `${id}:${domain}`;
        const showFavicon = Boolean(domain) && !failedFavicons[faviconKey];
        return (
          <div
            key={id}
            className={`group/provider relative flex items-center justify-between gap-2 py-2.5 px-2 -mx-2 rounded-lg transition-colors duration-150 ${
              isSelected
                ? "bg-[var(--accent)]/[0.08]"
                : "hover:bg-[var(--sheet-hover)]"
            }`}
          >
            <label className="flex-1 min-w-0 flex items-center gap-3 py-0.5 cursor-pointer rounded-md has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--accent)] select-none">
              <input
                ref={isSelected ? selectedProviderRef : undefined}
                type="radio"
                name={providerGroupId}
                value={id}
                checked={isSelected}
                aria-label={name}
                aria-describedby={privacyId}
                onChange={() => search.setSearchEngineId(id)}
                className="sr-only"
              />

              <span
                aria-hidden="true"
                className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center transition-colors ${
                  isSelected
                    ? "border-[var(--accent)] bg-[var(--accent)]/15"
                    : "border-[var(--foreground)]/25 group-hover/provider:border-[var(--foreground)]/50"
                }`}
              >
                {isSelected && <span className="w-2 h-2 rounded-full bg-[var(--accent)]"/>}
              </span>

              <span
                aria-hidden="true"
                className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center transition-colors ${
                  isSelected
                    ? "bg-[var(--accent)]/14"
                    : "bg-[var(--foreground)]/[0.05]"
                }`}
              >
                {showFavicon ? (
                  <img
                    src={faviconUrl(domain, 32)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="w-4 h-4 object-contain"
                    onError={() => setFailedFavicons((prev) => ({ ...prev, [faviconKey]: true }))}
                  />
                ) : (
                  <Search className="w-3.5 h-3.5 text-[var(--foreground)]/55"/>
                )}
              </span>

              <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                <span className="flex items-center gap-2 min-w-0">
                  <span className={`text-[13px] font-medium truncate ${
                    isSelected ? "text-[var(--foreground)]" : "text-[var(--foreground)]/90"
                  }`}>
                    {name}
                  </span>
                  <PrivacyBadge
                    id={privacyId}
                    level={privacyLevel}
                    label={privacyLabel}
                    detail={privacyDetail}
                  />
                </span>
                <span className="text-xs text-[var(--foreground)]/60 truncate">
                  {subtitle}
                </span>
              </span>
            </label>

            {actions && (
              <div className="flex items-center gap-0.5 shrink-0">
                {actions}
              </div>
            )}
          </div>
        );
    };

    return (
      <>
        <div className="flex flex-col gap-6">
          <SettingsSection
            anchor="search-provider"
            label="Search Provider"
            labelId={providerGroupId}
            divided={false}
            action={
              <div className="flex items-center gap-2.5">
                {search.deletedEngineIds.length > 0 && (
                  <button
                    type="button"
                    onClick={search.restoreDefaultEngines}
                    className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Restore Defaults
                  </button>
                )}
                <button
                  type="button"
                  onClick={openAddEngineModal}
                  disabled={search.customEngines.length >= CUSTOM_ENGINE_MAX}
                  className="inline-flex items-center gap-1 h-8 sm:h-7 px-2.5 text-xs font-medium bg-[var(--accent)] text-[var(--background)] hover:opacity-90 disabled:opacity-40 rounded-lg transition-opacity cursor-pointer"
                >
                  <PlusIcon className="w-3.5 h-3.5"/> Add Engine
                </button>
              </div>
            }
          >
            <div role="radiogroup" aria-labelledby={providerGroupId} className="border-y border-[var(--divider)]">
              {builtInEngines.length > 0 && (
                <div className="divide-y divide-[var(--divider)] py-1">
                  {builtInEngines.map((engine, index) => {
                    const isSel = selectedProvider?.id === engine.id;
                    const privacyId = `${providerGroupId}-privacy-${index}`;
                    return renderEngineRow({
                        id: engine.id,
                        name: engine.name,
                        domain: engine.domain || "example.com",
                        subtitle: engine.privacyDetail || engine.domain,
                        privacyId,
                        privacyLevel: engine.privacyLevel,
                        privacyLabel: engine.privacyLabel,
                        privacyDetail: engine.privacyDetail,
                        isSelected: isSel,
                        actions: !isSel ? (
                          <button
                            type="button"
                            onClick={(e) => {
                                if (document.activeElement === e.currentTarget)
                                    selectedProviderRef.current?.focus();
                                search.deleteEngine(engine.id);
                            }}
                            className={`${actionBtnCls} opacity-100 sm:opacity-35 sm:group-hover/provider:opacity-100 focus-visible:opacity-100 hover:text-rose-400 hover:bg-rose-500/10`}
                            aria-label={`Delete ${engine.name}`}
                            title={`Delete ${engine.name}`}
                          >
                            <TrashIcon aria-hidden="true" className="w-3.5 h-3.5"/>
                          </button>
                        ) : undefined,
                    });
                  })}
                </div>
              )}

              {search.customEngines.length > 0 && (
                <div data-anchor="search-custom" className="border-t border-[var(--divider)] pt-2.5 pb-1">
                  <div className="flex items-center justify-between pb-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--foreground)]/50 select-none">
                      Custom
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-[var(--foreground)]/50 select-none">
                      {search.customEngines.length}/{CUSTOM_ENGINE_MAX}
                    </span>
                  </div>
                  <div className="divide-y divide-[var(--divider)]">
                    {search.customEngines.map((engine, idx) => {
                      const isSel = selectedProvider?.id === engine.id;
                      const privacyId = `${providerGroupId}-privacy-custom-${idx}`;
                      return renderEngineRow({
                          id: engine.id,
                          name: engine.name,
                          domain: engine.domain || "example.com",
                          subtitle: engine.url,
                          privacyId,
                          privacyLevel: "custom",
                          privacyLabel: "Custom",
                          privacyDetail: "Custom user-configured engine",
                          isSelected: isSel,
                          actions: (
                            <>
                              {search.customEngines.length > 1 && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => search.moveCustomEngine(idx, "up")}
                                    disabled={idx === 0}
                                    aria-label={`Move ${engine.name} up`}
                                    className={`${actionBtnCls} hover:text-[var(--accent)]`}
                                  >
                                    <ArrowUp className="w-3.5 h-3.5"/>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => search.moveCustomEngine(idx, "down")}
                                    disabled={idx === search.customEngines.length - 1}
                                    aria-label={`Move ${engine.name} down`}
                                    className={`${actionBtnCls} hover:text-[var(--accent)]`}
                                  >
                                    <ArrowDown className="w-3.5 h-3.5"/>
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditEngineModal(engine)}
                                aria-label={`Edit ${engine.name}`}
                                className={`${actionBtnCls} hover:text-[var(--accent)]`}
                              >
                                <PencilIcon className="w-3.5 h-3.5"/>
                              </button>
                              {!isSel && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                      if (document.activeElement === e.currentTarget)
                                          selectedProviderRef.current?.focus();
                                      search.deleteEngine(engine.id);
                                  }}
                                  aria-label={`Delete ${engine.name}`}
                                  title={`Delete ${engine.name}`}
                                  className={`${actionBtnCls} hover:text-rose-400 hover:bg-rose-500/10`}
                                >
                                  <TrashIcon aria-hidden="true" className="w-3.5 h-3.5"/>
                                </button>
                              )}
                            </>
                          ),
                      });
                    })}
                  </div>
                </div>
              )}
            </div>

            {search.customEngines.length === 0 && (
              <button
                type="button"
                data-anchor="search-custom"
                onClick={openAddEngineModal}
                className="w-[calc(100%+1rem)] -mx-2 px-2 py-3 flex items-center justify-between gap-3 rounded-lg text-left border-b border-[var(--divider)] hover:bg-[var(--sheet-hover)] transition-colors cursor-pointer group focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg border border-dashed border-[var(--divider)] group-hover:border-[var(--accent)]/60 flex items-center justify-center text-[var(--foreground)]/55 group-hover:text-[var(--accent)] transition-colors shrink-0">
                    <PlusIcon className="w-3.5 h-3.5"/>
                  </span>
                  <span className="flex flex-col min-w-0">
                    <span className="text-[13px] font-medium text-[var(--foreground)]/85 group-hover:text-[var(--foreground)]">
                      Custom Search Provider
                    </span>
                    <span className="text-xs text-[var(--foreground)]/55">
                      Add any search URL with %s query placeholder
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--foreground)]/40 group-hover:text-[var(--accent)] shrink-0 transition-colors"/>
              </button>
            )}
          </SettingsSection>

          <SettingsSection label="Behavior">
            <SettingsRow
              anchor="search-new-tab"
              title="Open in New Tab"
              description="Launch search queries in a fresh browser tab"
              control={
                <SettingsSwitch
                  checked={search.openInNewTab}
                  onChange={search.setOpenInNewTab}
                  ariaLabel="Open in New Tab"
                />
              }
            />
            <SettingsRow
              anchor="search-autofocus"
              title="Auto-focus Search Bar"
              description="Focus search input immediately on a new tab"
              control={
                <SettingsSwitch
                  checked={search.autoFocus}
                  onChange={search.setAutoFocus}
                  ariaLabel="Auto-focus Search Bar"
                />
              }
            />
          </SettingsSection>

          <SettingsSection
            anchor="search-bangs"
            label="Search Bangs"
            divided={false}
            action={
              <div className="flex items-center gap-2">
                {search.deletedBangs.length > 0 && (
                  <button
                    type="button"
                    onClick={search.restoreDefaultBangs}
                    className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Restore
                  </button>
                )}
                <button
                  type="button"
                  onClick={openAddBangModal}
                  disabled={search.customBangs.length >= CUSTOM_BANGS_MAX}
                  className="inline-flex items-center gap-1 h-8 sm:h-7 px-2.5 text-xs font-medium bg-[var(--accent)] text-[var(--background)] hover:opacity-90 disabled:opacity-40 rounded-lg transition-opacity cursor-pointer"
                >
                  <PlusIcon className="w-3.5 h-3.5"/> Add Bang
                </button>
              </div>
            }
          >
            <div className="flex flex-col gap-3 py-3 border-y border-[var(--divider)]">
              <p className="text-xs text-[var(--foreground)]/60 leading-relaxed">
                Start a query with a trigger like{" "}
                <code className="font-mono text-[var(--accent)]">!yt</code> or{" "}
                <code className="font-mono text-[var(--accent)]">!gh</code> to route directly to a site.
              </p>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                    { bang: "!yt", name: "YouTube" },
                    { bang: "!gh", name: "GitHub" },
                    { bang: "!w", name: "Wikipedia" },
                    { bang: "!r", name: "Reddit" },
                    { bang: "!ppx", name: "Perplexity" },
                ]
                    .filter((chip) => !deletedBangSet.has(chip.bang.toLowerCase()))
                    .map((chip) => (
                      <span
                        key={chip.bang}
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-[var(--divider)] text-[11px]"
                      >
                        <span className="font-mono font-semibold text-[var(--accent)]">{chip.bang}</span>
                        <span className="text-[var(--foreground)]/65">{chip.name}</span>
                      </span>
                    ))}
              </div>

              {search.customBangs.length > 0 && (
                <div className="flex flex-col divide-y divide-[var(--divider)] border-t border-[var(--divider)] pt-1">
                  {search.customBangs.map((b) => (
                    <div key={b.id} className="flex items-center justify-between gap-2 py-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={faviconUrl(b.domain, 32)}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="w-4 h-4 object-contain shrink-0"
                          onError={(e) => {
                              (e.target as HTMLElement).style.opacity = "0.2";
                          }}
                        />
                        <span className="font-mono font-semibold text-xs text-[var(--accent)] shrink-0">
                          {b.bang}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="text-[13px] font-medium text-[var(--foreground)]/95 truncate">{b.name}</span>
                          <span className="text-[11px] font-mono text-[var(--foreground)]/55 truncate">{b.url}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditBangModal(b)}
                          aria-label={`Edit ${b.name}`}
                          className={`${actionBtnCls} hover:text-[var(--accent)]`}
                        >
                          <PencilIcon className="w-3.5 h-3.5"/>
                        </button>
                        <button
                          type="button"
                          onClick={() => search.deleteCustomBang(b.id)}
                          aria-label={`Delete ${b.name}`}
                          className={`${actionBtnCls} hover:text-rose-400`}
                        >
                          <TrashIcon className="w-3.5 h-3.5"/>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={openDirectoryModal}
                className="flex items-center justify-between py-2.5 px-2 -mx-2 rounded-lg hover:bg-[var(--sheet-hover)] text-xs text-[var(--foreground)]/85 transition-colors cursor-pointer group border-t border-[var(--divider)] pt-3"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Search className="w-3.5 h-3.5 text-[var(--accent)]"/>
                  Browse All Shortcuts
                </span>
                <span className="text-[11px] font-mono text-[var(--foreground)]/55 group-hover:text-[var(--accent)] flex items-center gap-1 transition-colors">
                  {activeBuiltInBangs.length + search.customBangs.length}
                  <ChevronRight className="w-3.5 h-3.5"/>
                </span>
              </button>
            </div>
          </SettingsSection>
        </div>

        {/* Add / Edit Custom Bang Modal */}
        <SettingsModal
          isOpen={isEditingBang && drawerOpen}
          onClose={closeBangModal}
          title={editingBangId ? "Edit Custom Bang" : "Add Custom Bang"}
          titleId={`${formId}-bang-title`}
          ariaLabel="custom bang modal"
        >
          <form onSubmit={handleSaveBang} className="flex flex-col gap-4">
            {bangError && (
              <div role="alert" className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-lg">
                {bangError}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-bang-trigger`} className="text-[11px] font-medium uppercase tracking-wider text-[var(--foreground)]/55">
                Shortcut Trigger
              </label>
              <input
                id={`${formId}-bang-trigger`}
                ref={bangTriggerInputRef}
                type="text"
                placeholder="e.g. !k or !jira"
                value={bangTriggerInput}
                onChange={(e) => {
                    setBangTriggerInput(e.target.value);
                    setBangError(null);
                }}
                required
                maxLength={15}
                className={`${inputCls} font-mono`}
              />
              <span className="text-[11px] text-[var(--foreground)]/55">
                Leading <code className="font-mono text-[var(--accent)]">!</code> is added automatically.
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-bang-name`} className="text-[11px] font-medium uppercase tracking-wider text-[var(--foreground)]/55">
                Site / Service Name
              </label>
              <input
                id={`${formId}-bang-name`}
                type="text"
                placeholder="e.g. Kagi Search"
                value={bangNameInput}
                onChange={(e) => {
                    setBangNameInput(e.target.value);
                    setBangError(null);
                }}
                required
                maxLength={30}
                className={inputCls}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-bang-url`} className="text-[11px] font-medium uppercase tracking-wider text-[var(--foreground)]/55">
                Search URL
              </label>
              <input
                id={`${formId}-bang-url`}
                type="text"
                inputMode="url"
                placeholder="https://kagi.com/search?q=%s"
                value={bangUrlInput}
                onChange={(e) => {
                    setBangUrlInput(e.target.value);
                    setBangError(null);
                }}
                required
                className={`${inputCls} font-mono`}
              />
              <span className="text-[11px] text-[var(--foreground)]/55">
                Use <code className="font-mono text-[var(--accent)]">%s</code> for the query placeholder.
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--divider)]">
              <button
                type="button"
                onClick={closeBangModal}
                className="h-10 sm:h-8 px-3.5 text-xs font-medium text-[var(--foreground)]/70 hover:text-[var(--foreground)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 sm:h-8 px-4 text-xs font-semibold bg-[var(--accent)] text-[var(--background)] rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
              >
                Save Shortcut
              </button>
            </div>
          </form>
        </SettingsModal>

        {/* Add / Edit Custom Engine Modal */}
        <SettingsModal
          isOpen={isEditingEngine && drawerOpen}
          onClose={closeEngineModal}
          title={editingEngineId ? "Edit Custom Engine" : "Add Custom Engine"}
          titleId={`${formId}-engine-title`}
          ariaLabel="custom engine modal"
        >
          <form onSubmit={handleSaveEngine} className="flex flex-col gap-4">
            {engineError && (
              <div role="alert" className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-lg">
                {engineError}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-engine-name`} className="text-[11px] font-medium uppercase tracking-wider text-[var(--foreground)]/55">
                Engine Name
              </label>
              <input
                id={`${formId}-engine-name`}
                ref={engineNameInputRef}
                type="text"
                placeholder="e.g. GitHub Code"
                value={engineNameInput}
                onChange={(e) => {
                    setEngineNameInput(e.target.value);
                    setEngineError(null);
                }}
                required
                maxLength={20}
                className={inputCls}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-engine-url`} className="text-[11px] font-medium uppercase tracking-wider text-[var(--foreground)]/55">
                Search URL
              </label>
              <input
                id={`${formId}-engine-url`}
                type="text"
                inputMode="url"
                placeholder="https://github.com/search?q=%s"
                value={engineUrlInput}
                onChange={(e) => {
                    setEngineUrlInput(e.target.value);
                    setEngineError(null);
                }}
                required
                className={`${inputCls} font-mono`}
              />
              <span className="text-[11px] text-[var(--foreground)]/55">
                Use <code className="font-mono text-[var(--accent)]">%s</code> for query placeholder.
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--divider)]">
              <button
                type="button"
                onClick={closeEngineModal}
                className="h-10 sm:h-8 px-3.5 text-xs font-medium text-[var(--foreground)]/70 hover:text-[var(--foreground)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 sm:h-8 px-4 text-xs font-semibold bg-[var(--accent)] text-[var(--background)] rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
              >
                Save Engine
              </button>
            </div>
          </form>
        </SettingsModal>

        {/* Search Bang Shortcuts Directory Modal */}
        <SettingsModal
          isOpen={isViewingDirectory && drawerOpen}
          onClose={closeDirectoryModal}
          title="Search Bang Shortcuts"
          subtitle="Type a bang trigger in search to route directly to any site."
          titleId={`${formId}-dir-title`}
          ariaLabel="shortcuts directory"
          maxWidthClass="max-w-2xl"
          headerAction={
            <div className="flex items-center gap-2">
              {search.deletedBangs.length > 0 && (
                <button
                  type="button"
                  onClick={search.restoreDefaultBangs}
                  className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                >
                  Restore
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                    setIsViewingDirectory(false);
                    openAddBangModal();
                }}
                disabled={search.customBangs.length >= CUSTOM_BANGS_MAX}
                className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium bg-[var(--accent)] text-[var(--background)] hover:opacity-90 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <PlusIcon className="w-3.5 h-3.5"/> Add Bang
              </button>
            </div>
          }
          footer={
            <>
              <span className="text-xs font-mono text-[var(--foreground)]/55">
                {filteredCustomBangs.length + filteredBuiltInBangs.length} shortcut
                {filteredCustomBangs.length + filteredBuiltInBangs.length === 1 ? "" : "s"}
              </span>
              <button
                type="button"
                onClick={closeDirectoryModal}
                className="h-9 sm:h-8 px-3.5 rounded-lg border border-[var(--divider)] hover:bg-[var(--sheet-hover)] text-xs font-medium text-[var(--foreground)]/85 cursor-pointer"
              >
                Close
              </button>
            </>
          }
        >
          <div className="flex flex-col gap-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--foreground)]/45 pointer-events-none"/>
              <input
                ref={directoryFilterInputRef}
                type="text"
                value={directoryFilter}
                onChange={(e) => setDirectoryFilter(e.target.value)}
                placeholder="Filter by name, bang (e.g. !yt), or domain…"
                aria-label="Filter shortcuts"
                className={`${inputCls} pl-9 pr-9`}
              />
              {directoryFilter && (
                <button
                  type="button"
                  onClick={() => {
                      setDirectoryFilter("");
                      directoryFilterInputRef.current?.focus();
                  }}
                  aria-label="Clear filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-full text-[var(--foreground)]/55 hover:text-[var(--foreground)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5"/>
                </button>
              )}
            </div>

            {filteredCustomBangs.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--foreground)]/55">
                  Custom ({filteredCustomBangs.length})
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 divide-y sm:divide-y-0 divide-[var(--divider)] border-y border-[var(--divider)]">
                  {filteredCustomBangs.map((b) => (
                    <div
                      key={b.id}
                      className="settings-list-virtual flex items-center justify-between py-2.5 sm:border-b sm:border-[var(--divider)]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={faviconUrl(b.domain, 32)}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="w-4 h-4 object-contain shrink-0"
                          onError={(e) => {
                              (e.target as HTMLElement).style.opacity = "0.2";
                          }}
                        />
                        <span className="font-mono font-semibold text-xs text-[var(--accent)] shrink-0">
                          {b.bang}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="text-[13px] font-medium text-[var(--foreground)]/95 truncate">{b.name}</span>
                          <span className="text-[11px] font-mono text-[var(--foreground)]/55 truncate">{b.domain || b.url}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0 ml-2">
                        <button
                          type="button"
                          onClick={() => {
                              setIsViewingDirectory(false);
                              openEditBangModal(b);
                          }}
                          aria-label={`Edit ${b.name}`}
                          title={`Edit ${b.name}`}
                          className={`${actionBtnCls} hover:text-[var(--accent)]`}
                        >
                          <PencilIcon className="w-3.5 h-3.5"/>
                        </button>
                        <button
                          type="button"
                          onClick={() => search.deleteCustomBang(b.id)}
                          aria-label={`Delete ${b.name}`}
                          title={`Delete ${b.name}`}
                          className={`${actionBtnCls} hover:text-rose-400`}
                        >
                          <TrashIcon className="w-3.5 h-3.5"/>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {filteredBuiltInBangs.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--foreground)]/55">
                  Built-in ({filteredBuiltInBangs.length})
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 divide-y sm:divide-y-0 divide-[var(--divider)] border-y border-[var(--divider)]">
                  {filteredBuiltInBangs.map((b) => (
                    <div
                      key={b.bang}
                      className="settings-list-virtual flex items-center justify-between py-2.5 sm:border-b sm:border-[var(--divider)]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={faviconUrl(b.domain, 32)}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="w-4 h-4 object-contain shrink-0"
                          onError={(e) => {
                              (e.target as HTMLElement).style.opacity = "0.2";
                          }}
                        />
                        <span className="font-mono font-semibold text-xs text-[var(--accent)] shrink-0">
                          {b.bang}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[13px] font-medium text-[var(--foreground)]/95 truncate">{b.name}</span>
                            {b.aliases.length > 0 && (
                              <span className="text-[11px] font-mono text-[var(--foreground)]/45 shrink-0 hidden sm:inline">
                                ({b.aliases.join(", ")})
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-mono text-[var(--foreground)]/55 truncate">{b.domain}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => search.deleteDefaultBang(b.bang, b.aliases)}
                        aria-label={`Delete ${b.name} shortcut`}
                        title={`Delete ${b.name} shortcut`}
                        className={`${actionBtnCls} hover:text-rose-400 shrink-0 ml-2`}
                      >
                        <TrashIcon className="w-3.5 h-3.5"/>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {filteredCustomBangs.length === 0 && filteredBuiltInBangs.length === 0 && (
              <div className="text-center py-8 text-xs text-[var(--foreground)]/55">
                No shortcuts found matching &ldquo;{directoryFilter}&rdquo;.
              </div>
            )}
          </div>
        </SettingsModal>
      </>
    );
}
