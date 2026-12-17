import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ChevronRight,
  Edit3,
  MoreHorizontal,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { BrewLog, CoffeeBean, RoastLevel } from '../types/coffee';
import {
  formatDaysSinceRoast,
  formatSeconds,
} from '../services/aiBeanRecognition';
import { RadarChart } from './RadarChart';
import { PourCurveChart } from './PourCurveChart';
import { findFlavorCategory } from '../data/flavorWheel';
import { CoffeeBeanIcon, GooseneckKettleIcon } from './NavIcons';
import { EditorialConfirmDialog } from './EditorialControls';
import { getDefaultBagColor } from '../data/bagColors';

interface BeansViewProps {
  beans: CoffeeBean[];
  brews: BrewLog[];
  onAddBean: () => void;
  onEditBean: (bean: CoffeeBean) => void;
  onToggleArchive: (bean: CoffeeBean) => void;
  onDeleteBean: (id: string) => void;
  onDeleteBrew: (id: string) => void;
  onBrewBean: (beanId: string) => void;
}

const CoffeeBag3DCard: React.FC<{
  bean: CoffeeBean;
}> = ({ bean }) => {
  const bagColor = bean.bagColor || getDefaultBagColor(bean.roastLevel);

  return (
    <div className="relative w-[178px] sm:w-[202px] shrink-0 select-none transition-transform duration-150 group-hover:-translate-y-0.5">
      <div className="relative w-full aspect-[480/638]">
        {/* Layer 1A: Dynamic Custom Bag Color Masked to Exact Pouch Silhouette */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: bagColor,
            WebkitMaskImage: 'url(/bags/bag-base-gray.png)',
            maskImage: 'url(/bags/bag-base-gray.png)',
            WebkitMaskSize: 'contain',
            maskSize: 'contain',
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
            WebkitMaskPosition: 'center',
            maskPosition: 'center',
          }}
        />

        {/* Layer 1B: Photorealistic Neutral Grayscale Shading & Creases (multiply) */}
        <img
          src="/bags/bag-base-gray.png"
          alt=""
          aria-hidden="true"
          className="relative w-full h-full object-contain block pointer-events-none mix-blend-multiply"
          loading="lazy"
        />

        {/* Layer 2: Live Dynamic HTML Label (Centered under Valve + Perspective Aligned to Bag Angle) */}
        <div
          className="absolute flex flex-col justify-between bg-[var(--bag-label-bg)] px-2.5 py-2 overflow-hidden"
          style={{
            top: '33%',
            left: '9.5%',
            right: '31.5%',
            bottom: '11.5%',
            transform: 'perspective(580px) rotateY(-5deg) skewY(1.4deg)',
            transformOrigin: 'center center',
          }}
        >
          {/* Editorial Printer's Green Top Accent Bar */}
          <div className="absolute top-0 inset-x-0 h-[4.5px] bg-[var(--bag-label-accent)]" />

          <div className="space-y-0.5 pt-1.5">
            <div className="font-mono-num text-[10px] text-[var(--bag-label-muted)] truncate">
              {bean.roaster}
            </div>
            <h3 className="text-[12.5px] sm:text-[13.5px] font-extrabold text-[var(--bag-label-ink)] leading-snug line-clamp-2 group-hover:text-[var(--bag-label-accent)] transition-colors">
              {bean.name}
            </h3>
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap gap-1">
              <span className="px-1 py-0.5 border border-[var(--bag-label-border)] text-[var(--bag-label-ink)] text-[9px] leading-none whitespace-nowrap">
                {bean.process}
              </span>
              <span className="px-1 py-0.5 border border-[var(--bag-label-border)] text-[var(--bag-label-ink)] text-[9px] leading-none whitespace-nowrap">
                {bean.roastLevel}
              </span>
            </div>
            {bean.roastDate && (
              <div className="pt-0.5 border-t border-[var(--bag-label-border)] font-mono-num text-[9px] text-[var(--bag-label-muted)]">
                {bean.roastDate.replace(/-/g, '.')}
              </div>
            )}
          </div>

          {bean.officialNotes.length > 0 && (
            <div className="text-[9.5px] font-medium text-[var(--bag-label-ink)] truncate">
              {bean.officialNotes.slice(0, 3).join(' / ')}
            </div>
          )}
        </div>

        {/* Layer 3: Subtle Crease & Studio Lighting Overlay (mix-blend-multiply) */}
        <img
          src="/bags/bag-crease-overlay.png"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-contain pointer-events-none mix-blend-multiply opacity-70"
          loading="lazy"
        />

        {/* Accent: Small cluster of roasted coffee beans nestled beside the bag */}
        <img
          src="/bags/coffee-beans-accent.png"
          alt=""
          aria-hidden="true"
          className="absolute pointer-events-none select-none drop-shadow-[0_3px_4px_rgba(0,0,0,0.22)]"
          style={{
            width: '36%',
            right: '-2%',
            bottom: '1.5%',
          }}
          loading="lazy"
        />
      </div>
    </div>
  );
};

export const BeansView: React.FC<BeansViewProps> = ({
  beans,
  brews,
  onAddBean,
  onEditBean,
  onToggleArchive,
  onDeleteBean,
  onDeleteBrew,
  onBrewBean,
}) => {
  const [filter, setFilter] = useState<'active' | 'archived'>('active');
  const [search, setSearch] = useState('');
  const [selectedBeanId, setSelectedBeanId] = useState<string | null>(null);
  const [selectedBrewId, setSelectedBrewId] = useState<string>('');
  const [detailSubTab, setDetailSubTab] = useState<'flavor' | 'steps'>('flavor');
  const [isActionMenuOpen, setIsActionMenuOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  const filteredBeans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return beans.filter((b) => {
      if (filter === 'active' && b.archived) return false;
      if (filter === 'archived' && !b.archived) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.roaster.toLowerCase().includes(q) ||
        b.origin.toLowerCase().includes(q) ||
        b.officialNotes.some((n) => n.toLowerCase().includes(q))
      );
    });
  }, [beans, filter, search]);

  const activeCount = beans.filter((b) => !b.archived).length;
  const archivedCount = beans.filter((b) => b.archived).length;
  const totalRemainingGrams = useMemo(
    () =>
      beans
        .filter((b) => !b.archived)
        .reduce((sum, b) => sum + Math.max(0, b.remainingGrams), 0),
    [beans]
  );
  const overallAvgScore = useMemo(() => {
    if (brews.length === 0) return null;
    const total = brews.reduce((sum, br) => sum + br.overallScore, 0);
    return (total / brews.length).toFixed(1);
  }, [brews]);

  const selectedBean = beans.find((b) => b.id === selectedBeanId) ?? null;

  const selectedBeanBrews = useMemo(() => {
    if (!selectedBean) return [];
    return brews
      .filter((br) => br.beanId === selectedBean.id)
      .sort(
        (a, b) =>
          new Date(a.brewedAt).getTime() - new Date(b.brewedAt).getTime()
      );
  }, [brews, selectedBean]);

  const openBeanDetail = (bean: CoffeeBean) => {
    setSelectedBeanId(bean.id);
    setDetailSubTab('flavor');
    setIsActionMenuOpen(false);
    const latest = brews
      .filter((br) => br.beanId === bean.id)
      .sort(
        (a, b) =>
          new Date(b.brewedAt).getTime() - new Date(a.brewedAt).getTime()
      )[0];
    setSelectedBrewId(latest?.id ?? '');
  };

  const activeBrew =
    selectedBeanBrews.find((b) => b.id === selectedBrewId) ??
    selectedBeanBrews[selectedBeanBrews.length - 1];

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Top Editorial Header with 4px Heavy Ink Rule */}
      <header className="editorial-rule-heavy pt-5 flex flex-col gap-5 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-3.5">
            <h1 className="text-4xl font-extrabold text-[var(--ink)]">
              咖啡豆單
            </h1>
            <span className="font-mono-num text-sm font-medium text-[var(--ink-muted)]">
              {filter === 'active'
                ? `${activeCount} 支進行中`
                : `${archivedCount} 支已喝完`}
            </span>
          </div>

          <button
            type="button"
            onClick={onAddBean}
            className="hidden md:inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[var(--primary)] text-[var(--on-primary)] border border-[var(--primary)] text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-opacity transition-transform cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>新增咖啡豆</span>
          </button>
        </div>

        {/* Inverted Ink Band: Real Cellar Telemetry (Editorial Signature) */}
        <section
          aria-label="豆單總覽數據"
          className="editorial-ink-band grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x editorial-ink-band-rule"
        >
          <div className="px-5 py-4 flex flex-col gap-1 border-r sm:border-r-0 editorial-ink-band-rule">
            <span className="text-xs editorial-ink-band-muted">進行中豆單</span>
            <span className="font-mono-num text-3xl font-extrabold leading-none">
              {activeCount}
              <span className="text-sm font-normal editorial-ink-band-muted ml-1">支</span>
            </span>
          </div>
          <div className="px-5 py-4 flex flex-col gap-1 editorial-ink-band-rule">
            <span className="text-xs editorial-ink-band-muted">剩餘總克數</span>
            <span className="font-mono-num text-3xl font-extrabold leading-none">
              {totalRemainingGrams}
              <span className="text-sm font-normal editorial-ink-band-muted ml-1">g</span>
            </span>
          </div>
          <div className="px-5 py-4 flex flex-col gap-1 border-r sm:border-r-0 editorial-ink-band-rule">
            <span className="text-xs editorial-ink-band-muted">累積沖煮</span>
            <span className="font-mono-num text-3xl font-extrabold leading-none">
              {brews.length}
              <span className="text-sm font-normal editorial-ink-band-muted ml-1">杯</span>
            </span>
          </div>
          <div className="px-5 py-4 flex flex-col gap-1 editorial-ink-band-rule">
            <span className="text-xs editorial-ink-band-muted">平均杯測評分</span>
            <span className="font-mono-num text-3xl font-extrabold leading-none">
              {overallAvgScore ?? '-'}
              {overallAvgScore && (
                <span className="text-sm font-normal editorial-ink-band-muted ml-1">/ 5.0</span>
              )}
            </span>
          </div>
        </section>

        {/* Filter & Search Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div
            role="tablist"
            aria-label="豆單狀態篩選"
            className="inline-flex border border-[var(--outline-strong)] bg-[var(--surface-pure)] self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'active'}
              onClick={() => setFilter('active')}
              className={`px-5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                filter === 'active'
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              進行中
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'archived'}
              onClick={() => setFilter('archived')}
              className={`px-5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                filter === 'archived'
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              已喝完
            </button>
          </div>

          <div className="relative w-full sm:w-80">
            <Search
              className="w-4 h-4 text-[var(--stone)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.6}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜尋豆名、烘焙商或風味..."
              className="w-full pl-10 pr-3.5 py-2 bg-[var(--surface-pure)] border border-[var(--outline-strong)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
            />
          </div>
        </div>
      </header>

      {/* Unboxed Editorial Bean Directory (Hairline Rows + Column Rule) */}
      {filteredBeans.length === 0 ? (
        <div className="border-t border-b border-[var(--outline)] py-14 text-center space-y-3">
          <CoffeeBeanIcon className="w-9 h-9 text-[var(--stone)] mx-auto" />
          <p className="font-editorial-serif text-base text-[var(--ink-muted)]">
            {filter === 'active'
              ? '目前沒有符合條件的咖啡豆紀錄。'
              : '尚無已喝完的豆子紀錄。'}
          </p>
          {filter === 'active' && (
            <button
              type="button"
              onClick={onAddBean}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[var(--primary)] text-[var(--on-primary)] text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              新增咖啡豆
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 border-t-2 border-[var(--ink)]">
          {filteredBeans.map((bean, idx) => {
            const beanBrews = brews.filter((br) => br.beanId === bean.id);
            const avgScore =
              beanBrews.length > 0
                ? (
                    beanBrews.reduce((sum, br) => sum + br.overallScore, 0) /
                    beanBrews.length
                  ).toFixed(1)
                : null;
            const pct = Math.min(
              100,
              Math.max(
                0,
                Math.round((bean.remainingGrams / bean.weightGrams) * 100)
              )
            );
            const isRightCol = idx % 2 === 1;

            return (
              <article
                key={bean.id}
                onClick={() => openBeanDetail(bean)}
                className={`group cursor-pointer border-b border-[var(--outline)] ${
                  isRightCol ? 'lg:border-l lg:border-[var(--outline)] lg:pl-8' : 'lg:pr-8'
                } py-6 px-2 sm:px-3 hover:bg-[var(--surface-low)]/50 flex items-stretch justify-between gap-4 transition-colors duration-150 h-full`}
              >
                {/* Left: 3D Coffee Bag */}
                <div className="flex items-center">
                  <CoffeeBag3DCard bean={bean} />
                </div>

                {/* Right: Right-aligned editorial stats + primary action */}
                <div className="flex-1 flex flex-col justify-between items-end text-right py-1 min-w-0 gap-3">
                  {/* Average Score + Brew count */}
                  <div className="flex flex-col items-end gap-1">
                    {avgScore ? (
                      <div className="inline-flex items-center gap-1.5">
                        <Star className="w-4 h-4 fill-[var(--accent)] text-[var(--accent)]" />
                        <span className="font-mono-num text-3xl font-extrabold tracking-tight text-[var(--accent-deep)] leading-none">
                          {avgScore}
                        </span>
                        <span className="font-mono-num text-sm text-[var(--ink-muted)]">
                          / 5.0
                        </span>
                      </div>
                    ) : (
                      <span className="text-sm text-[var(--ink-muted)]">
                        尚無評分
                      </span>
                    )}
                    <span className="inline-flex items-center gap-0.5 text-sm text-[var(--ink-muted)] group-hover:text-[var(--ink)] underline decoration-[var(--outline-strong)] group-hover:decoration-[var(--accent)] underline-offset-4 transition-colors">
                      <span>{beanBrews.length} 杯紀錄</span>
                      <ChevronRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </span>
                  </div>

                  {/* Remaining Weight (Square editorial bar) */}
                  <div className="w-full max-w-[168px] flex flex-col items-end gap-1.5">
                    <span className="font-mono-num text-sm font-medium text-[var(--ink)]">
                      {bean.remainingGrams}g{' '}
                      <span className="text-[var(--ink-muted)] font-normal">
                        / {bean.weightGrams}g
                      </span>
                    </span>
                    <div className="w-full h-2 bg-[var(--outline)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--primary)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Action */}
                  {!bean.archived && bean.remainingGrams > 0 ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onBrewBean(bean.id);
                      }}
                      className="group/brew inline-flex items-center justify-center gap-2 px-4 py-2 bg-[var(--primary)] text-[var(--on-primary)] border border-[var(--primary)] text-sm font-semibold hover:opacity-90 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-transform duration-150 cursor-pointer"
                    >
                      <GooseneckKettleIcon className="w-4 h-4 transition-transform duration-150 group-hover/brew:-rotate-12" />
                      <span>沖這支</span>
                    </button>
                  ) : (
                    <span className="px-2.5 py-1 border border-[var(--outline)] text-xs font-medium text-[var(--ink-muted)]">
                      已喝完
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Bean Detail Modal */}
      {selectedBean && (
        <div
          onClick={() => {
            setIsActionMenuOpen(false);
            setSelectedBeanId(null);
          }}
          className="modal-backdrop-in fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--backdrop)] backdrop-blur-[1px] p-0 sm:p-4"
        >
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (isActionMenuOpen) setIsActionMenuOpen(false);
            }}
            className="modal-sheet-up w-full max-w-3xl max-h-[90vh] flex flex-col bg-[var(--surface-pure)] border-t-4 border-t-[var(--ink)] border-x border-b border-[var(--outline-strong)] text-[var(--ink)] overflow-hidden"
          >
            {/* Modal Header: Single-line bean title + compact More (⋯) & Close (×) */}
            <header className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[var(--outline)] bg-[var(--surface-pure)] shrink-0">
              <div className="min-w-0 flex-1">
                <p className="font-mono-num text-xs font-medium text-[var(--ink-muted)] truncate">
                  {selectedBean.roaster}
                </p>
                <h2 className="text-lg sm:text-2xl font-extrabold text-[var(--ink)] truncate leading-snug">
                  {selectedBean.name}
                </h2>
              </div>
              <div className="relative flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsActionMenuOpen((prev) => !prev);
                  }}
                  aria-label="更多操作"
                  aria-expanded={isActionMenuOpen}
                  className={`w-9 h-9 inline-flex items-center justify-center border transition-colors cursor-pointer ${
                    isActionMenuOpen
                      ? 'border-[var(--ink)] bg-[var(--surface-low)] text-[var(--ink)]'
                      : 'border-[var(--outline)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--outline-strong)]'
                  }`}
                >
                  <MoreHorizontal className="w-4 h-4" strokeWidth={1.75} />
                </button>

                {isActionMenuOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-10 top-11 z-20 w-40 bg-[var(--surface-pure)] border border-[var(--ink)] border-t-2 border-t-[var(--accent)] py-1 flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedBean;
                        setIsActionMenuOpen(false);
                        setSelectedBeanId(null);
                        onEditBean(target);
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-sm text-[var(--ink)] hover:bg-[var(--surface-low)] flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4 text-[var(--ink-muted)]" strokeWidth={1.6} />
                      <span>編輯豆子</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsActionMenuOpen(false);
                        onToggleArchive(selectedBean);
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-sm text-[var(--ink)] hover:bg-[var(--surface-low)] flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      {selectedBean.archived ? (
                        <ArchiveRestore className="w-4 h-4 text-[var(--ink-muted)]" strokeWidth={1.6} />
                      ) : (
                        <Archive className="w-4 h-4 text-[var(--ink-muted)]" strokeWidth={1.6} />
                      )}
                      <span>
                        {selectedBean.archived ? '移回進行中' : '標記已喝完'}
                      </span>
                    </button>
                    <div className="my-1 border-t border-[var(--outline)]" />
                    <button
                      type="button"
                      onClick={() => {
                        const id = selectedBean.id;
                        const name = selectedBean.name;
                        setIsActionMenuOpen(false);
                        setConfirmState({
                          title: '刪除咖啡豆',
                          message: `確定要刪除「${name}」嗎？此動作無法復原。`,
                          confirmLabel: '確定刪除',
                          onConfirm: () => {
                            onDeleteBean(id);
                            setSelectedBeanId(null);
                            setConfirmState(null);
                          },
                        });
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-sm text-[var(--error)] hover:bg-[var(--surface-low)] flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.6} />
                      <span>刪除豆子</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsActionMenuOpen(false);
                    setSelectedBeanId(null);
                  }}
                  className="w-9 h-9 inline-flex items-center justify-center border border-[var(--outline)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--outline-strong)] transition-colors cursor-pointer"
                  aria-label="關閉詳情"
                >
                  <X className="w-4 h-4" strokeWidth={1.6} />
                </button>
              </div>
            </header>

            <div className="overflow-y-auto px-6 py-6 flex flex-col gap-6">
              {/* 2x2 Metadata Well (Unboxed) */}
              <section className="editorial-well grid grid-cols-2 gap-x-6 gap-y-4 p-4">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-[var(--ink-muted)]">
                    產地 / 莊園
                  </span>
                  <span className="text-[15px] font-medium text-[var(--ink)]">
                    {selectedBean.origin}
                    {selectedBean.region ? ` · ${selectedBean.region}` : ''}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-[var(--ink-muted)]">
                    處理法 / 焙度
                  </span>
                  <span className="text-[15px] font-medium text-[var(--ink)]">
                    {selectedBean.process} · {selectedBean.roastLevel}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-[var(--ink-muted)]">
                    烘豆日 / 養豆天數
                  </span>
                  <span className="font-mono-num text-sm text-[var(--ink)]">
                    {selectedBean.roastDate}（養豆{' '}
                    {formatDaysSinceRoast(selectedBean.roastDate) ?? '-'} 天）
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-[var(--ink-muted)]">
                    剩餘克數
                  </span>
                  <span className="font-mono-num text-sm font-semibold text-[var(--accent-deep)]">
                    {selectedBean.remainingGrams}g / {selectedBean.weightGrams}g
                  </span>
                </div>
              </section>

              {selectedBeanBrews.length === 0 ? (
                <div className="border border-[var(--outline)] p-8 text-center space-y-3 bg-[var(--surface)]">
                  <p className="text-xs text-[var(--ink-muted)]">
                    這支豆子還沒有沖煮紀錄。
                  </p>
                  {!selectedBean.archived && selectedBean.remainingGrams > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const id = selectedBean.id;
                        setSelectedBeanId(null);
                        onBrewBean(id);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--primary)] text-[var(--on-primary)] text-xs font-medium cursor-pointer"
                    >
                      <GooseneckKettleIcon className="w-4 h-4" />
                      沖這支
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Score Trend Line Chart */}
                  <section className="pt-4 border-t border-[var(--outline)] flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-[var(--ink)]">
                        養豆天數評分趨勢
                      </h3>
                      <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                        Score by aging days
                      </span>
                    </div>
                    <ScoreTrendMiniChart
                      bean={selectedBean}
                      brews={selectedBeanBrews}
                      activeBrewId={activeBrew?.id}
                      onSelectBrew={setSelectedBrewId}
                    />
                  </section>

                  {/* Single-Brew Detail Section */}
                  {activeBrew && (
                    <section className="pt-5 border-t-2 border-[var(--ink)] flex flex-col gap-4">
                      <div className="flex flex-col gap-3 pb-3.5 border-b border-[var(--outline)]">
                        {/* Row 1: Score (single-line, never wraps) + 2-Tab Switch */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="inline-flex items-baseline gap-1.5 whitespace-nowrap shrink-0">
                            <Star className="w-4 h-4 fill-[var(--accent)] text-[var(--accent)] self-center shrink-0" />
                            <span className="font-mono-num text-2xl font-extrabold text-[var(--accent-deep)] leading-none">
                              {activeBrew.overallScore.toFixed(1)}
                            </span>
                            <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                              / 5.0
                            </span>
                          </div>

                          {/* 2-Tab Switch */}
                          <div className="inline-flex p-0.5 border border-[var(--outline-strong)] bg-[var(--surface-low)] shrink-0">
                            <button
                              type="button"
                              onClick={() => setDetailSubTab('flavor')}
                              className={`px-3 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                                detailSubTab === 'flavor'
                                  ? 'bg-[var(--surface-pure)] text-[var(--ink)] border-[var(--outline-strong)]'
                                  : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
                              }`}
                            >
                              風味與評價
                            </button>
                            <button
                              type="button"
                              onClick={() => setDetailSubTab('steps')}
                              className={`px-3 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                                detailSubTab === 'steps'
                                  ? 'bg-[var(--surface-pure)] text-[var(--ink)] border-[var(--outline-strong)]'
                                  : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
                              }`}
                            >
                              分段注水 ({activeBrew.steps.length})
                            </button>
                          </div>
                        </div>

                        {/* Row 2: Clean Structured Brew Metadata */}
                        <div className="flex flex-col gap-1 text-xs">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-num text-[var(--ink)]">
                            <span className="font-semibold">
                              養豆 D+
                              {formatDaysSinceRoast(
                                selectedBean.roastDate,
                                activeBrew.brewedAt
                              ) ?? '-'}
                            </span>
                            <span className="text-[var(--outline-strong)]">/</span>
                            <span>
                              {new Date(activeBrew.brewedAt).toLocaleDateString(
                                'zh-TW',
                                { month: 'numeric', day: 'numeric' }
                              )}
                            </span>
                            <span className="text-[var(--outline-strong)]">/</span>
                            <span>{activeBrew.waterTempC}°C</span>
                            <span className="text-[var(--outline-strong)]">/</span>
                            <span>
                              {activeBrew.coffeeGrams}g:{activeBrew.totalWaterGrams}ml
                            </span>
                            <span className="text-[var(--outline-strong)]">/</span>
                            <span>
                              {formatSeconds(activeBrew.totalTimeSeconds)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[var(--ink-muted)]">
                            <span>{activeBrew.dripperName}</span>
                            <span className="text-[var(--outline-strong)]">/</span>
                            <span>
                              {activeBrew.grinderName} ({activeBrew.grindSetting})
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="md:h-[270px] flex flex-col justify-center">
                        {detailSubTab === 'flavor' ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center h-full">
                            <div className="flex items-center justify-center">
                              <RadarChart ratings={activeBrew.ratings} size={250} />
                            </div>
                            <div className="flex flex-col gap-4 md:max-h-[258px] overflow-y-auto pr-1">
                              <div className="flex flex-col gap-1.5">
                                <span className="text-xs font-medium text-[var(--ink-muted)]">
                                  風味標籤
                                </span>
                                {activeBrew.flavors.length > 0 ? (
                                  <div className="flex flex-wrap gap-1.5">
                                    {activeBrew.flavors.map((fl) => {
                                      const cat = findFlavorCategory(fl);
                                      return (
                                        <span
                                          key={fl}
                                          className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--outline-strong)] bg-[var(--surface-pure)] text-[13px] text-[var(--ink)]"
                                        >
                                          <span
                                            className="w-2 h-2 shrink-0"
                                            style={{
                                              backgroundColor:
                                                cat?.color ?? 'var(--stone)',
                                            }}
                                          />
                                          {fl}
                                        </span>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <span className="text-sm text-[var(--ink-muted)]">
                                    未標記風味
                                  </span>
                                )}
                              </div>

                              {activeBrew.notes && (
                                <div className="flex flex-col gap-1">
                                  <span className="text-xs font-medium text-[var(--ink-muted)]">
                                    杯測筆記
                                  </span>
                                  <p className="font-editorial-serif text-[15px] text-[var(--ink)] leading-relaxed">
                                    {activeBrew.notes}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center h-full">
                            <div className="border border-[var(--outline)] p-3 bg-[var(--surface-pure)]">
                              <PourCurveChart
                                key={activeBrew.id}
                                steps={activeBrew.steps}
                                totalTimeSeconds={activeBrew.totalTimeSeconds}
                                totalWaterGrams={activeBrew.totalWaterGrams}
                                height={195}
                                animate
                              />
                            </div>
                            <ol className="flex flex-col gap-1.5 md:max-h-[258px] overflow-y-auto pr-1">
                              {activeBrew.steps.map((st, idx) => (
                                <li
                                  key={st.id}
                                  className="flex items-center justify-between gap-3 px-3.5 py-2 border border-[var(--outline)] bg-[var(--surface-pure)] text-sm shrink-0"
                                >
                                  <div className="flex items-center gap-2.5">
                                    <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                                      0{idx + 1}
                                    </span>
                                    <span className="font-mono-num text-[var(--ink)]">
                                      {formatSeconds(st.timeSeconds)}
                                    </span>
                                    <span className="text-[var(--ink)]">
                                      {st.action}
                                    </span>
                                  </div>
                                  <span className="font-mono-num font-semibold text-[var(--accent-deep)]">
                                    {st.targetWaterGrams}g
                                  </span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </div>

                      <div className="flex justify-end pt-2 border-t border-[var(--outline)]">
                        <button
                          type="button"
                          onClick={() => {
                            const id = activeBrew.id;
                            setConfirmState({
                              title: '刪除沖煮紀錄',
                              message: '確定要刪除這筆沖煮紀錄嗎？此動作無法復原。',
                              confirmLabel: '確定刪除',
                              onConfirm: () => {
                                onDeleteBrew(id);
                                setConfirmState(null);
                              },
                            });
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--error)] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          刪除此筆紀錄
                        </button>
                      </div>
                    </section>
                  )}

                  {/* Clickable Brew History Table */}
                  <section className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-medium text-[var(--ink)]">
                        沖煮紀錄列表（點擊切換檢視）
                      </h3>
                      {!selectedBean.archived && selectedBean.remainingGrams > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const id = selectedBean.id;
                            setSelectedBeanId(null);
                            onBrewBean(id);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-[var(--primary)] text-[var(--on-primary)] text-xs font-medium hover:opacity-90 cursor-pointer"
                        >
                          <GooseneckKettleIcon className="w-3.5 h-3.5" />
                          沖這支
                        </button>
                      )}
                    </div>

                    {/* Mobile Stacked List (no cramped horizontal scrolling) */}
                    <div className="sm:hidden border-t border-b border-[var(--outline)] divide-y divide-[var(--outline)] bg-[var(--surface-pure)]">
                      {selectedBeanBrews.map((br) => {
                        const d = formatDaysSinceRoast(
                          selectedBean.roastDate,
                          br.brewedAt
                        );
                        const isSelected = activeBrew?.id === br.id;
                        return (
                          <button
                            key={br.id}
                            type="button"
                            onClick={() => setSelectedBrewId(br.id)}
                            className={`w-full text-left px-3.5 py-3 flex flex-col gap-1.5 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[var(--surface-low)] border-l-[3px] border-l-[var(--accent)]'
                                : 'hover:bg-[var(--surface-low)]/50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-num text-sm font-semibold text-[var(--ink)]">
                                D+{d ?? '-'} ·{' '}
                                {new Date(br.brewedAt).toLocaleDateString(
                                  'zh-TW',
                                  { month: 'numeric', day: 'numeric' }
                                )}
                              </span>
                              <span className="font-mono-num text-xs font-medium text-[var(--accent-deep)]">
                                {br.waterTempC}°C · {br.coffeeGrams}g:
                                {br.totalWaterGrams}ml ·{' '}
                                {formatSeconds(br.totalTimeSeconds)}
                              </span>
                            </div>
                            <div className="text-xs text-[var(--ink-muted)] truncate">
                              {br.dripperName} / {br.grinderName} (
                              {br.grindSetting})
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden sm:block overflow-x-auto border border-[var(--outline)] bg-[var(--surface-pure)]">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[var(--outline)] bg-[var(--surface-low)]/60">
                            <th className="px-4 py-2.5 text-xs font-semibold text-[var(--ink-muted)]">
                              養豆 / 日期
                            </th>
                            <th className="px-4 py-2.5 text-xs font-semibold text-[var(--ink-muted)]">
                              濾杯與磨豆機
                            </th>
                            <th className="px-4 py-2.5 text-xs font-semibold text-[var(--ink-muted)] text-right">
                              水溫 / 粉水 / 時間
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--outline)]">
                          {selectedBeanBrews.map((br) => {
                            const d = formatDaysSinceRoast(
                              selectedBean.roastDate,
                              br.brewedAt
                            );
                            const isSelected = activeBrew?.id === br.id;
                            return (
                              <tr
                                key={br.id}
                                onClick={() => setSelectedBrewId(br.id)}
                                className={`cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'bg-[var(--surface-low)] font-medium'
                                    : 'hover:bg-[var(--surface-low)]/50'
                                }`}
                              >
                                <td className="px-4 py-3 font-mono-num text-sm text-[var(--ink)] whitespace-nowrap">
                                  <span
                                    className={`inline-block w-2 h-2 mr-2 align-middle ${
                                      isSelected ? 'bg-[var(--accent)]' : 'bg-transparent'
                                    }`}
                                  />
                                  D+{d ?? '-'} ·{' '}
                                  {new Date(br.brewedAt).toLocaleDateString(
                                    'zh-TW',
                                    { month: 'numeric', day: 'numeric' }
                                  )}
                                </td>
                                <td className="px-4 py-3 text-sm text-[var(--ink)]">
                                  {br.dripperName} ·{' '}
                                  <span className="text-[var(--ink-muted)]">
                                    {br.grinderName} ({br.grindSetting})
                                  </span>
                                </td>
                                <td className="px-4 py-3 font-mono-num text-sm text-[var(--ink-muted)] text-right whitespace-nowrap">
                                  {br.waterTempC}°C / {br.coffeeGrams}g:
                                  {br.totalWaterGrams}ml /{' '}
                                  {formatSeconds(br.totalTimeSeconds)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <EditorialConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
};

const ScoreTrendMiniChart: React.FC<{
  bean: CoffeeBean;
  brews: BrewLog[];
  activeBrewId?: string;
  onSelectBrew?: (id: string) => void;
}> = ({ bean, brews, activeBrewId, onSelectBrew }) => {
  const width = 460;
  const height = 156;
  const padX = 48;
  const padTop = 30;
  const padBottom = 28;

  const points = brews.map((br, idx) => {
    const x =
      brews.length === 1
        ? width / 2
        : padX + (idx * (width - padX * 2)) / (brews.length - 1);
    const y =
      padTop + ((5.0 - br.overallScore) / 4.0) * (height - padTop - padBottom);
    const days = formatDaysSinceRoast(bean.roastDate, br.brewedAt);
    return { x, y, score: br.overallScore, days, id: br.id };
  });

  const lineD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto"
      role="img"
      aria-label="養豆天數評分趨勢折線圖"
    >
      {[1, 3, 5].map((s) => {
        const y =
          padTop + ((5.0 - s) / 4.0) * (height - padTop - padBottom);
        return (
          <g key={s}>
            <line
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="var(--chart-grid)"
              strokeDasharray={s === 1 ? undefined : '3 3'}
            />
            <text
              x={padX - 10}
              y={y + 4}
              textAnchor="end"
              fill="var(--chart-muted)"
              className="text-[12px] font-mono-num"
            >
              {s}.0
            </text>
          </g>
        );
      })}

      {points.length > 1 && (
        <path
          d={lineD}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {points.map((p) => {
        const isActive = p.id === activeBrewId;
        return (
          <g
            key={p.id}
            onClick={() => onSelectBrew?.(p.id)}
            className="cursor-pointer"
          >
            {isActive && (
              <circle
                cx={p.x}
                cy={p.y}
                r={11}
                fill="var(--chart-accent-fill)"
              />
            )}
            <circle
              cx={p.x}
              cy={p.y}
              r={5.5}
              fill="var(--chart-paper)"
              stroke="var(--accent)"
              strokeWidth={2.5}
            />
            <text
              x={p.x}
              y={p.y - 12}
              textAnchor="middle"
              fill="var(--chart-accent-text)"
              className="text-[13px] font-mono-num font-bold"
            >
              {p.score.toFixed(1)}
            </text>
            <text
              x={p.x}
              y={height - 6}
              textAnchor="middle"
              fill="var(--chart-muted)"
              className="text-[12px] font-mono-num font-medium"
            >
              {p.days !== null ? `D+${p.days}` : '-'}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
