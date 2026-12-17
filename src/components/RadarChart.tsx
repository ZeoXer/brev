import React, { useEffect, useRef, useState } from 'react';
import { TastingRatings } from '../types/coffee';

interface RadarChartProps {
  ratings: TastingRatings;
  compareRatings?: TastingRatings;
  size?: number;
}

const AXES: { key: keyof TastingRatings; label: string }[] = [
  { key: 'acidity', label: '酸度' },
  { key: 'sweetness', label: '甜度' },
  { key: 'body', label: '口感' },
  { key: 'aftertaste', label: '尾韻' },
  { key: 'balance', label: '平衡' },
  { key: 'bitterness', label: '苦度' },
];

const ZERO_RATINGS: TastingRatings = {
  acidity: 0,
  sweetness: 0,
  body: 0,
  bitterness: 0,
  aftertaste: 0,
  balance: 0,
};

function lerpRatings(
  from: TastingRatings,
  to: TastingRatings,
  t: number
): TastingRatings {
  return {
    acidity: from.acidity + (to.acidity - from.acidity) * t,
    sweetness: from.sweetness + (to.sweetness - from.sweetness) * t,
    body: from.body + (to.body - from.body) * t,
    bitterness: from.bitterness + (to.bitterness - from.bitterness) * t,
    aftertaste: from.aftertaste + (to.aftertaste - from.aftertaste) * t,
    balance: from.balance + (to.balance - from.balance) * t,
  };
}

function easeOutBackSoft(x: number): number {
  const c1 = 0.75;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function useAnimatedRatings(
  target: TastingRatings | undefined,
  durationMs = 460
): TastingRatings | undefined {
  const [current, setCurrent] = useState<TastingRatings | undefined>(() =>
    target ? ZERO_RATINGS : undefined
  );
  const currentRef = useRef<TastingRatings>(ZERO_RATINGS);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!target) {
      setCurrent(undefined);
      currentRef.current = ZERO_RATINGS;
      return;
    }

    const from = { ...currentRef.current };
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / durationMs);
      const easedT = rawT === 1 ? 1 : easeOutBackSoft(rawT);
      const next = lerpRatings(from, target, easedT);
      currentRef.current = next;
      setCurrent(next);

      if (rawT < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [
    target?.acidity,
    target?.sweetness,
    target?.body,
    target?.bitterness,
    target?.aftertaste,
    target?.balance,
    durationMs,
  ]);

  return current;
}

export const RadarChart: React.FC<RadarChartProps> = ({
  ratings,
  compareRatings,
  size = 240,
}) => {
  const animatedPrimary = useAnimatedRatings(ratings, 460) ?? ZERO_RATINGS;
  const animatedCompare = useAnimatedRatings(compareRatings, 460);

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.30;
  const labelRadius = radius + 16;
  const levels = 5;

  const getPoint = (index: number, value: number) => {
    const clamped = Math.max(0, Math.min(5.2, value));
    const angle = (Math.PI * 2 * index) / AXES.length - Math.PI / 2;
    const r = (clamped / 5) * radius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const getLabelMeta = (index: number) => {
    const angle = (Math.PI * 2 * index) / AXES.length - Math.PI / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const extraR = Math.abs(cos) > 0.2 ? 4 : 2;
    const x = cx + (labelRadius + extraR) * cos;
    const y = cy + (labelRadius + extraR) * sin;
    const anchor: 'start' | 'middle' | 'end' =
      cos > 0.2 ? 'start' : cos < -0.2 ? 'end' : 'middle';
    return { x, y, anchor };
  };

  const toPolygon = (rData: TastingRatings) =>
    AXES.map((axis, i) => {
      const pt = getPoint(i, rData[axis.key] ?? 0);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    }).join(' ');

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="mx-auto select-none overflow-visible"
      role="img"
      aria-label="六維感官風味雷達圖"
    >
      {/* Concentric web rings */}
      {Array.from({ length: levels }, (_, idx) => {
        const levelVal = idx + 1;
        const pts = AXES.map((_, i) => {
          const p = getPoint(i, levelVal);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        }).join(' ');
        return (
          <polygon
            key={levelVal}
            points={pts}
            fill="none"
            stroke="var(--chart-grid)"
            strokeWidth={levelVal === 5 ? 1.1 : 0.8}
          />
        );
      })}

      {/* Axis spokes & external labels with inline scores */}
      {AXES.map((axis, i) => {
        const end = getPoint(i, 5);
        const labelMeta = getLabelMeta(i);
        const scoreVal = ratings[axis.key] ?? 0;
        return (
          <g key={axis.key}>
            <line
              x1={cx}
              y1={cy}
              x2={end.x}
              y2={end.y}
              stroke="var(--chart-grid)"
              strokeWidth={0.9}
            />
            <text
              x={labelMeta.x}
              y={labelMeta.y}
              textAnchor={labelMeta.anchor}
              dominantBaseline="middle"
              fill="var(--chart-ink)"
              className="text-[11px] font-medium"
            >
              {axis.label}
              <tspan
                fill="var(--chart-accent-text)"
                className="font-mono-num font-semibold"
              >
                {' '}
                {scoreVal}
              </tspan>
            </text>
          </g>
        );
      })}

      {/* Optional comparison polygon */}
      {animatedCompare && (
        <polygon
          points={toPolygon(animatedCompare)}
          fill="rgba(75, 100, 74, 0.16)"
          stroke="var(--success)"
          strokeWidth={1.6}
          strokeDasharray="4 2"
        />
      )}

      {/* Primary rating polygon */}
      <polygon
        points={toPolygon(animatedPrimary)}
        fill="var(--chart-accent-fill)"
        stroke="var(--accent)"
        strokeWidth={2}
        strokeLinejoin="round"
      />

      {/* Data points */}
      {AXES.map((axis, i) => {
        const pt = getPoint(i, animatedPrimary[axis.key] ?? 0);
        return (
          <circle
            key={axis.key}
            cx={pt.x}
            cy={pt.y}
            r={3.2}
            fill="var(--accent)"
            stroke="var(--chart-paper)"
            strokeWidth={1.5}
          />
        );
      })}
    </svg>
  );
};
