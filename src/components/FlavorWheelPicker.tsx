import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { FLAVOR_WHEEL, findFlavorCategory } from '../data/flavorWheel';

interface FlavorWheelPickerProps {
  selected: string[];
  onChange: (flavors: string[]) => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeRingWedge(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number
) {
  const startOuter = polarToCartesian(cx, cy, outerR, endAngle);
  const endOuter = polarToCartesian(cx, cy, outerR, startAngle);
  const startInner = polarToCartesian(cx, cy, innerR, endAngle);
  const endInner = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';

  return [
    'M',
    startOuter.x.toFixed(2),
    startOuter.y.toFixed(2),
    'A',
    outerR,
    outerR,
    0,
    largeArc,
    0,
    endOuter.x.toFixed(2),
    endOuter.y.toFixed(2),
    'L',
    endInner.x.toFixed(2),
    endInner.y.toFixed(2),
    'A',
    innerR,
    innerR,
    0,
    largeArc,
    1,
    startInner.x.toFixed(2),
    startInner.y.toFixed(2),
    'Z',
  ].join(' ');
}

export const FlavorWheelPicker: React.FC<FlavorWheelPickerProps> = ({
  selected,
  onChange,
}) => {
  const [activeCatId, setActiveCatId] = useState<string>(FLAVOR_WHEEL[0].id);
  const [query, setQuery] = useState('');

  const toggleFlavor = (flavor: string) => {
    if (selected.includes(flavor)) {
      onChange(selected.filter((f) => f !== flavor));
    } else {
      onChange([...selected, flavor]);
    }
  };

  const addCustomFlavor = () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    if (!selected.includes(trimmed)) {
      onChange([...selected, trimmed]);
    }
    setQuery('');
  };

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const matches: { flavor: string; catLabel: string; color: string }[] = [];
    FLAVOR_WHEEL.forEach((cat) => {
      cat.subcategories.forEach((sub) => {
        sub.flavors.forEach((f) => {
          if (f.toLowerCase().includes(q) || sub.group.includes(q)) {
            matches.push({ flavor: f, catLabel: cat.label, color: cat.color });
          }
        });
      });
    });
    return matches;
  }, [query]);

  const activeCategory =
    FLAVOR_WHEEL.find((c) => c.id === activeCatId) ?? FLAVOR_WHEEL[0];

  const sliceAngle = 360 / FLAVOR_WHEEL.length;
  const cx = 136;
  const cy = 136;

  return (
    <div className="space-y-3.5">
      {/* Selected flavor chips — fixed min-height slot so selecting the first tag never shifts layout */}
      <div className="min-h-[36px] flex flex-wrap items-center gap-1.5">
        {selected.length === 0 ? (
          <span className="text-xs text-[var(--ink-muted)]">
            尚未標記風味，請點選下方輪盤或搜尋加入
          </span>
        ) : (
          selected.map((flavor) => {
            const cat = findFlavorCategory(flavor);
            return (
              <button
                key={flavor}
                type="button"
                onClick={() => toggleFlavor(flavor)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--outline-strong)] bg-[var(--surface-pure)] text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
              >
                <span
                  className="w-2 h-2 shrink-0"
                  style={{ backgroundColor: cat?.color ?? 'var(--stone)' }}
                />
                <span>{flavor}</span>
                <X className="w-3 h-3 text-[var(--ink-muted)]" />
              </button>
            );
          })
        )}
      </div>

      {/* Search / Custom input */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[var(--stone)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addCustomFlavor();
              }
            }}
            placeholder="搜尋風味（如：白桃、茉莉花）或輸入自訂標籤..."
            className="w-full pl-9 pr-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--ink)] transition-colors"
          />
        </div>
        {query.trim() && (
          <button
            type="button"
            onClick={addCustomFlavor}
            className="inline-flex items-center gap-1 px-3 py-2 bg-[var(--primary)] text-[var(--on-primary)] text-xs font-medium hover:opacity-90 transition shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            新增
          </button>
        )}
      </div>

      {/* Search results OR Circular Interactive Flavor Wheel + Fixed-height Sub-flavors */}
      {searchResults ? (
        <div className="bg-[var(--surface)] border border-[var(--outline)] p-3.5 min-h-[120px]">
          {searchResults.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">
              找不到預設風味，按右方「新增」可直接加入「{query}」。
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {searchResults.map((item) => {
                const isSelected = selected.includes(item.flavor);
                return (
                  <button
                    key={item.flavor}
                    type="button"
                    onClick={() => toggleFlavor(item.flavor)}
                    className={`px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                        : 'bg-[var(--surface-pure)] border-[var(--outline)] text-[var(--ink)] hover:border-[var(--ink)]'
                    }`}
                  >
                    {item.flavor}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center bg-[var(--surface)] border border-[var(--outline)] p-4">
          {/* Interactive Circular SVG Flavor Wheel */}
          <div className="md:col-span-6 flex flex-col items-center justify-center md:self-center">
            <svg
              viewBox="0 0 272 272"
              className="w-[268px] h-[268px] select-none overflow-visible"
              role="img"
              aria-label="七大類咖啡風味輪盤"
            >
              <circle
                cx={cx}
                cy={cy}
                r="120"
                fill="none"
                stroke="var(--chart-grid)"
                strokeWidth="1"
                strokeDasharray="3 3"
              />

              {FLAVOR_WHEEL.map((cat, idx) => {
                const startA = idx * sliceAngle + 1.2;
                const endA = (idx + 1) * sliceAngle - 1.2;
                const midA = (startA + endA) / 2;
                const isActive = cat.id === activeCatId;
                const countInCat = cat.subcategories.reduce(
                  (acc, sub) =>
                    acc + sub.flavors.filter((f) => selected.includes(f)).length,
                  0
                );

                const outerR = isActive ? 114 : 106;
                const innerR = 46;
                const pathD = describeRingWedge(
                  cx,
                  cy,
                  innerR,
                  outerR,
                  startA,
                  endA
                );
                const labelPt = polarToCartesian(
                  cx,
                  cy,
                  isActive ? 82 : 77,
                  midA
                );

                return (
                  <g
                    key={cat.id}
                    onClick={() => setActiveCatId(cat.id)}
                    className="cursor-pointer"
                  >
                    <path
                      d={pathD}
                      fill={cat.color}
                      opacity={isActive ? 0.96 : 0.62}
                      stroke={isActive ? 'var(--chart-ink)' : 'var(--chart-paper)'}
                      strokeWidth={isActive ? 2 : 1.5}
                      className="transition-opacity duration-150 hover:opacity-100"
                    />
                    <text
                      x={labelPt.x}
                      y={labelPt.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-white text-[10.5px] font-semibold pointer-events-none"
                    >
                      {cat.label}
                    </text>
                    {countInCat > 0 &&
                      (() => {
                        const badgePt = polarToCartesian(
                          cx,
                          cy,
                          outerR + 2,
                          midA + 14
                        );
                        return (
                          <g className="pointer-events-none">
                            <circle
                              cx={badgePt.x}
                              cy={badgePt.y}
                              r="10.5"
                              fill="var(--chart-ink)"
                              stroke="var(--chart-paper)"
                              strokeWidth="2"
                            />
                            <text
                              x={badgePt.x}
                              y={badgePt.y + 0.8}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              fill="var(--chart-paper)"
                              className="text-[11px] font-mono-num font-bold"
                            >
                              {countInCat}
                            </text>
                          </g>
                        );
                      })()}
                  </g>
                );
              })}

              {/* Center Hub */}
              <circle
                cx={cx}
                cy={cy}
                r="42"
                fill="var(--chart-paper)"
                stroke="var(--chart-grid)"
                strokeWidth="1.2"
              />
              <text
                x={cx}
                y={cy - 5}
                textAnchor="middle"
                dominantBaseline="middle"
                className="text-[12px] font-semibold"
                fill={activeCategory.color}
              >
                {activeCategory.label}
              </text>
              <text
                x={cx}
                y={cy + 11}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="var(--chart-muted)"
                className="font-mono-num text-[9.5px]"
              >
                {selected.length} NOTES
              </text>
            </svg>
          </div>

          {/* Right Panel: Fixed-height Subcategories & Flavor Tags */}
          <div className="md:col-span-6 md:h-[340px] md:overflow-y-auto md:self-start pr-1 space-y-3">
            <div className="flex items-center gap-2 pb-1.5 border-b border-[var(--outline)]">
              <span
                className="w-2.5 h-2.5 shrink-0"
                style={{ backgroundColor: activeCategory.color }}
              />
              <span className="text-sm font-semibold text-[var(--ink)]">
                {activeCategory.label}細項風味
              </span>
            </div>

            {activeCategory.subcategories.map((sub) => (
              <div key={sub.group} className="space-y-1.5">
                <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                  {sub.group}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {sub.flavors.map((flavor) => {
                    const isSelected = selected.includes(flavor);
                    return (
                      <button
                        key={flavor}
                        type="button"
                        onClick={() => toggleFlavor(flavor)}
                        className={`px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                            : 'bg-[var(--surface-pure)] border-[var(--outline)] text-[var(--ink)] hover:border-[var(--ink)]'
                        }`}
                      >
                        {flavor}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
