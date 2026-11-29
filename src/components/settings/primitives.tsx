"use client";
import { Suspense, lazy, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Pipette, Sparkles } from "lucide-react";
import ChevronRight from "@/components/icons/chevron-right.svg?react";
import X from "@/components/icons/x.svg?react";
import { ACCENT_PRESETS, hexToHsl } from "@/utils/accent";

const CustomPickerPanel = lazy(() => import("@/components/shared/CustomPickerPanel"));

export function SettingsSection({
    label,
    labelId,
    action,
    children,
    divided = true,
    className = "",
    anchor,
}: {
    label?: string;
    labelId?: string;
    action?: ReactNode;
    children: ReactNode;
    divided?: boolean;
    className?: string;
    anchor?: string;
}) {
    return (
      <section data-anchor={anchor} className={`flex flex-col ${className}`}>
        {(label || action) && (
          <div className="flex items-center justify-between gap-2 pb-2">
            {label ? (
              <h3
                id={labelId}
                className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--foreground)]/45 select-none"
              >
                {label}
              </h3>
            ) : <span />}
            {action}
          </div>
        )}
        <div className={divided ? "divide-y divide-[var(--divider)] border-y border-[var(--divider)]" : "flex flex-col"}>
          {children}
        </div>
      </section>
    );
}

export function SettingsRow({
    title,
    description,
    control,
    anchor,
    block,
    className = "",
}: {
    title: ReactNode;
    description?: ReactNode;
    control: ReactNode;
    anchor?: string;
    block?: string;
    className?: string;
}) {
    return (
      <div
        data-anchor={anchor}
        data-block={block}
        className={`flex items-center justify-between gap-4 py-3.5 min-h-[52px] ${className}`}
      >
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="text-[13px] font-medium text-[var(--foreground)]/95 leading-snug flex items-center gap-2">
            {title}
          </span>
          {description && (
            <span className="text-xs text-[var(--foreground)]/50 leading-snug">
              {description}
            </span>
          )}
        </div>
        <div className="shrink-0 flex items-center">{control}</div>
      </div>
    );
}

export function SettingsNavRow({
    icon,
    title,
    summary,
    onClick,
}: {
    icon: ReactNode;
    title: string;
    summary: string;
    onClick: () => void;
}) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group/nav w-[calc(100%+1rem)] -mx-2 px-2 flex items-center justify-between gap-3 py-3.5 min-h-[56px] text-left rounded-lg hover:bg-[var(--sheet-hover)] active:opacity-80 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        <span className="flex items-center gap-3 min-w-0">
          <span className="text-[var(--accent)]/90 group-hover/nav:text-[var(--accent)] shrink-0 transition-colors">
            {icon}
          </span>
          <span className="flex flex-col min-w-0 gap-0.5">
            <span className="text-[13px] font-medium text-[var(--foreground)]/95 group-hover/nav:text-[var(--foreground)] truncate">
              {title}
            </span>
            <span className="text-xs text-[var(--foreground)]/45 truncate">
              {summary}
            </span>
          </span>
        </span>
        <ChevronRight className="w-4 h-4 text-[var(--foreground)]/30 group-hover/nav:text-[var(--accent)] group-hover/nav:translate-x-0.5 shrink-0 transition-[color,transform] duration-200"/>
      </button>
    );
}

export function SettingsSwitch({
    checked,
    onChange,
    ariaLabel,
}: {
    checked: boolean;
    onChange: (next: boolean) => void;
    ariaLabel: string;
}) {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex items-center w-10 h-[22px] rounded-full p-[2px] transition-colors duration-200 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] after:content-[''] after:absolute after:-inset-2.5 sm:after:-inset-1 ${
          checked ? "bg-[var(--accent)]" : "bg-[var(--foreground)]/18 hover:bg-[var(--foreground)]/24"
        }`}
      >
        <span
          aria-hidden="true"
          className={`w-[18px] h-[18px] rounded-full bg-[var(--background)] shadow-xs liquid-switch-thumb ${
            checked ? "translate-x-[18px]" : "translate-x-0"
          }`}
        />
      </button>
    );
}

export function SettingsSegmented<T extends string>({
    options,
    value,
    onChange,
    ariaLabel,
    fullWidth = false,
}: {
    options: readonly { id: T; label: string }[];
    value: T;
    onChange: (id: T) => void;
    ariaLabel?: string;
    fullWidth?: boolean;
}) {
    return (
      <div
        role="group"
        aria-label={ariaLabel}
        className={`inline-flex gap-0.5 p-0.5 rounded-lg bg-[var(--foreground)]/[0.05] border border-[var(--glass-border)] ${
          fullWidth ? "w-full" : ""
        }`}
      >
        {options.map((opt) => {
          const selected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(opt.id)}
              className={`min-h-[34px] sm:min-h-[28px] px-2.5 text-xs sm:text-[11px] font-medium rounded-md transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)] ${
                fullWidth ? "flex-1 text-center" : ""
              } ${
                selected
                  ? "bg-[var(--accent)] text-[var(--background)]"
                  : "text-[var(--foreground)]/60 hover:text-[var(--foreground)]/90"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    );
}

export function SettingsPreviewCard({
    selected,
    onClick,
    label,
    description,
    preview,
    stageClassName = "h-[58px]",
    footerClassName = "px-2.5 py-2",
    className = "",
}: {
    selected: boolean;
    onClick: () => void;
    label: string;
    description?: string;
    preview: ReactNode;
    stageClassName?: string;
    footerClassName?: string;
    className?: string;
}) {
    return (
      <button
        type="button"
        aria-pressed={selected}
        onClick={onClick}
        className={`group/preview flex flex-col overflow-hidden rounded-xl border text-left transition-[border-color,background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.985] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
          selected
            ? "border-[var(--accent)]/65 bg-[var(--accent)]/[0.06] shadow-[0_0_20px_-6px_var(--accent-glow)]"
            : "border-[var(--divider)] bg-[var(--foreground)]/[0.015] hover:border-[var(--foreground)]/20 hover:bg-[var(--foreground)]/[0.035]"
        } ${className}`}
      >
        <div
          aria-hidden="true"
          className={`relative w-full overflow-hidden border-b flex items-center justify-center bg-[#04050b] select-none ${
            selected ? "border-[var(--accent)]/25" : "border-[var(--divider)]"
          } ${stageClassName}`}
        >
          {selected && (
            <div
              className="pointer-events-none absolute inset-0 opacity-75"
              style={{
                background: "radial-gradient(ellipse at 50% 0%, var(--accent-glow), transparent 76%)",
              }}
            />
          )}
          {preview}
        </div>
        <div className={`w-full flex flex-col min-w-0 ${footerClassName}`}>
          <span
            className={`text-xs font-medium leading-tight truncate transition-colors ${
              selected
                ? "text-[var(--foreground)]"
                : "text-[var(--foreground)]/75 group-hover/preview:text-[var(--foreground)]"
            }`}
          >
            {label}
          </span>
          {description && (
            <span className="text-[11px] text-[var(--foreground)]/45 leading-tight mt-0.5 truncate">
              {description}
            </span>
          )}
        </div>
      </button>
    );
}

export function SettingsSlider({
    label,
    value,
    displayValue,
    min,
    max,
    onChange,
    description,
    anchor,
    onAdjustingChange,
    throttleMs = 0,
}: {
    label: string;
    value: number;
    displayValue: string;
    min: number;
    max: number;
    onChange: (next: number) => void;
    description?: string;
    anchor?: string;
    /** Reports drag/keyboard hold so expensive surfaces can suspend transitions. */
    onAdjustingChange?: (adjusting: boolean) => void;
    /** Coalesce live updates; useful for expensive raster work like blur. */
    throttleMs?: number;
}) {
    const id = useId();
    const [localVal, setLocalVal] = useState(value);
    const [adjusting, setAdjusting] = useState(false);
    const rafRef = useRef<number | null>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const latestRef = useRef(value);

    useEffect(() => {
        setLocalVal(value);
        latestRef.current = value;
    }, [value]);

    useEffect(() => {
        return () => {
            if (rafRef.current !== null)
                cancelAnimationFrame(rafRef.current);
            if (timerRef.current !== null)
                clearTimeout(timerRef.current);
        };
    }, []);

    useEffect(() => {
        if (!onAdjustingChange)
            return;
        onAdjustingChange(adjusting);
        return () => onAdjustingChange(false);
    }, [adjusting, onAdjustingChange]);

    useEffect(() => {
        if (!adjusting)
            return;
        const stop = () => {
            setAdjusting(false);
            if (rafRef.current !== null) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
                onChange(latestRef.current);
            }
            if (timerRef.current !== null) {
                clearTimeout(timerRef.current);
                timerRef.current = null;
                onChange(latestRef.current);
            }
        };
        window.addEventListener("pointerup", stop);
        window.addEventListener("pointercancel", stop);
        window.addEventListener("blur", stop);
        return () => {
            window.removeEventListener("pointerup", stop);
            window.removeEventListener("pointercancel", stop);
            window.removeEventListener("blur", stop);
        };
    }, [adjusting, onChange]);

    const handleChange = (next: number) => {
        setLocalVal(next);
        latestRef.current = next;
        if (throttleMs > 0) {
            if (timerRef.current !== null)
                return;
            timerRef.current = setTimeout(() => {
                timerRef.current = null;
                onChange(latestRef.current);
            }, throttleMs);
            return;
        }
        if (rafRef.current === null) {
            rafRef.current = requestAnimationFrame(() => {
                rafRef.current = null;
                onChange(latestRef.current);
            });
        }
    };

    const flush = () => {
        if (rafRef.current !== null) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
            onChange(latestRef.current);
        }
        if (timerRef.current !== null) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
            onChange(latestRef.current);
        }
    };

    return (
      <div data-anchor={anchor} className="flex flex-col gap-2 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={id} className="text-[13px] font-medium text-[var(--foreground)]/90">
            {label}
          </label>
          <span className="text-[11px] font-mono tabular-nums text-[var(--foreground)]/55">
            {displayValue}
          </span>
        </div>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          value={localVal}
          onChange={(e) => handleChange(parseInt(e.target.value, 10))}
          onPointerDown={() => setAdjusting(true)}
          onKeyDown={() => setAdjusting(true)}
          onKeyUp={() => { flush(); setAdjusting(false); }}
          onPointerUp={() => { flush(); setAdjusting(false); }}
          onPointerCancel={() => { flush(); setAdjusting(false); }}
          onBlur={() => { flush(); setAdjusting(false); }}
          className="w-full cursor-pointer accent-[var(--accent)]"
        />
        {description && (
          <span className="text-xs text-[var(--foreground)]/45 leading-snug">
            {description}
          </span>
        )}
      </div>
    );
}

export function SettingsModal({
    isOpen,
    onClose,
    title,
    subtitle,
    titleId,
    ariaLabel,
    headerAction,
    footer,
    maxWidthClass = "max-w-sm",
    children,
}: {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    subtitle?: string;
    titleId?: string;
    ariaLabel?: string;
    headerAction?: ReactNode;
    footer?: ReactNode;
    maxWidthClass?: string;
    children: ReactNode;
}) {
    if (!isOpen || typeof document === "undefined")
        return null;

    return createPortal(
      <div
        data-preferences-search-dialog
        className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-6 bg-[#030307]/72 animate-fade-in"
        onClick={(e) => {
            if (e.target === e.currentTarget)
                onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={title && titleId ? titleId : undefined}
          aria-label={!title ? ariaLabel : undefined}
          className={`w-full ${maxWidthClass} max-h-[88dvh] sm:max-h-[85vh] rounded-t-[24px] sm:rounded-2xl settings-modal-surface flex flex-col overflow-hidden animate-scale-up text-left relative pb-[var(--safe-area-bottom)] sm:pb-0`}
        >
          <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-3.5 border-b border-[var(--divider)] shrink-0">
            <div className="min-w-0">
              {title && (
                <h3 id={titleId} className="text-[15px] font-semibold text-[var(--foreground)] tracking-tight">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs text-[var(--foreground)]/55 mt-0.5 leading-snug">
                  {subtitle}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {headerAction}
              <button
                type="button"
                onClick={onClose}
                aria-label={ariaLabel ? `Close ${ariaLabel}` : "Close modal"}
                className="w-9 h-9 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[var(--foreground)]/55 hover:text-[var(--foreground)] hover:bg-[var(--sheet-hover)] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              >
                <X className="w-4 h-4"/>
              </button>
            </div>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 custom-scrollbar">
            {children}
          </div>
          {footer && (
            <div className="px-5 sm:px-6 py-3 border-t border-[var(--divider)] flex items-center justify-between gap-2 shrink-0">
              {footer}
            </div>
          )}
        </div>
      </div>,
      document.body
    );
}

export function AccentSwatches({
    selectedId,
    onSelect,
    customColor,
    onCustomColorChange,
    onCustomPreview,
    showPicker,
    setShowPicker,
    autoColor,
    includeDefaultNeutral = false,
    includeThemeAccent = false,
    themeAccentColor,
}: {
    selectedId: string;
    onSelect: (id: string) => void;
    customColor: string;
    onCustomColorChange: (hex: string, hsl: { h: number; s: number; l: number }) => void;
    onCustomPreview?: (hex: string) => void;
    showPicker: boolean;
    setShowPicker: (next: boolean) => void;
    autoColor?: string;
    includeDefaultNeutral?: boolean;
    includeThemeAccent?: boolean;
    themeAccentColor?: string;
}) {
    const swatchBase = "w-8 h-8 sm:w-7 sm:h-7 rounded-full cursor-pointer relative flex items-center justify-center border transition-transform duration-150 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";
    const swatchSelected = "border-[var(--foreground)] ring-2 ring-[var(--accent)]/35 scale-105";
    const swatchIdle = "border-[var(--foreground)]/12 hover:scale-110";

    return (
      <div className="flex flex-col">
        <div className="flex items-center gap-2.5 flex-wrap py-1">
          {includeDefaultNeutral && (
            <button
              type="button"
              onClick={() => onSelect("default")}
              aria-label="Default (Theme Neutral)"
              aria-pressed={selectedId === "default"}
              title="Default (Theme Neutral)"
              className={`${swatchBase} ${
                selectedId === "default"
                  ? `${swatchSelected} bg-[var(--foreground)]/18`
                  : `${swatchIdle} bg-[var(--foreground)]/6`
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${selectedId === "default" ? "bg-[var(--accent)]" : "bg-[var(--foreground)]/30"}`}/>
            </button>
          )}

          {includeThemeAccent && (
            <button
              type="button"
              onClick={() => onSelect("accent")}
              aria-label="Theme Accent"
              aria-pressed={selectedId === "accent"}
              title="Theme Accent (matches current accent)"
              className={`${swatchBase} ${selectedId === "accent" ? swatchSelected : swatchIdle}`}
              style={{ backgroundColor: themeAccentColor || "var(--accent)" }}
            >
              {selectedId === "accent" ? (
                <span className="w-2 h-2 rounded-full bg-[var(--background)]"/>
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[var(--background)] opacity-90"/>
              )}
            </button>
          )}

          {autoColor !== undefined && (
            <button
              type="button"
              aria-label="Auto accent (adapts to background)"
              aria-pressed={selectedId === "auto"}
              onClick={() => onSelect("auto")}
              title="Auto (adapts to background)"
              className={`${swatchBase} ${selectedId === "auto" ? swatchSelected : swatchIdle}`}
              style={{ backgroundColor: autoColor }}
            >
              {selectedId === "auto" ? (
                <span className="w-2 h-2 rounded-full bg-[var(--background)]"/>
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[var(--background)] opacity-90"/>
              )}
            </button>
          )}

          {ACCENT_PRESETS.map((preset) => {
            const isSel = selectedId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-label={preset.name}
                aria-pressed={isSel}
                onClick={() => onSelect(preset.id)}
                title={preset.name}
                className={`${swatchBase} ${isSel ? swatchSelected : swatchIdle}`}
                style={{ backgroundColor: preset.color }}
              >
                {isSel && <span className="w-2 h-2 rounded-full bg-[var(--background)]"/>}
              </button>
            );
          })}

          <button
            type="button"
            aria-label={includeThemeAccent ? "Custom Color" : "Custom accent color"}
            aria-pressed={selectedId === "custom"}
            onClick={() => {
                if (selectedId === "custom") {
                    setShowPicker(!showPicker);
                }
                else {
                    onSelect("custom");
                    setShowPicker(true);
                }
            }}
            title={selectedId === "custom" ? "Custom Color (click to toggle picker)" : "Custom Color"}
            className={`${swatchBase} ${selectedId === "custom" ? swatchSelected : swatchIdle}`}
            style={{ backgroundColor: customColor }}
          >
            {selectedId === "custom" ? (
              <span
                className={`w-2 h-2 rounded-full ${
                  hexToHsl(customColor).l < 45 ? "bg-[var(--foreground)]" : "bg-[var(--background)]"
                }`}
              />
            ) : (
              <Pipette
                className={`w-3.5 h-3.5 opacity-90 ${
                  hexToHsl(customColor).l < 45 ? "text-[var(--foreground)]" : "text-[var(--background)]"
                }`}
              />
            )}
          </button>
        </div>

        {selectedId === "custom" && showPicker && (
          <div className="mt-2 border-t border-[var(--divider)]">
            <Suspense fallback={<div className="h-48" />}>
              <CustomPickerPanel
                initialHsl={hexToHsl(customColor)}
                initialColor={customColor}
                onPreview={onCustomPreview}
                onColorChange={onCustomColorChange}
              />
            </Suspense>
          </div>
        )}
      </div>
    );
}
