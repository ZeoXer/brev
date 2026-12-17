import React, { useEffect, useId, useRef, useState } from 'react';
import { PourStep } from '../types/coffee';
import { formatSeconds } from '../services/aiBeanRecognition';

interface PourCurveChartProps {
  steps: PourStep[];
  totalTimeSeconds: number;
  totalWaterGrams: number;
  height?: number;
  animate?: boolean;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export const PourCurveChart: React.FC<PourCurveChartProps> = ({
  steps,
  totalTimeSeconds,
  totalWaterGrams,
  height = 152,
  animate = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const [progress, setProgress] = useState<number>(animate ? 0 : 1);
  const rafRef = useRef<number | null>(null);

  const stepsKey = steps
    .map((s) => `${s.timeSeconds}:${s.targetWaterGrams}`)
    .join('|');

  useEffect(() => {
    if (!animate) {
      setProgress(1);
      return;
    }

    setProgress(0);
    const start = performance.now();
    const duration = 700;

    const tick = (now: number) => {
      const raw = Math.min(1, (now - start) / duration);
      setProgress(easeOutCubic(raw));
      if (raw < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [animate, stepsKey, totalTimeSeconds, totalWaterGrams]);

  const sorted = [...steps].sort((a, b) => a.timeSeconds - b.timeSeconds);
  const maxWater = Math.max(
    totalWaterGrams || 240,
    ...sorted.map((s) => s.targetWaterGrams),
    100
  );
  const maxTime = Math.max(
    totalTimeSeconds || 150,
    ...(sorted.length > 0 ? [sorted[sorted.length - 1].timeSeconds + 25] : [120]),
    60
  );

  const width = 360;
  const padL = 36;
  const padR = 14;
  const padT = 18;
  const padB = 26;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const xOf = (sec: number) => padL + (sec / maxTime) * chartW;
  const yOf = (water: number) => padT + chartH - (water / maxWater) * chartH;

  const points: { x: number; y: number; step?: PourStep }[] = [
    { x: xOf(0), y: yOf(0) },
  ];

  let prevWater = 0;
  sorted.forEach((step, idx) => {
    const startX = xOf(step.timeSeconds);
    if (step.timeSeconds > 0) {
      points.push({ x: startX, y: yOf(prevWater) });
    }
    const nextStart =
      idx < sorted.length - 1 ? sorted[idx + 1].timeSeconds : maxTime;
    const rampDuration = Math.min(
      14,
      Math.max(6, (nextStart - step.timeSeconds) * 0.45)
    );
    const endX = xOf(Math.min(maxTime, step.timeSeconds + rampDuration));
    points.push({ x: endX, y: yOf(step.targetWaterGrams), step });
    prevWater = step.targetWaterGrams;
  });

  if (sorted.length > 0) {
    points.push({ x: xOf(maxTime), y: yOf(prevWater) });
  }

  const lineD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaD = `${lineD} L ${xOf(maxTime).toFixed(1)} ${yOf(0).toFixed(
    1
  )} L ${xOf(0).toFixed(1)} ${yOf(0).toFixed(1)} Z`;

  const sweepRightX = padL + progress * (chartW + padR);
  const clipId = `pour-clip-${uid}`;
  const gradId = `pour-grad-${uid}`;

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none"
        role="img"
        aria-label="分段注水時間與累計水量曲線圖"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.20" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
          </linearGradient>
          <clipPath id={clipId}>
            <rect
              x={padL - 4}
              y={0}
              width={Math.max(0, sweepRightX - (padL - 4))}
              height={height}
            />
          </clipPath>
        </defs>

        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((ratio) => {
          const val = Math.round(maxWater * ratio);
          const y = yOf(val);
          return (
            <g key={ratio}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="var(--chart-grid)"
                strokeWidth={1}
                strokeDasharray={ratio === 0 ? undefined : '3 3'}
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fill="var(--chart-muted)"
                className="text-[9px] font-mono-num"
              >
                {val}g
              </text>
            </g>
          );
        })}

        {/* Animated Area & Line */}
        {sorted.length > 0 && (
          <g clipPath={animate ? `url(#${clipId})` : undefined}>
            <path d={areaD} fill={`url(#${gradId})`} />
            <path
              d={lineD}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Step markers */}
        {points
          .filter((p) => p.step)
          .map((p) => {
            const st = p.step!;
            const revealed = !animate || sweepRightX >= p.x - 2;
            return (
              <g
                key={st.id}
                style={{
                  opacity: revealed ? 1 : 0,
                  transition: animate ? 'opacity 180ms ease-out' : undefined,
                }}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={3.5}
                  fill="var(--chart-ink)"
                  stroke="var(--chart-paper)"
                  strokeWidth={1.4}
                />
                <text
                  x={p.x}
                  y={Math.max(11, p.y - 7)}
                  textAnchor="middle"
                  fill="var(--chart-ink)"
                  className="text-[9px] font-mono-num font-medium"
                >
                  {st.targetWaterGrams}g
                </text>
              </g>
            );
          })}

        {/* X axis ticks */}
        {[0, Math.round(maxTime / 2), maxTime].map((sec, idx) => (
          <text
            key={idx}
            x={xOf(sec)}
            y={height - 6}
            textAnchor={idx === 0 ? 'start' : idx === 2 ? 'end' : 'middle'}
            fill="var(--chart-muted)"
            className="text-[9px] font-mono-num"
          >
            {formatSeconds(sec)}
          </text>
        ))}
      </svg>
    </div>
  );
};
