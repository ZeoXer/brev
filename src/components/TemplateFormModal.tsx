import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  EquipmentItem,
  PourAction,
  PourStep,
  RecipeTemplate,
} from '../types/coffee';
import { formatSeconds } from '../services/aiBeanRecognition';
import { EditorialSelect } from './EditorialControls';

interface TemplateFormModalProps {
  title: string;
  initialValues: Omit<RecipeTemplate, 'id'>;
  drippers?: EquipmentItem[];
  submitLabel?: string;
  onSave: (tpl: Omit<RecipeTemplate, 'id'>) => void;
  onClose: () => void;
}

const POUR_ACTIONS: PourAction[] = [
  '悶蒸',
  '繞圈注水',
  '中心注水',
  '大水攪拌',
  '收尾注水',
];

export const TemplateFormModal: React.FC<TemplateFormModalProps> = ({
  title,
  initialValues,
  drippers = [],
  submitLabel = '儲存手法模板',
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(initialValues.name);
  const [description, setDescription] = useState(initialValues.description);
  const [dripperName, setDripperName] = useState(
    initialValues.dripperName ?? ''
  );
  const [coffeeGrams, setCoffeeGrams] = useState(initialValues.coffeeGrams);
  const [waterTempC, setWaterTempC] = useState(initialValues.waterTempC);
  const [totalTimeSeconds, setTotalTimeSeconds] = useState(
    initialValues.totalTimeSeconds
  );
  const [steps, setSteps] = useState<PourStep[]>(
    initialValues.steps.length > 0
      ? initialValues.steps.map((s) => ({ ...s }))
      : [
          {
            id: `st-${Date.now()}-1`,
            timeSeconds: 0,
            targetWaterGrams: 40,
            action: '悶蒸',
          },
          {
            id: `st-${Date.now()}-2`,
            timeSeconds: 40,
            targetWaterGrams: 140,
            action: '繞圈注水',
          },
          {
            id: `st-${Date.now()}-3`,
            timeSeconds: 85,
            targetWaterGrams: 240,
            action: '中心注水',
          },
        ]
  );

  const sortedSteps = useMemo(
    () => [...steps].sort((a, b) => a.timeSeconds - b.timeSeconds),
    [steps]
  );

  const totalWaterGrams = useMemo(() => {
    if (sortedSteps.length === 0) return initialValues.totalWaterGrams || 240;
    return Math.max(...sortedSteps.map((s) => s.targetWaterGrams));
  }, [sortedSteps, initialValues.totalWaterGrams]);

  const ratio =
    coffeeGrams > 0 ? (totalWaterGrams / coffeeGrams).toFixed(1) : '0.0';

  const updateStep = (id: string, patch: Partial<PourStep>) => {
    setSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const removeStep = (id: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const addStep = () => {
    const last = sortedSteps[sortedSteps.length - 1];
    setSteps((prev) => [
      ...prev,
      {
        id: `st-${Date.now()}`,
        timeSeconds: last ? last.timeSeconds + 40 : 0,
        targetWaterGrams: last ? last.targetWaterGrams + 60 : 40,
        action: prev.length === 0 ? '悶蒸' : '繞圈注水',
      },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      description:
        description.trim() ||
        `粉水比 1:${ratio} · ${waterTempC}°C · ${sortedSteps.length} 段注水`,
      dripperName: dripperName.trim() || undefined,
      coffeeGrams: Number(coffeeGrams) || 15,
      totalWaterGrams: Number(totalWaterGrams) || 240,
      waterTempC: Number(waterTempC) || 92,
      totalTimeSeconds: Number(totalTimeSeconds) || 135,
      steps: sortedSteps,
      isBuiltIn: false,
    });
  };

  const totalMins = Math.floor(totalTimeSeconds / 60);
  const totalRemSecs = totalTimeSeconds % 60;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--backdrop)] backdrop-blur-[1px] p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] flex flex-col bg-[var(--surface-pure)] border-t-4 border-t-[var(--ink)] border-x border-b border-[var(--outline-strong)] text-[var(--ink)] overflow-hidden"
      >
        <header className="flex items-center justify-between px-6 py-4 border-b border-[var(--outline)] shrink-0">
          <h2 className="text-lg font-semibold text-[var(--ink)]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="w-8 h-8 inline-flex items-center justify-center border border-[var(--outline)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="overflow-y-auto px-6 py-5 flex flex-col gap-4"
        >
          <div className="space-y-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink)]">
                手法名稱 *
              </span>
              <input
                type="text"
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：V60 日常淺焙三段式"
                className="px-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink)]">
                手法說明 / 敘述
              </span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="記錄適用豆種、風味特色或研磨建議..."
                className="px-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
              />
            </label>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink)]">
                建議濾杯（選填，套用手法時會自動帶入）
              </span>
              <EditorialSelect
                value={dripperName}
                onChange={setDripperName}
                options={[
                  { value: '', label: '不指定濾杯' },
                  ...drippers.map((d) => ({ value: d.name, label: d.name })),
                  ...(dripperName &&
                  !drippers.some((d) => d.name === dripperName)
                    ? [{ value: dripperName, label: dripperName }]
                    : []),
                ]}
                ariaLabel="建議濾杯"
                size="sm"
              />
            </div>
          </div>

          {/* Core numeric params */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[var(--surface)] border border-[var(--outline)] p-2.5">
              <label className="block text-[10px] text-[var(--ink-muted)]">
                粉重 (g)
              </label>
              <input
                type="number"
                step="0.5"
                min="5"
                value={coffeeGrams}
                onChange={(e) => setCoffeeGrams(Number(e.target.value))}
                className="w-full bg-transparent text-sm font-medium font-mono-num text-[var(--ink)] mt-0.5 focus:outline-none"
              />
            </div>
            <div className="bg-[var(--surface)] border border-[var(--outline)] p-2.5">
              <label className="block text-[10px] text-[var(--ink-muted)]">
                水溫 (°C)
              </label>
              <input
                type="number"
                min="70"
                max="100"
                value={waterTempC}
                onChange={(e) => setWaterTempC(Number(e.target.value))}
                className="w-full bg-transparent text-sm font-medium font-mono-num text-[var(--ink)] mt-0.5 focus:outline-none"
              />
            </div>
            <div className="bg-[var(--surface)] border border-[var(--outline)] p-2.5">
              <label className="block text-[10px] text-[var(--ink-muted)]">
                總時間
              </label>
              <div className="flex items-center gap-1 mt-0.5">
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={totalMins}
                  onChange={(e) =>
                    setTotalTimeSeconds(
                      Math.max(0, Number(e.target.value)) * 60 + totalRemSecs
                    )
                  }
                  className="w-8 bg-transparent text-sm font-medium font-mono-num text-[var(--ink)] focus:outline-none"
                />
                <span className="text-[10px] text-[var(--ink-muted)]">:</span>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={totalRemSecs}
                  onChange={(e) =>
                    setTotalTimeSeconds(
                      totalMins * 60 +
                        Math.min(59, Math.max(0, Number(e.target.value)))
                    )
                  }
                  className="w-8 bg-transparent text-sm font-medium font-mono-num text-[var(--ink)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Steps editor */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--ink)]">
                分段注水步驟 ({sortedSteps.length} 段)
              </span>
              <span className="font-mono-num text-[11px] text-[var(--accent-deep)] font-medium">
                總水量 {totalWaterGrams}ml · 1:{ratio}
              </span>
            </div>

            <div className="space-y-2">
              {sortedSteps.map((st, idx) => (
                <div
                  key={st.id}
                  className="grid grid-cols-12 gap-1.5 items-center bg-[var(--surface)] border border-[var(--outline)] p-2"
                >
                  <div className="col-span-1 text-center font-mono-num text-[11px] text-[var(--ink-muted)]">
                    0{idx + 1}
                  </div>
                  <div className="col-span-3 flex items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      value={st.timeSeconds}
                      onChange={(e) =>
                        updateStep(st.id, {
                          timeSeconds: Number(e.target.value),
                        })
                      }
                      className="w-full px-1.5 py-1 bg-[var(--surface-pure)] border border-[var(--outline)] text-xs font-mono-num text-[var(--ink)]"
                    />
                    <span className="text-[9px] font-mono-num text-[var(--ink-muted)] shrink-0">
                      {formatSeconds(st.timeSeconds)}
                    </span>
                  </div>
                  <div className="col-span-3 flex items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      value={st.targetWaterGrams}
                      onChange={(e) =>
                        updateStep(st.id, {
                          targetWaterGrams: Number(e.target.value),
                        })
                      }
                      className="w-full px-1.5 py-1 bg-[var(--surface-pure)] border border-[var(--outline)] text-xs font-mono-num text-[var(--ink)]"
                    />
                    <span className="text-[10px] text-[var(--ink-muted)]">g</span>
                  </div>
                  <div className="col-span-4">
                    <EditorialSelect
                      value={st.action}
                      onChange={(val) =>
                        updateStep(st.id, {
                          action: val as PourAction,
                        })
                      }
                      options={POUR_ACTIONS.map((act) => ({
                        value: act,
                        label: act,
                      }))}
                      ariaLabel="注水動作"
                      size="sm"
                    />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeStep(st.id)}
                      className="p-1 text-[var(--ink-muted)] hover:text-[var(--error)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addStep}
              className="w-full py-2 border border-dashed border-[var(--outline-strong)] text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--ink)] hover:text-[var(--ink)] transition-colors flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              新增一段注水
            </button>
          </div>

          <footer className="flex justify-end gap-2 pt-3 border-t border-[var(--outline)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[var(--outline-strong)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-low)] transition-colors cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[var(--primary)] text-[var(--on-primary)] text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              {submitLabel}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
};
