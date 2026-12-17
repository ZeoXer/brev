import React, { useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { GrinderScaleType } from '../types/coffee';

interface GrinderDialControlProps {
  value: string;
  scaleType?: GrinderScaleType;
  onChange: (next: string) => void;
}

const SCALE_META: Record<
  GrinderScaleType,
  { label: string; step: number; isDecimal: boolean; unit: string; majorEvery: number }
> = {
  clicks: { label: '格數式 (±1 格)', step: 1, isDecimal: false, unit: '格', majorEvery: 5 },
  decimal: { label: '小數刻度 (±0.1)', step: 0.1, isDecimal: true, unit: '', majorEvery: 5 },
  half: { label: '半格刻度 (±0.5)', step: 0.5, isDecimal: true, unit: '', majorEvery: 2 },
};

function parseDialValue(raw: string): {
  num: number;
  isDecimal: boolean;
  unit: string;
} {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  if (!match) {
    return { num: 24, isDecimal: false, unit: '格' };
  }
  const num = parseFloat(match[1]);
  const hasDot = match[1].includes('.');
  const unit = match[2].trim();
  return {
    num: Number.isNaN(num) ? 24 : num,
    isDecimal: hasDot,
    unit: unit || (hasDot ? '' : '格'),
  };
}

function formatDialValue(
  num: number,
  isDecimal: boolean,
  unit: string
): string {
  const safe = Math.max(0, num);
  const formatted = isDecimal ? safe.toFixed(1) : String(Math.round(safe));
  return unit ? `${formatted} ${unit}` : formatted;
}

const TICK_SPACING_PX = 16; // Horizontal pixels per detent step

export const GrinderDialControl: React.FC<GrinderDialControlProps> = ({
  value,
  scaleType,
  onChange,
}) => {
  const parsed = parseDialValue(value);
  const fixedMeta = scaleType ? SCALE_META[scaleType] : null;
  const isDecimal = fixedMeta ? fixedMeta.isDecimal : parsed.isDecimal;
  const unit = fixedMeta ? fixedMeta.unit : parsed.unit;
  const step = fixedMeta ? fixedMeta.step : parsed.isDecimal ? 0.1 : 1;
  const majorEvery = fixedMeta ? fixedMeta.majorEvery : 5;

  const currentStepIndex = Math.round(parsed.num / step);

  // Horizontal drag state (doesn't fight vertical page scroll!)
  const dragStartXRef = useRef<number | null>(null);
  const dragStartStepRef = useRef<number>(currentStepIndex);
  const lastFiredStepRef = useRef<number>(currentStepIndex);
  const hapticInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);

  const triggerHaptic = () => {
    // Android / Chromium Vibration API
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(10);
    }
  };

  const commitStepIndex = (nextIdx: number) => {
    const clampedIdx = Math.max(0, Math.min(200, nextIdx));
    if (clampedIdx !== lastFiredStepRef.current) {
      lastFiredStepRef.current = clampedIdx;
      triggerHaptic();
    }
    const nextNum = Number((clampedIdx * step).toFixed(1));
    const formatted = formatDialValue(nextNum, isDecimal, unit);
    if (formatted !== value) {
      onChange(formatted);
    }
  };

  const adjust = (deltaSteps: number) => {
    commitStepIndex(currentStepIndex + deltaSteps);
  };

  const toggleMode = (decimalMode: boolean) => {
    if (decimalMode === isDecimal) return;
    triggerHaptic();
    if (decimalMode) {
      const next = parsed.num > 12 ? 5.0 : parsed.num;
      onChange(formatDialValue(next, true, ''));
    } else {
      const next = parsed.num < 10 ? 24 : Math.round(parsed.num);
      onChange(formatDialValue(next, false, '格'));
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartXRef.current = e.clientX;
    dragStartStepRef.current = currentStepIndex;
    lastFiredStepRef.current = currentStepIndex;
    setIsDragging(true);
    setDragOffsetPx(0);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragStartXRef.current === null) return;
    // Swiping left increases grind number (like turning a dial ring), swiping right decreases
    const dx = dragStartXRef.current - e.clientX;
    const rawStepDelta = dx / TICK_SPACING_PX;
    const roundedDelta = Math.round(rawStepDelta);
    const subTickRemainder = (rawStepDelta - roundedDelta) * TICK_SPACING_PX;
    setDragOffsetPx(-subTickRemainder);
    commitStepIndex(dragStartStepRef.current + roundedDelta);
  };

  const handlePointerUp = () => {
    dragStartXRef.current = null;
    setIsDragging(false);
    setDragOffsetPx(0);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    adjust(delta > 0 ? 1 : -1);
  };

  // Render 25 visible ticks centered around currentStepIndex (-12 .. +12)
  const visibleOffsets = Array.from({ length: 25 }, (_, i) => i - 12);

  return (
    <div className="space-y-3">
      {/* Real (non-clipped, non-readOnly) iOS 17.4+ native switch for genuine Taptic Engine click feedback */}
      <input
        ref={hapticInputRef}
        id="brev-haptic-switch"
        type="checkbox"
        // @ts-expect-error Safari-specific switch attribute for Taptic feedback
        switch=""
        tabIndex={-1}
        aria-hidden="true"
        className="fixed -top-20 left-0 w-12 h-7 opacity-0 pointer-events-none"
      />

      {/* Top label & scale badge / fallback mode toggle */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          研磨刻度（左右滑動刻度尺微調）
        </span>
        {fixedMeta ? (
          <span className="px-2 py-0.5 border border-[var(--outline)] bg-[var(--surface-low)] font-mono-num text-[11px] font-medium text-[var(--accent-deep)]">
            {fixedMeta.label}
          </span>
        ) : (
          <div className="inline-flex border border-[var(--outline-strong)] bg-[var(--surface-low)] text-[10px]">
            <button
              type="button"
              onClick={() => toggleMode(false)}
              className={`px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                !isDecimal
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              格數 (C40)
            </button>
            <button
              type="button"
              onClick={() => toggleMode(true)}
              className={`px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                isDecimal
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              小數 (ZP6)
            </button>
          </div>
        )}
      </div>

      {/* Center Readout + Fine Detent +/- Labels (native <label> bound to iOS switch for direct Taptic click) */}
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor="brev-haptic-switch"
          role="button"
          tabIndex={0}
          onClick={() => adjust(-1)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              adjust(-1);
            }
          }}
          className="w-11 h-11 border border-[var(--outline-strong)] bg-[var(--surface-pure)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--surface-low)] active:scale-95 transition-colors transition-transform cursor-pointer shrink-0 select-none"
          aria-label="調細一格"
        >
          <Minus className="w-4 h-4" strokeWidth={2} />
        </label>

        <div className="flex flex-col items-center">
          <div className="font-mono-num text-3xl font-extrabold text-[var(--ink)] leading-none tracking-tight">
            {formatDialValue(parsed.num, isDecimal, '')}
            {unit && (
              <span className="text-sm font-medium text-[var(--ink-muted)] ml-1">
                {unit}
              </span>
            )}
          </div>
          <span className="text-[11px] text-[var(--ink-muted)] mt-1">
            ← 偏細 ｜ 偏粗 →
          </span>
        </div>

        <label
          htmlFor="brev-haptic-switch"
          role="button"
          tabIndex={0}
          onClick={() => adjust(1)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              adjust(1);
            }
          }}
          className="w-11 h-11 border border-[var(--outline-strong)] bg-[var(--surface-pure)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--surface-low)] active:scale-95 transition-colors transition-transform cursor-pointer shrink-0 select-none"
          aria-label="調粗一格"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
        </label>
      </div>

      {/* Horizontal Tactile Grinder Ruler (iPhone camera zoom wheel feel) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        role="slider"
        aria-label="磨豆機刻度尺"
        aria-valuenow={parsed.num}
        aria-valuemin={0}
        aria-valuemax={200 * step}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            adjust(1);
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            adjust(-1);
          }
        }}
        className={`relative h-16 border border-[var(--outline-strong)] bg-[var(--surface-pure)] overflow-hidden select-none touch-pan-y ${
          isDragging ? 'cursor-grabbing border-[var(--accent)]' : 'cursor-grab'
        }`}
      >
        {/* Fixed Center Accent Pointer Needle */}
        <div
          aria-hidden="true"
          className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] bg-[var(--accent)] z-20 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute top-0 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-[var(--accent)] z-20 pointer-events-none"
        />

        {/* Sliding Tick Marks with Soft Edge Fade */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            WebkitMaskImage:
              'linear-gradient(to right, transparent 0%, black 18%, black 82%, transparent 100%)',
            maskImage:
              'linear-gradient(to right, transparent 0%, black 18%, black 82%, transparent 100%)',
          }}
        >
          {visibleOffsets.map((offset) => {
            const tickIdx = currentStepIndex + offset;
            if (tickIdx < 0) return null;
            const isMajor = tickIdx % majorEvery === 0;
            const isCenter = offset === 0;
            const xOffset = offset * TICK_SPACING_PX + dragOffsetPx;
            const tickVal = Number((tickIdx * step).toFixed(1));

            return (
              <div
                key={tickIdx}
                className="absolute bottom-0 left-1/2 flex flex-col items-center"
                style={{
                  transform: `translateX(calc(-50% + ${xOffset}px))`,
                }}
              >
                {isMajor && (
                  <span
                    className={`font-mono-num text-[10px] mb-1.5 leading-none ${
                      isCenter
                        ? 'text-[var(--accent-deep)] font-bold'
                        : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {isDecimal ? tickVal.toFixed(1) : tickVal}
                  </span>
                )}
                <span
                  className={`block ${
                    isCenter
                      ? 'w-[2px] h-7 bg-[var(--accent)]'
                      : isMajor
                      ? 'w-[1.5px] h-6 bg-[var(--ink)]'
                      : 'w-[1px] h-3.5 bg-[var(--outline-strong)]'
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
