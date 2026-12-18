import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  Button,
  Chip,
  Input,
  Label,
  Modal,
  TextArea,
  TextField,
} from '@heroui/react';
import {
  EquipmentItem,
  PourAction,
  PourStep,
  RecipeTemplate,
} from '../types/coffee';
import { formatSeconds } from '../services/aiBeanRecognition';
import { EditorialNumberStepper, EditorialSelect } from './EditorialControls';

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

  return (
    <Modal.Backdrop
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <Modal.Container size="lg" scroll="inside">
        <Modal.Dialog className="sm:max-w-xl max-h-[90vh]">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>{title}</Modal.Heading>
          </Modal.Header>

          <form
            id="template-form"
            onSubmit={handleSubmit}
            className="flex flex-col min-h-0 flex-1 overflow-hidden"
          >
            <Modal.Body className="flex flex-col gap-4 px-2 pt-1.5 pb-2">
              <div className="space-y-3">
                <TextField
                  isRequired
                  name="template-name"
                  value={name}
                  onChange={setName}
                  fullWidth
                >
                  <Label>手法名稱</Label>
                  <Input
                    autoFocus
                    placeholder="例如：V60 日常淺焙三段式"
                  />
                </TextField>

                <TextField
                  name="template-description"
                  value={description}
                  onChange={setDescription}
                  fullWidth
                >
                  <Label>手法說明 / 敘述</Label>
                  <TextArea
                    rows={2}
                    placeholder="記錄適用豆種、風味特色或研磨建議..."
                  />
                </TextField>

                <div className="flex flex-col gap-1.5">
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink-muted)]">
                粉重 (g)
              </span>
              <EditorialNumberStepper
                value={coffeeGrams}
                onChange={setCoffeeGrams}
                min={5}
                max={60}
                sliderMax={40}
                step={0.1}
                unit="g"
                ariaLabel="粉重"
                size="sm"
                fullWidth
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink-muted)]">
                水溫 (°C)
              </span>
              <EditorialNumberStepper
                value={waterTempC}
                onChange={setWaterTempC}
                min={70}
                max={100}
                step={1}
                unit="°C"
                ariaLabel="水溫"
                size="sm"
                fullWidth
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink-muted)]">
                總時間
              </span>
              <EditorialNumberStepper
                value={totalTimeSeconds}
                onChange={setTotalTimeSeconds}
                min={30}
                max={900}
                sliderMax={360}
                step={1}
                formatValue={formatSeconds}
                ariaLabel="總時間"
                size="sm"
                fullWidth
              />
            </div>
          </div>

          {/* Steps editor */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--ink)]">
                分段注水步驟 ({sortedSteps.length} 段)
              </span>
              <Chip size="sm" variant="soft" color="accent">
                <Chip.Label className="font-mono-num">
                  總水量 {totalWaterGrams}ml · 1:{ratio}
                </Chip.Label>
              </Chip>
            </div>

            <div className="space-y-2.5">
              {sortedSteps.map((st, idx) => (
                <div
                  key={st.id}
                  className="rounded-2xl bg-[var(--surface)] border border-[var(--outline)] p-3 flex flex-col gap-2.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs font-bold text-[var(--accent-deep)] w-6 shrink-0">
                      0{idx + 1}
                    </span>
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
                      className="flex-1"
                    />
                    <Button
                      isIconOnly
                      size="sm"
                      variant="ghost"
                      onPress={() => removeStep(st.id)}
                      aria-label="刪除分段"
                      className="text-[var(--ink-muted)] hover:text-[var(--error)] shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        開始時間
                      </span>
                      <EditorialNumberStepper
                        value={st.timeSeconds}
                        onChange={(next) =>
                          updateStep(st.id, { timeSeconds: next })
                        }
                        min={0}
                        max={900}
                        sliderMax={300}
                        step={1}
                        formatValue={formatSeconds}
                        ariaLabel="開始時間"
                        size="sm"
                        fullWidth
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        累積水量
                      </span>
                      <EditorialNumberStepper
                        value={st.targetWaterGrams}
                        onChange={(next) =>
                          updateStep(st.id, { targetWaterGrams: next })
                        }
                        min={0}
                        max={1000}
                        sliderMax={500}
                        step={1}
                        unit="g"
                        ariaLabel="累積水量"
                        size="sm"
                        fullWidth
                        valueClassName="text-[var(--accent-deep)]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              fullWidth
              onPress={addStep}
            >
              <Plus className="w-3.5 h-3.5" />
              新增一段注水
            </Button>
          </div>
            </Modal.Body>

            <Modal.Footer>
              <Button variant="tertiary" onPress={onClose}>
                取消
              </Button>
              <Button type="submit" variant="primary">
                {submitLabel}
              </Button>
            </Modal.Footer>
          </form>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
};
