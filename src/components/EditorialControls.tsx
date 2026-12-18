import React, { useEffect, useRef } from 'react';
import { Minus, Plus } from 'lucide-react';
import {
  AlertDialog,
  Button,
  Header,
  ListBox,
  Select,
  Slider,
} from '@heroui/react';

export interface SelectOption {
  value: string;
  label: string;
  group?: string;
}

const EMPTY_KEY = '__empty__';
const toKey = (v: string) => (v === '' ? EMPTY_KEY : v);
const fromKey = (k: string) => (k === EMPTY_KEY ? '' : k);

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
  ariaLabel = '選擇項目',
  className = '',
}) => {
  const hasGroups = options.some((o) => Boolean(o.group));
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

  const validValue = options.some((o) => o.value === value)
    ? toKey(value)
    : null;

  return (
    <Select
      aria-label={ariaLabel}
      placeholder={placeholder}
      fullWidth
      className={className}
      value={validValue}
      onChange={(nextKey) => {
        if (nextKey !== null) {
          onChange(fromKey(String(nextKey)));
        }
      }}
    >
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {hasGroups
            ? groups.map((grp, gIdx) => (
                <ListBox.Section key={grp.name ?? `g-${gIdx}`}>
                  {grp.name && <Header>{grp.name}</Header>}
                  {grp.items.map((opt) => (
                    <ListBox.Item
                      key={toKey(opt.value)}
                      id={toKey(opt.value)}
                      textValue={opt.label}
                    >
                      {opt.label}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox.Section>
              ))
            : options.map((opt) => (
                <ListBox.Item
                  key={toKey(opt.value)}
                  id={toKey(opt.value)}
                  textValue={opt.label}
                >
                  {opt.label}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
};

interface EditorialNumberStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  sliderMax?: number;
  step?: number;
  unit?: string;
  formatValue?: (value: number) => string;
  ariaLabel?: string;
  widthClass?: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  showSlider?: boolean;
  valueClassName?: string;
}

export const EditorialNumberStepper: React.FC<EditorialNumberStepperProps> = ({
  value,
  onChange,
  min = 0,
  max = 9999,
  sliderMax,
  step = 1,
  unit,
  formatValue,
  ariaLabel = '數值',
  widthClass = 'w-52',
  size = 'md',
  fullWidth = false,
  showSlider = true,
  valueClassName = 'text-[var(--ink)]',
}) => {
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  valueRef.current = value;
  onChangeRef.current = onChange;

  const holdTimeoutRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);

  const scrubStartXRef = useRef<number | null>(null);
  const scrubStartValRef = useRef<number>(value);

  const stopHold = () => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  };

  useEffect(() => stopHold, []);

  const decimals = (String(step).split('.')[1] || '').length;
  const factor = Math.pow(10, decimals);

  const clamp = (n: number) => {
    const rounded = Math.round(n * factor) / factor;
    return Math.max(min, Math.min(max, rounded));
  };

  const stepBy = (delta: number) => {
    const next = clamp(valueRef.current + delta);
    if (next !== valueRef.current) {
      valueRef.current = next;
      onChangeRef.current(next);
    }
  };

  const startHold = (dir: -1 | 1) => {
    stopHold();
    stepBy(dir * step);
    holdTimeoutRef.current = window.setTimeout(() => {
      holdIntervalRef.current = window.setInterval(() => {
        stepBy(dir * step);
      }, 65);
    }, 340);
  };

  const isAtMin = value <= min;
  const isAtMax = value >= max;

  const effectiveSliderMax = Math.min(max, Math.max(sliderMax ?? max, value));

  const formattedNum =
    decimals > 0 && !Number.isInteger(value)
      ? value.toFixed(decimals)
      : String(value);
  const displayText = formatValue ? formatValue(value) : formattedNum;

  const textSizeCls = size === 'sm' ? 'text-base' : 'text-xl';

  return (
    <div
      className={`${
        fullWidth ? 'w-full' : widthClass
      } flex flex-col gap-2 rounded-2xl border border-[var(--outline)] bg-[var(--surface-pure)] px-3 py-2.5 shadow-xs select-none`}
    >
      {/* Top Row: [-] | Scrubbable Readout | [+] */}
      <div className="flex items-center justify-between gap-2">
        <Button
          isIconOnly
          size="sm"
          variant="secondary"
          isDisabled={isAtMin}
          aria-label={`減少${ariaLabel}`}
          onPointerDown={(e) => {
            if (e.button !== 0 || isAtMin) return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            startHold(-1);
          }}
          onPointerUp={stopHold}
          onPointerCancel={stopHold}
          onLostPointerCapture={stopHold}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              stepBy(-step);
            }
          }}
          className="shrink-0 touch-manipulation"
        >
          <Minus className="w-3.5 h-3.5" strokeWidth={2} />
        </Button>

        <div
          role="spinbutton"
          tabIndex={0}
          aria-label={ariaLabel}
          aria-valuenow={value}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuetext={
            formatValue ? displayText : unit ? `${displayText}${unit}` : displayText
          }
          title="左右拖曳可微調數值"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            scrubStartXRef.current = e.clientX;
            scrubStartValRef.current = valueRef.current;
          }}
          onPointerMove={(e) => {
            if (scrubStartXRef.current === null) return;
            const dx = e.clientX - scrubStartXRef.current;
            const deltaSteps = Math.round(dx / 10);
            const next = clamp(scrubStartValRef.current + deltaSteps * step);
            if (next !== valueRef.current) {
              valueRef.current = next;
              onChangeRef.current(next);
            }
          }}
          onPointerUp={() => {
            scrubStartXRef.current = null;
          }}
          onPointerCancel={() => {
            scrubStartXRef.current = null;
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
              e.preventDefault();
              stepBy(step);
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
              e.preventDefault();
              stepBy(-step);
            }
          }}
          className="flex-1 min-w-0 flex items-baseline justify-center gap-0.5 rounded-lg py-0.5 cursor-ew-resize touch-pan-y focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <span
            className={`font-mono-num ${textSizeCls} font-bold ${valueClassName} whitespace-nowrap`}
          >
            {displayText}
          </span>
          {!formatValue && unit && (
            <span className="font-mono-num text-xs text-[var(--ink-muted)] pl-0.5">
              {unit}
            </span>
          )}
        </div>

        <Button
          isIconOnly
          size="sm"
          variant="secondary"
          isDisabled={isAtMax}
          aria-label={`增加${ariaLabel}`}
          onPointerDown={(e) => {
            if (e.button !== 0 || isAtMax) return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            startHold(1);
          }}
          onPointerUp={stopHold}
          onPointerCancel={stopHold}
          onLostPointerCapture={stopHold}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              stepBy(step);
            }
          }}
          className="shrink-0 touch-manipulation"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2} />
        </Button>
      </div>

      {/* Bottom Row: HeroUI v3 Precision Slider */}
      {showSlider && effectiveSliderMax > min && (
        <div className="px-1 pt-0.5">
          <Slider
            aria-label={`${ariaLabel}滑桿`}
            minValue={min}
            maxValue={effectiveSliderMax}
            step={step}
            value={Math.min(effectiveSliderMax, Math.max(min, value))}
            onChange={(nextVal) => {
              if (typeof nextVal === 'number') {
                onChange(clamp(nextVal));
              }
            }}
            className="w-full"
          >
            <Slider.Track>
              <Slider.Fill />
              <Slider.Thumb />
            </Slider.Track>
          </Slider>
        </div>
      )}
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
  return (
    <AlertDialog.Backdrop
      isOpen={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onCancel();
      }}
    >
      <AlertDialog.Container>
        <AlertDialog.Dialog className="sm:max-w-[420px]">
          <AlertDialog.CloseTrigger />
          <AlertDialog.Header>
            <AlertDialog.Icon status={danger ? 'danger' : 'accent'} />
            <AlertDialog.Heading>{title}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body>
            <p className="font-editorial-serif text-[15px] text-[var(--ink-2)] leading-relaxed">
              {message}
            </p>
          </AlertDialog.Body>
          <AlertDialog.Footer>
            <Button variant="tertiary" onPress={onCancel}>
              取消
            </Button>
            <Button
              variant={danger ? 'danger' : 'primary'}
              onPress={onConfirm}
            >
              {confirmLabel}
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
};
