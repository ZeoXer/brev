import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Minus, Plus } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  group?: string;
}

interface EditorialSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  size?: 'sm' | 'md';
}

export const EditorialSelect: React.FC<EditorialSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = '請選擇',
  ariaLabel,
  className = '',
  size = 'md',
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Group options preserving order
  const groups = options.reduce<{ name?: string; items: SelectOption[] }[]>(
    (acc, opt) => {
      const last = acc[acc.length - 1];
      if (last && last.name === opt.group) {
        last.items.push(opt);
      } else {
        acc.push({ name: opt.group, items: [opt] });
      }
      return acc;
    },
    []
  );

  const padCls = size === 'sm' ? 'px-2.5 py-1.5 text-sm' : 'px-3.5 py-2.5 text-[15px]';

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 ${padCls} bg-[var(--surface-pure)] border border-[var(--outline-strong)] text-left text-[var(--ink)] hover:border-[var(--ink)] focus:outline-none focus:border-[var(--accent)] transition-colors cursor-pointer`}
      >
        <span className={`truncate ${selected ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)]'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-150 ${
            open ? 'rotate-180 text-[var(--accent)]' : ''
          }`}
          strokeWidth={1.75}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute z-50 left-0 right-0 mt-1 max-h-64 overflow-y-auto bg-[var(--surface-pure)] border border-[var(--ink)] border-t-2 border-t-[var(--accent)] py-1"
        >
          {options.length === 0 ? (
            <div className="px-3.5 py-2.5 text-sm text-[var(--ink-muted)]">
              {placeholder}
            </div>
          ) : (
            groups.map((grp, gIdx) => (
              <div key={grp.name ?? `g-${gIdx}`}>
                {grp.name && (
                  <div className="px-3.5 pt-2 pb-1 text-xs font-semibold text-[var(--ink-muted)] border-b border-[var(--outline)] bg-[var(--surface-low)]/60">
                    {grp.name}
                  </div>
                )}
                {grp.items.map((opt) => {
                  const isActive = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[var(--surface-low)] text-[var(--ink)] font-semibold'
                          : 'text-[var(--ink-2)] hover:bg-[var(--surface-low)]/70 hover:text-[var(--ink)]'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isActive && (
                        <Check
                          className="w-4 h-4 shrink-0 text-[var(--accent)]"
                          strokeWidth={2}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

interface EditorialNumberStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  ariaLabel?: string;
  widthClass?: string;
}

export const EditorialNumberStepper: React.FC<EditorialNumberStepperProps> = ({
  value,
  onChange,
  min = 0,
  max = 9999,
  step = 1,
  unit,
  ariaLabel,
  widthClass = 'w-16',
}) => {
  const clamp = (n: number) => {
    const rounded = Math.round(n * 10) / 10;
    return Math.max(min, Math.min(max, rounded));
  };

  return (
    <div className="inline-flex items-stretch border border-[var(--outline-strong)] bg-[var(--surface)]">
      <button
        type="button"
        onClick={() => onChange(clamp(value - step))}
        aria-label={ariaLabel ? `減少${ariaLabel}` : '減少'}
        className="w-9 flex items-center justify-center border-r border-[var(--outline)] text-[var(--ink)] hover:bg-[var(--surface-low)] active:bg-[var(--surface-high)] transition-colors cursor-pointer"
      >
        <Minus className="w-3.5 h-3.5" strokeWidth={1.75} />
      </button>
      <div className="flex items-center px-2 bg-[var(--surface-pure)]">
        <input
          type="number"
          step={step}
          min={min}
          max={max}
          value={value}
          aria-label={ariaLabel}
          onChange={(e) => onChange(clamp(Number(e.target.value)))}
          className={`${widthClass} text-center py-1.5 bg-transparent font-mono-num text-lg font-bold text-[var(--ink)] focus:outline-none`}
        />
        {unit && (
          <span className="font-mono-num text-sm text-[var(--ink-muted)] pl-0.5 pr-1">
            {unit}
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={() => onChange(clamp(value + step))}
        aria-label={ariaLabel ? `增加${ariaLabel}` : '增加'}
        className="w-9 flex items-center justify-center border-l border-[var(--outline)] text-[var(--ink)] hover:bg-[var(--surface-low)] active:bg-[var(--surface-high)] transition-colors cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
      </button>
    </div>
  );
};

interface EditorialConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const EditorialConfirmDialog: React.FC<EditorialConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = '確定',
  danger = true,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      onClick={onCancel}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[var(--backdrop)] p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-md bg-[var(--surface-pure)] border-t-4 border-t-[var(--ink)] border-x border-b border-[var(--outline-strong)] p-6 flex flex-col gap-4"
      >
        <h3
          id="confirm-dialog-title"
          className="text-xl font-extrabold text-[var(--ink)]"
        >
          {title}
        </h3>
        <p className="font-editorial-serif text-[15px] text-[var(--ink-2)] leading-relaxed">
          {message}
        </p>
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--outline)]">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-[var(--outline-strong)] text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-low)] transition-colors cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer ${
              danger
                ? 'bg-[var(--error)] text-[var(--on-primary)]'
                : 'bg-[var(--primary)] text-[var(--on-primary)]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
