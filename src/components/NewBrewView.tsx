import React, { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  FileText,
  Info,
  Minus,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  BrewLog,
  CoffeeBean,
  EquipmentItem,
  GrinderScaleType,
  PourAction,
  PourStep,
  RecipeTemplate,
  TastingRatings,
} from '../types/coffee';
import {
  formatDaysSinceRoast,
  formatSeconds,
} from '../services/aiBeanRecognition';
import { PourCurveChart } from './PourCurveChart';
import { FlavorWheelPicker } from './FlavorWheelPicker';
import { RadarChart } from './RadarChart';
import {
  BeanWeightIllustration,
  DripperIllustration,
  WaterTempIllustration,
} from './BrewVisuals';
import { GrinderDialControl } from './GrinderDialControl';
import { TemplateFormModal } from './TemplateFormModal';
import {
  EditorialNumberStepper,
  EditorialSelect,
  SelectOption,
} from './EditorialControls';

interface NewBrewViewProps {
  beans: CoffeeBean[];
  brews: BrewLog[];
  templates: RecipeTemplate[];
  equipment: EquipmentItem[];
  preselectedBeanId?: string;
  onSaveBrew: (brew: Omit<BrewLog, 'id'>, deductBeanWeight: boolean) => void;
  onSaveTemplate: (tpl: Omit<RecipeTemplate, 'id'>) => void;
  onOpenAddBean: () => void;
}

const POUR_ACTIONS: PourAction[] = [
  '悶蒸',
  '繞圈注水',
  '中心注水',
  '大水攪拌',
  '收尾注水',
];

const RATING_FIELDS: {
  key: keyof TastingRatings;
  label: string;
  low: string;
  high: string;
}[] = [
  { key: 'acidity', label: '酸度', low: '柔和', high: '明亮' },
  { key: 'sweetness', label: '甜度', low: '清爽', high: '飽滿' },
  { key: 'body', label: '口感 / 醇厚', low: '輕盈茶感', high: '厚實滑順' },
  { key: 'bitterness', label: '苦度', low: '極低', high: '濃郁' },
  { key: 'aftertaste', label: '尾韻', low: '短促', high: '綿長回甘' },
  { key: 'balance', label: '整體平衡', low: '待調整', high: '極佳' },
];

const WIZARD_STEPS = [
  { step: 1, code: '01', title: '選豆與手法' },
  { step: 2, code: '02', title: '器具與參數' },
  { step: 3, code: '03', title: '分段注水' },
  { step: 4, code: '04', title: '風味與評分' },
] as const;

export const NewBrewView: React.FC<NewBrewViewProps> = ({
  beans,
  templates,
  equipment,
  preselectedBeanId,
  onSaveBrew,
  onSaveTemplate,
  onOpenAddBean,
}) => {
  const availableBeans = useMemo(
    () => beans.filter((b) => !b.archived && b.remainingGrams > 0),
    [beans]
  );
  const beanSelectOptions = useMemo<SelectOption[]>(
    () => availableBeans.map((b) => ({ value: b.id, label: b.name })),
    [availableBeans]
  );
  const pourActionOptions = useMemo<SelectOption[]>(
    () => POUR_ACTIONS.map((a) => ({ value: a, label: a })),
    []
  );
  const grinders = useMemo(
    () => equipment.filter((e) => e.type === 'grinder'),
    [equipment]
  );
  const drippers = useMemo(
    () => equipment.filter((e) => e.type === 'dripper'),
    [equipment]
  );

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [maxReachedStep, setMaxReachedStep] = useState<number>(1);
  const [stepDirection, setStepDirection] = useState<'forward' | 'backward'>(
    'forward'
  );
  const [isSpecOpen, setIsSpecOpen] = useState(false);

  const [beanId, setBeanId] = useState<string>(
    preselectedBeanId || availableBeans[0]?.id || ''
  );
  const [grinderName, setGrinderName] = useState(
    grinders[0]?.name ?? 'Comandante C40 MK4'
  );
  const [grindSetting, setGrindSetting] = useState('24 格');
  const [dripperName, setDripperName] = useState(
    drippers[0]?.name ?? 'Hario V60 01 樹脂'
  );

  const [coffeeGrams, setCoffeeGrams] = useState(15);
  const [waterTempC, setWaterTempC] = useState(92);
  const [totalTimeSeconds, setTotalTimeSeconds] = useState(135);
  const [templateUsed, setTemplateUsed] = useState<string | undefined>(
    undefined
  );

  const [steps, setSteps] = useState<PourStep[]>(
    templates[0]?.steps.map((s) => ({
      ...s,
      id: `st-${Math.random().toString(36).slice(2, 7)}`,
    })) ?? [
      { id: 'st-1', timeSeconds: 0, targetWaterGrams: 40, action: '悶蒸' },
      { id: 'st-2', timeSeconds: 35, targetWaterGrams: 140, action: '繞圈注水' },
      { id: 'st-3', timeSeconds: 80, targetWaterGrams: 240, action: '中心注水' },
    ]
  );

  const [flavors, setFlavors] = useState<string[]>([]);
  const [ratings, setRatings] = useState<TastingRatings>({
    acidity: 4,
    sweetness: 4,
    body: 3,
    bitterness: 2,
    aftertaste: 4,
    balance: 4,
  });
  const [overallScore, setOverallScore] = useState(4.2);
  const [notes, setNotes] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [isSaveTemplateOpen, setIsSaveTemplateOpen] = useState(false);

  useEffect(() => {
    if (preselectedBeanId) setBeanId(preselectedBeanId);
  }, [preselectedBeanId]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const selectedBean = beans.find((b) => b.id === beanId);

  const activeGrinderScale = useMemo<GrinderScaleType | undefined>(() => {
    const match = grinders.find((g) => g.name === grinderName);
    if (!match) return undefined;
    if (match.scaleType) return match.scaleType;
    return /zp6|k-ultra|k-max|k-pro|ode/i.test(match.name)
      ? 'decimal'
      : 'clicks';
  }, [grinders, grinderName]);

  const handleSelectGrinder = (grinder: EquipmentItem) => {
    setGrinderName(grinder.name);
    const scale: GrinderScaleType =
      grinder.scaleType ??
      (/zp6|k-ultra|k-max|k-pro|ode/i.test(grinder.name)
        ? 'decimal'
        : 'clicks');
    if (scale === 'clicks' && !grindSetting.includes('格')) {
      setGrindSetting('24 格');
    } else if (scale === 'decimal' && grindSetting.includes('格')) {
      setGrindSetting('5.0');
    } else if (scale === 'half' && grindSetting.includes('格')) {
      setGrindSetting('4.5');
    }
  };

  const sortedSteps = useMemo(
    () => [...steps].sort((a, b) => a.timeSeconds - b.timeSeconds),
    [steps]
  );

  const totalWaterGrams = useMemo(() => {
    if (sortedSteps.length === 0) return 0;
    return Math.max(...sortedSteps.map((s) => s.targetWaterGrams));
  }, [sortedSteps]);

  const ratio =
    coffeeGrams > 0 ? (totalWaterGrams / coffeeGrams).toFixed(1) : '0.0';

  const handleApplyTemplate = (tpl: RecipeTemplate) => {
    if (templateUsed === tpl.name) {
      setTemplateUsed(undefined);
      return;
    }
    setCoffeeGrams(tpl.coffeeGrams);
    setWaterTempC(tpl.waterTempC);
    setTotalTimeSeconds(tpl.totalTimeSeconds);
    if (tpl.dripperName) setDripperName(tpl.dripperName);
    setSteps(
      tpl.steps.map((s) => ({
        ...s,
        id: `st-${Math.random().toString(36).slice(2, 7)}`,
      }))
    );
    setTemplateUsed(tpl.name);
  };

  const handleAddManualStep = () => {
    const last = sortedSteps[sortedSteps.length - 1];
    const nextTime = last ? last.timeSeconds + 40 : 0;
    const nextWater = last
      ? last.targetWaterGrams + 60
      : Math.round(coffeeGrams * 2.5);
    setSteps((prev) => [
      ...prev,
      {
        id: `st-${Date.now()}`,
        timeSeconds: nextTime,
        targetWaterGrams: nextWater,
        action: prev.length === 0 ? '悶蒸' : '繞圈注水',
      },
    ]);
  };

  const updateStep = (id: string, patch: Partial<PourStep>) => {
    setSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const removeStep = (id: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const goStep = (next: number) => {
    const clamped = Math.max(1, Math.min(4, next));
    setStepDirection(clamped >= currentStep ? 'forward' : 'backward');
    setCurrentStep(clamped);
    setMaxReachedStep((prev) => Math.max(prev, clamped));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!beanId) {
      showToast('請先選擇或新增一支咖啡豆');
      setCurrentStep(1);
      return;
    }

    onSaveBrew(
      {
        beanId,
        brewedAt: new Date().toISOString(),
        grinderName,
        grindSetting,
        dripperName,
        coffeeGrams: Number(coffeeGrams) || 15,
        totalWaterGrams: Number(totalWaterGrams) || 240,
        waterTempC: Number(waterTempC) || 92,
        totalTimeSeconds: Number(totalTimeSeconds) || 135,
        steps: sortedSteps,
        flavors,
        ratings,
        overallScore: Number(overallScore.toFixed(1)),
        notes: notes.trim(),
        templateUsed,
      },
      true
    );
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-[920px] mx-auto flex flex-col gap-6 pb-10">
      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 bg-[var(--primary)] text-[var(--on-primary)] border border-[var(--ink)] text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4" />
          {toast}
        </div>
      )}

      {/* Editorial Header & Linear 4-Step Progress Bar */}
      <header className="editorial-rule-heavy pt-5 flex flex-col gap-5 pb-6 border-b border-[var(--outline)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-4xl font-extrabold text-[var(--ink)]">
            開始沖煮
          </h1>
          <button
            type="button"
            onClick={() => setIsSpecOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 border border-[var(--ink)] bg-[var(--surface-pure)] text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-low)] active:scale-[0.98] transition-colors transition-transform cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[var(--accent)]" strokeWidth={1.75} />
            <span>沖煮規格表</span>
            <span className="font-mono-num text-xs text-[var(--accent-deep)]">
              0{currentStep}/04
            </span>
          </button>
        </div>

        <nav aria-label="沖煮步驟進度" className="grid grid-cols-4 gap-2 sm:gap-3">
          {WIZARD_STEPS.map((item) => {
            const isActive = currentStep === item.step;
            const isReached = item.step <= currentStep;
            const isLocked = item.step > maxReachedStep;
            return (
              <button
                key={item.step}
                type="button"
                disabled={isLocked}
                onClick={() => {
                  if (!isLocked) goStep(item.step);
                }}
                className={`text-left flex flex-col gap-1 pt-2.5 border-t-[3px] transition-colors ${
                  isReached
                    ? 'border-[var(--accent)]'
                    : 'border-[var(--outline)]'
                } ${
                  isActive
                    ? 'text-[var(--ink)] cursor-pointer'
                    : isLocked
                    ? 'text-[var(--ink-muted)] opacity-45 cursor-not-allowed'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer'
                }`}
              >
                <span className="font-mono-num text-xs font-semibold text-[var(--accent-deep)]">
                  {item.code}
                </span>
                <span className="text-sm font-semibold truncate">{item.title}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Animated Step Transition Stage */}
      <div className="overflow-x-clip">
        <div
          key={currentStep}
          className={`flex flex-col gap-6 ${
            stepDirection === 'forward'
              ? 'step-enter-forward'
              : 'step-enter-backward'
          }`}
        >
      {/* STEP 1: 選豆與手法 */}
      {currentStep === 1 && (
        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between max-w-md">
              <label className="text-sm font-semibold text-[var(--ink)]">
                選擇咖啡豆
              </label>
              <button
                type="button"
                onClick={onOpenAddBean}
                className="text-sm font-semibold text-[var(--accent-deep)] hover:underline cursor-pointer"
              >
                + 新增豆子
              </button>
            </div>

            <EditorialSelect
              value={beanId}
              onChange={setBeanId}
              options={beanSelectOptions}
              placeholder="尚無咖啡豆，請先新增"
              ariaLabel="選擇咖啡豆"
              className="max-w-md w-full"
            />

            {selectedBean && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 px-4 py-3 border border-[var(--outline)] bg-[var(--surface-pure)] font-mono-num text-sm text-[var(--ink-muted)]">
                <span className="text-[var(--ink)] font-medium">{selectedBean.roaster}</span>
                <span>
                  {selectedBean.process} · {selectedBean.roastLevel}
                </span>
                <span>
                  養豆 D+{formatDaysSinceRoast(selectedBean.roastDate) ?? '-'}
                </span>
                <span className="text-[var(--accent-deep)] font-semibold">
                  剩餘 {selectedBean.remainingGrams}g
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-bold text-[var(--ink)]">
              選擇沖煮手法模板（選填）
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {templates.map((tpl) => {
                const isSelected = templateUsed === tpl.name;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl)}
                    className={`p-4 border text-left flex flex-col gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--surface-low)] border-[var(--accent)] border-t-[3px]'
                        : 'bg-[var(--surface-pure)]/70 border-[var(--outline)] hover:border-[var(--outline-strong)] hover:bg-[var(--surface-low)]/50'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[15px] font-bold text-[var(--ink)]">
                        {tpl.name}
                      </span>
                      <span className="font-mono-num text-xs font-medium text-[var(--accent-deep)] shrink-0">
                        {tpl.coffeeGrams}g:{tpl.totalWaterGrams}ml
                      </span>
                    </div>
                    <p className="font-editorial-serif text-[13px] text-[var(--ink-muted)] leading-relaxed line-clamp-2">
                      {tpl.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-[var(--outline)]">
            <button
              type="button"
              onClick={() => goStep(2)}
              className="px-6 py-2.5 bg-[var(--primary)] text-[var(--on-primary)] text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-opacity transition-transform cursor-pointer"
            >
              下一步：器具與參數
            </button>
          </div>
        </section>
      )}

      {/* STEP 2: 器具與參數 */}
      {currentStep === 2 && (
        <section className="flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 border-t-2 border-[var(--ink)]">
            {/* Grinder Section with Rotatable Mechanical Dial */}
            <article className="border-b md:border-r border-[var(--outline)] py-5 md:pr-6 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                      GRINDER SETTING
                    </span>
                    <h2 className="text-base font-bold text-[var(--ink)]">
                      磨豆機與刻度
                    </h2>
                  </div>
                  <input
                    type="text"
                    value={grinderName}
                    onChange={(e) => setGrinderName(e.target.value)}
                    aria-label="磨豆機型號"
                    className="w-44 px-3 py-1.5 bg-[var(--surface)] border border-[var(--outline-strong)] font-mono-num text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                {grinders.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {grinders.map((g) => {
                      const active = grinderName === g.name;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => handleSelectGrinder(g)}
                          className={`px-2.5 py-1 border text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                              : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--outline)] hover:border-[var(--outline-strong)]'
                          }`}
                        >
                          {g.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <GrinderDialControl
                value={grindSetting}
                scaleType={activeGrinderScale}
                onChange={setGrindSetting}
              />
            </article>

            {/* Dripper Section */}
            <article className="border-b border-[var(--outline)] py-5 md:pl-6 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                    DRIPPER
                  </span>
                  <h2 className="text-base font-bold text-[var(--ink)]">
                    濾杯選擇
                  </h2>
                </div>
                <DripperIllustration className="w-10 h-10 text-[var(--ink)]" />
              </div>

              <div className="space-y-3">
                <input
                  type="text"
                  value={dripperName}
                  onChange={(e) => setDripperName(e.target.value)}
                  placeholder="輸入或選擇濾杯"
                  className="w-full px-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                />

                {drippers.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {drippers.map((d) => {
                      const active = dripperName === d.name;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setDripperName(d.name)}
                          className={`px-3 py-1.5 border text-sm font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                              : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--outline)] hover:border-[var(--outline-strong)]'
                          }`}
                        >
                          {d.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <p className="text-sm text-[var(--ink-muted)]">
                總注水量與粉水比將由下一步驟的分段注水自動計算。
              </p>
            </article>

            {/* Bean Weight Section */}
            <article className="border-b md:border-r border-[var(--outline)] py-5 md:pr-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <BeanWeightIllustration className="w-10 h-10 text-[var(--ink)] shrink-0" />
                <div>
                  <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                    DOSE
                  </span>
                  <h2 className="text-base font-bold text-[var(--ink)]">
                    咖啡豆粉重
                  </h2>
                </div>
              </div>
              <EditorialNumberStepper
                value={coffeeGrams}
                onChange={setCoffeeGrams}
                min={5}
                max={60}
                step={0.5}
                unit="g"
                ariaLabel="咖啡豆粉重"
                widthClass="w-14"
              />
            </article>

            {/* Water Temperature Section */}
            <article className="border-b border-[var(--outline)] py-5 md:pl-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <WaterTempIllustration
                  tempC={waterTempC}
                  className="w-10 h-10 text-[var(--ink)] shrink-0"
                />
                <div>
                  <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                    WATER TEMP
                  </span>
                  <h2 className="text-base font-bold text-[var(--ink)]">
                    沖煮水溫
                  </h2>
                </div>
              </div>
              <EditorialNumberStepper
                value={waterTempC}
                onChange={setWaterTempC}
                min={70}
                max={100}
                step={1}
                unit="°C"
                ariaLabel="沖煮水溫"
                widthClass="w-12"
              />
            </article>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[var(--outline)]">
            <button
              type="button"
              onClick={() => goStep(1)}
              className="px-5 py-2.5 border border-[var(--outline-strong)] text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-low)] transition-colors cursor-pointer"
            >
              上一步
            </button>
            <button
              type="button"
              onClick={() => goStep(3)}
              className="px-6 py-2.5 bg-[var(--primary)] text-[var(--on-primary)] text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-opacity transition-transform cursor-pointer"
            >
              下一步：分段注水
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: 分段注水 */}
      {currentStep === 3 && (
        <section className="flex flex-col gap-6">
          {/* Telemetry Summary Strip (Unboxed Hairline Row) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 border-t-2 border-[var(--ink)] border-b border-[var(--outline)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--outline)]">
            <div className="py-4 sm:pr-4 flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--ink-muted)]">
                總萃取時間
              </span>
              <div className="inline-flex items-stretch border border-[var(--outline-strong)] bg-[var(--surface)]">
                <button
                  type="button"
                  onClick={() =>
                    setTotalTimeSeconds((prev) => Math.max(30, prev - 5))
                  }
                  aria-label="減少總萃取時間 5 秒"
                  className="w-9 h-9 flex items-center justify-center border-r border-[var(--outline)] text-[var(--ink)] hover:bg-[var(--surface-low)] active:bg-[var(--surface-high)] transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
                <span className="px-3 flex items-center justify-center bg-[var(--surface-pure)] font-mono-num text-base font-bold text-[var(--ink)] min-w-[64px]">
                  {formatSeconds(totalTimeSeconds)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setTotalTimeSeconds((prev) => Math.min(900, prev + 5))
                  }
                  aria-label="增加總萃取時間 5 秒"
                  className="w-9 h-9 flex items-center justify-center border-l border-[var(--outline)] text-[var(--ink)] hover:bg-[var(--surface-low)] active:bg-[var(--surface-high)] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            <div className="py-4 sm:px-4 flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--ink-muted)]">
                總注水量
              </span>
              <span className="font-mono-num text-2xl font-extrabold text-[var(--ink)]">
                {totalWaterGrams}g
              </span>
            </div>

            <div className="py-4 sm:pl-4 flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--ink-muted)]">
                粉水比
              </span>
              <span className="font-mono-num text-2xl font-extrabold text-[var(--accent-deep)]">
                1:{ratio}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-6">
            {/* Live Pour Curve */}
            <div className="pb-5 border-b border-[var(--outline)] flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[var(--ink)]">
                  即時注水曲線
                </h2>
                <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                  Time vs Water (g)
                </span>
              </div>
              <PourCurveChart
                steps={sortedSteps}
                totalTimeSeconds={totalTimeSeconds}
                totalWaterGrams={totalWaterGrams}
              />
            </div>

            {/* Editable Steps List */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-medium text-[var(--ink)]">
                  分段注水明細
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddManualStep}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--outline)] text-[11px] font-medium text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    新增分段
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSaveTemplateOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--outline-strong)] text-[11px] font-medium text-[var(--ink)] hover:bg-[var(--surface-low)] transition-colors cursor-pointer"
                  >
                    <BookmarkPlus className="w-3 h-3 text-[var(--accent)]" />
                    存為手法模板
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                {sortedSteps.map((step, idx) => (
                  <div
                    key={step.id}
                    className="p-3.5 border border-[var(--outline)] bg-[var(--surface-pure)] flex flex-col gap-3"
                  >
                    {/* Top Row: Index + Action + Delete */}
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-num text-xs font-bold text-[var(--accent-deep)] w-6 shrink-0">
                        0{idx + 1}
                      </span>
                      <EditorialSelect
                        value={step.action}
                        onChange={(val) =>
                          updateStep(step.id, {
                            action: val as PourAction,
                          })
                        }
                        options={pourActionOptions}
                        ariaLabel="注水動作"
                        size="sm"
                        className="flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => removeStep(step.id)}
                        className="w-8 h-8 inline-flex items-center justify-center border border-[var(--outline)] text-[var(--ink-muted)] hover:text-[var(--error)] hover:border-[var(--error)] transition-colors cursor-pointer shrink-0"
                        aria-label="刪除分段"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Bottom Row: Tactile Time (±5s) & Cumulative Water (±5g) Steppers */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-[var(--ink-muted)]">
                          開始時間（±5秒）
                        </span>
                        <div className="flex items-stretch border border-[var(--outline-strong)] bg-[var(--surface)]">
                          <button
                            type="button"
                            onClick={() =>
                              updateStep(step.id, {
                                timeSeconds: Math.max(0, step.timeSeconds - 5),
                              })
                            }
                            aria-label="減少時間 5 秒"
                            className="w-10 h-10 flex items-center justify-center border-r border-[var(--outline)] text-[var(--ink)] hover:bg-[var(--surface-low)] active:bg-[var(--surface-high)] transition-colors cursor-pointer"
                          >
                            <Minus className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                          <span className="flex-1 flex items-center justify-center bg-[var(--surface-pure)] font-mono-num text-base font-bold text-[var(--ink)]">
                            {formatSeconds(step.timeSeconds)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateStep(step.id, {
                                timeSeconds: Math.min(900, step.timeSeconds + 5),
                              })
                            }
                            aria-label="增加時間 5 秒"
                            className="w-10 h-10 flex items-center justify-center border-l border-[var(--outline)] text-[var(--ink)] hover:bg-[var(--surface-low)] active:bg-[var(--surface-high)] transition-colors cursor-pointer"
                          >
                            <Plus className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-[var(--ink-muted)]">
                          累積水量（±5g）
                        </span>
                        <div className="flex items-stretch border border-[var(--outline-strong)] bg-[var(--surface)]">
                          <button
                            type="button"
                            onClick={() =>
                              updateStep(step.id, {
                                targetWaterGrams: Math.max(
                                  0,
                                  step.targetWaterGrams - 5
                                ),
                              })
                            }
                            aria-label="減少水量 5 克"
                            className="w-10 h-10 flex items-center justify-center border-r border-[var(--outline)] text-[var(--ink)] hover:bg-[var(--surface-low)] active:bg-[var(--surface-high)] transition-colors cursor-pointer"
                          >
                            <Minus className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                          <span className="flex-1 flex items-center justify-center bg-[var(--surface-pure)] font-mono-num text-base font-bold text-[var(--accent-deep)]">
                            {step.targetWaterGrams}g
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateStep(step.id, {
                                targetWaterGrams: Math.min(
                                  1000,
                                  step.targetWaterGrams + 5
                                ),
                              })
                            }
                            aria-label="增加水量 5 克"
                            className="w-10 h-10 flex items-center justify-center border-l border-[var(--outline)] text-[var(--ink)] hover:bg-[var(--surface-low)] active:bg-[var(--surface-high)] transition-colors cursor-pointer"
                          >
                            <Plus className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[var(--outline)]">
            <button
              type="button"
              onClick={() => goStep(2)}
              className="px-5 py-2.5 border border-[var(--outline-strong)] text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-low)] transition-colors cursor-pointer"
            >
              上一步
            </button>
            <button
              type="button"
              onClick={() => goStep(4)}
              className="px-6 py-2.5 bg-[var(--primary)] text-[var(--on-primary)] text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-opacity transition-transform cursor-pointer"
            >
              下一步：風味與評分
            </button>
          </div>
        </section>
      )}

      {/* STEP 4: 風味與評分 */}
      {currentStep === 4 && (
        <section className="flex flex-col gap-8">
          {/* Circular Flavor Wheel */}
          <article className="pt-4 border-t-2 border-[var(--ink)] flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--ink)]">
                風味輪選取
              </h2>
              <span className="font-mono-num text-sm font-semibold text-[var(--accent-deep)]">
                已選 {flavors.length} 項
              </span>
            </div>
            <FlavorWheelPicker selected={flavors} onChange={setFlavors} />
          </article>

          {/* Radar Chart + 6 Sensory Sliders */}
          <article className="pt-6 border-t border-[var(--outline)] flex flex-col gap-4">
            <h2 className="text-base font-bold text-[var(--ink)]">
              六維感官雷達
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-6 flex items-center justify-center">
                <RadarChart ratings={ratings} size={265} />
              </div>

              <div className="md:col-span-6 space-y-4">
                {RATING_FIELDS.map((field) => (
                  <div key={field.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-[var(--ink)]">
                        {field.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[var(--ink-muted)]">
                          {field.low}至{field.high}
                        </span>
                        <span className="w-6 text-right font-mono-num text-base font-bold text-[var(--accent-deep)]">
                          {ratings[field.key]}
                        </span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={ratings[field.key]}
                      onChange={(e) =>
                        setRatings((prev) => ({
                          ...prev,
                          [field.key]: Number(e.target.value),
                        }))
                      }
                      className="w-full coffee-slider"
                    />
                  </div>
                ))}
              </div>
            </div>
          </article>

          {/* Overall Score (0.1 step) + Cupping Notes + Deduction Notice */}
          <article className="pt-6 border-t border-[var(--outline)] flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 fill-[var(--accent)] text-[var(--accent)]" />
                <h2 className="text-base font-bold text-[var(--ink)]">
                  最終評分
                </h2>
              </div>
              <span className="font-mono-num text-3xl font-extrabold text-[var(--accent-deep)]">
                {overallScore.toFixed(1)}{' '}
                <span className="text-sm font-medium text-[var(--ink-muted)]">/ 5.0</span>
              </span>
            </div>

            <div className="space-y-1.5">
              <input
                type="range"
                min={1}
                max={5}
                step={0.1}
                value={overallScore}
                onChange={(e) => setOverallScore(Number(e.target.value))}
                className="w-full coffee-slider"
              />
              <div className="flex justify-between font-mono-num text-[10px] text-[var(--ink-muted)]">
                <span>1.0</span>
                <span>2.0</span>
                <span>3.0</span>
                <span>4.0</span>
                <span>5.0</span>
              </div>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[var(--ink)]">
                杯測筆記
              </span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="記錄乾香、酸甜變化、降溫後的尾韻表現..."
                className="w-full px-3.5 py-2.5 bg-[var(--surface)] border border-[var(--outline-strong)] font-editorial-serif text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--ink)]"
              />
            </label>

            {selectedBean && (
              <p className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                <Info className="w-4 h-4 text-[var(--accent)] shrink-0" strokeWidth={1.5} />
                <span>
                  儲存此筆紀錄後，將自動從「
                  <strong className="text-[var(--ink)]">{selectedBean.name}</strong>
                  」扣除{' '}
                  <strong className="font-mono-num text-[var(--accent-deep)]">
                    {coffeeGrams}g
                  </strong>{' '}
                  剩餘豆重（剩餘約{' '}
                  <strong className="font-mono-num text-[var(--ink)]">
                    {Math.max(
                      0,
                      Number((selectedBean.remainingGrams - coffeeGrams).toFixed(1))
                    )}
                    g
                  </strong>
                  ）。
                </span>
              </p>
            )}
          </article>

          <div className="flex items-center justify-between pt-4 border-t border-[var(--outline)]">
            <button
              type="button"
              onClick={() => goStep(3)}
              className="px-5 py-2.5 border border-[var(--outline-strong)] text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-low)] transition-colors cursor-pointer"
            >
              上一步
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-[var(--primary)] text-[var(--on-primary)] text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-opacity transition-transform cursor-pointer"
            >
              儲存沖煮紀錄
            </button>
          </div>
        </section>
      )}
        </div>
      </div>

      {/* Unfolding Crumpled Paper Ball -> Spec Sheet Modal */}
      {isSpecOpen && (
        <div
          onClick={() => setIsSpecOpen(false)}
          className="modal-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop)] backdrop-blur-[1px] p-4"
        >
          {/* Stage 1: Real 3D crumpled paper ball in center that twists & opens into the sheet */}
          <img
            src="/paper-ball.png"
            alt=""
            aria-hidden="true"
            className="paper-ball-burst w-44 h-44 object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.28)]"
          />

          {/* Stage 2: Irregular crumpled polygon clip-path unfolding into flat spec sheet */}
          <aside
            onClick={(e) => e.stopPropagation()}
            aria-label="即時沖煮規格表"
            className="paper-unfold-in paper-sheet-surface w-full max-w-md bg-[var(--surface-pure)] border-t-4 border-t-[var(--ink)] border-x border-b border-[var(--outline-strong)] p-6 flex flex-col gap-4"
          >
            <div className="relative z-10 flex items-center justify-between pb-3 border-b-2 border-[var(--ink)]">
              <div className="flex items-baseline gap-2.5">
                <h2 className="text-xl font-extrabold text-[var(--ink)]">
                  沖煮規格表
                </h2>
                <span className="font-mono-num text-xs font-semibold text-[var(--accent-deep)]">
                  Step 0{currentStep} / 04
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsSpecOpen(false)}
                aria-label="關閉規格表"
                className="w-8 h-8 inline-flex items-center justify-center border border-[var(--outline)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--outline-strong)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.6} />
              </button>
            </div>

            <dl className="relative z-10 divide-y divide-[var(--outline)] text-sm">
              <div className="py-2.5 flex items-baseline justify-between gap-3">
                <dt className="text-xs text-[var(--ink-muted)] shrink-0">咖啡豆</dt>
                <dd className="font-medium text-[var(--ink)] text-right truncate">
                  {selectedBean ? selectedBean.name : '-'}
                </dd>
              </div>
              <div className="py-2.5 flex items-baseline justify-between gap-3">
                <dt className="text-xs text-[var(--ink-muted)] shrink-0">手法模板</dt>
                <dd className="text-[var(--ink)] text-right truncate">
                  {templateUsed ?? '-'}
                </dd>
              </div>
              <div className="py-2.5 flex items-baseline justify-between gap-3">
                <dt className="text-xs text-[var(--ink-muted)] shrink-0">磨豆機</dt>
                <dd className="text-[var(--ink)] text-right truncate">
                  {maxReachedStep >= 2 ? `${grinderName} (${grindSetting})` : '-'}
                </dd>
              </div>
              <div className="py-2.5 flex items-baseline justify-between gap-3">
                <dt className="text-xs text-[var(--ink-muted)] shrink-0">濾杯</dt>
                <dd className="text-[var(--ink)] text-right truncate">
                  {maxReachedStep >= 2 ? dripperName : '-'}
                </dd>
              </div>
              <div className="py-2.5 flex items-baseline justify-between gap-3">
                <dt className="text-xs text-[var(--ink-muted)] shrink-0">粉重 / 水溫</dt>
                <dd className="font-mono-num font-semibold text-[var(--ink)] text-right">
                  {maxReachedStep >= 2 ? `${coffeeGrams}g / ${waterTempC}°C` : '-'}
                </dd>
              </div>
              <div className="py-2.5 flex items-baseline justify-between gap-3">
                <dt className="text-xs text-[var(--ink-muted)] shrink-0">總水量 / 粉水比</dt>
                <dd className="font-mono-num font-semibold text-[var(--accent-deep)] text-right">
                  {maxReachedStep >= 3 ? `${totalWaterGrams}g (1:${ratio})` : '-'}
                </dd>
              </div>
              <div className="py-2.5 flex items-baseline justify-between gap-3">
                <dt className="text-xs text-[var(--ink-muted)] shrink-0">萃取時間 / 分段</dt>
                <dd className="font-mono-num font-medium text-[var(--ink)] text-right">
                  {maxReachedStep >= 3
                    ? `${formatSeconds(totalTimeSeconds)} (${sortedSteps.length} 段)`
                    : '-'}
                </dd>
              </div>
            </dl>

            <div className="relative z-10 pt-3 border-t-2 border-[var(--ink)] flex items-baseline justify-between">
              <span className="text-xs font-medium text-[var(--ink-muted)]">
                杯測評分
              </span>
              <span className="font-mono-num text-3xl font-extrabold text-[var(--accent-deep)] leading-none">
                {maxReachedStep >= 4 ? (
                  <>
                    {overallScore.toFixed(1)}
                    <span className="text-xs font-medium text-[var(--ink-muted)] ml-1">
                      / 5.0
                    </span>
                  </>
                ) : (
                  '-'
                )}
              </span>
            </div>
          </aside>
        </div>
      )}

      {/* In-app Save as Template Modal */}
      {isSaveTemplateOpen && (
        <TemplateFormModal
          title="存為常用手法模板"
          submitLabel="收藏此手法"
          drippers={drippers}
          initialValues={{
            name: `${dripperName.split(' ')[0]} ${coffeeGrams}g / ${totalWaterGrams}ml`,
            description: `粉水比 1:${ratio} · ${waterTempC}°C · ${sortedSteps.length} 段注水`,
            dripperName,
            coffeeGrams,
            totalWaterGrams,
            waterTempC,
            totalTimeSeconds,
            steps: sortedSteps,
          }}
          onClose={() => setIsSaveTemplateOpen(false)}
          onSave={(tpl) => {
            onSaveTemplate(tpl);
            setTemplateUsed(tpl.name);
            setIsSaveTemplateOpen(false);
            showToast(`已收藏至常用手法：${tpl.name}`);
          }}
        />
      )}
    </form>
  );
};
