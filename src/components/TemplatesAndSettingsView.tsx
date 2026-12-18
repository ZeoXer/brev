import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Plus, RefreshCw } from 'lucide-react';
import {
  Alert,
  Button,
  Chip,
  Input,
  InputGroup,
  Label,
  Tabs,
  TextField,
} from '@heroui/react';
import {
  AppSettings,
  EquipmentItem,
  GrinderScaleType,
  LocalAiProvider,
  RecipeTemplate,
} from '../types/coffee';
import {
  LocalBridgeHealth,
  checkLocalAiBridge,
  formatSeconds,
} from '../services/aiBeanRecognition';
import { TemplateFormModal } from './TemplateFormModal';
import {
  EditorialConfirmDialog,
  EditorialSelect,
} from './EditorialControls';

const GEMINI_MODEL_OPTIONS = [
  { value: 'gemini-2.5-flash', label: 'gemini-2.5-flash' },
  { value: 'gemini-2.0-flash', label: 'gemini-2.0-flash' },
];

const LOCAL_PROVIDER_OPTIONS = [
  { value: 'claude', label: 'Claude CLI（主推，使用 Claude 訂閱）' },
  { value: 'gemini', label: 'Gemini CLI（使用 Google 帳號額度）' },
  { value: 'codex', label: 'Codex CLI（使用 ChatGPT 訂閱）' },
  { value: 'auto', label: '自動偵測（Claude 優先）' },
];

const GRINDER_SCALE_OPTIONS = [
  { value: 'clicks', label: '格數式（±1 格，如 C40 / Timemore）' },
  { value: 'decimal', label: '小數刻度（±0.1，如 ZP6 / K-Ultra）' },
  { value: 'half', label: '半格刻度（±0.5，如小富士 / Ode）' },
];

const GRINDER_SCALE_SHORT: Record<GrinderScaleType, string> = {
  clicks: '格數 ±1',
  decimal: '小數 ±0.1',
  half: '半格 ±0.5',
};

interface TemplatesAndSettingsViewProps {
  templates: RecipeTemplate[];
  equipment: EquipmentItem[];
  settings: AppSettings;
  onAddTemplate: (tpl: Omit<RecipeTemplate, 'id'>) => void;
  onUpdateTemplate: (
    id: string,
    patch: Partial<Omit<RecipeTemplate, 'id'>>
  ) => void;
  onDeleteTemplate: (id: string) => void;
  onAddEquipment: (item: Omit<EquipmentItem, 'id'>) => void;
  onDeleteEquipment: (id: string) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => boolean;
  onResetEmpty: () => void;
  onResetSeed: () => void;
}

export const TemplatesAndSettingsView: React.FC<
  TemplatesAndSettingsViewProps
> = ({
  templates,
  equipment,
  settings,
  onAddTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
  onAddEquipment,
  onDeleteEquipment,
  onUpdateSettings,
  onExportJson,
  onImportJson,
  onResetEmpty,
  onResetSeed,
}) => {
  const [newGrinder, setNewGrinder] = useState('');
  const [newGrinderScale, setNewGrinderScale] =
    useState<GrinderScaleType>('clicks');
  const [newDripper, setNewDripper] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [bridgeHealth, setBridgeHealth] = useState<LocalBridgeHealth | null>(
    null
  );
  const [checkingBridge, setCheckingBridge] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  const runBridgeCheck = async () => {
    setCheckingBridge(true);
    const result = await checkLocalAiBridge(settings.localBridgeUrl);
    setBridgeHealth(result);
    setCheckingBridge(false);
  };

  useEffect(() => {
    if (settings.aiMode === 'local-bridge') {
      void runBridgeCheck();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.aiMode]);

  const [isAddTemplateOpen, setIsAddTemplateOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<RecipeTemplate | null>(
    null
  );
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const grinders = equipment.filter((e) => e.type === 'grinder');
  const drippers = equipment.filter((e) => e.type === 'dripper');

  const handleAddGrinder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGrinder.trim()) return;
    onAddEquipment({
      type: 'grinder',
      name: newGrinder.trim(),
      scaleType: newGrinderScale,
    });
    setNewGrinder('');
  };

  const handleAddDripper = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDripper.trim()) return;
    onAddEquipment({ type: 'dripper', name: newDripper.trim() });
    setNewDripper('');
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportJson(String(reader.result ?? ''));
      setImportStatus(
        ok ? '資料匯入成功！' : '匯入失敗：檔案格式不正確'
      );
      setTimeout(() => setImportStatus(null), 3000);
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-[960px] mx-auto flex flex-col gap-8 pb-10">
      <header className="editorial-rule-heavy pt-5 pb-6 border-b border-[var(--outline)]">
        <h1 className="text-4xl font-extrabold text-[var(--ink)]">
          手法與設定
        </h1>
      </header>

      {/* Section 1: Pour-Over Recipe Templates — Editorial Contents as Rows */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[var(--ink)]">
              手沖手法模板
            </h2>
            <p className="text-sm text-[var(--ink-muted)] mt-1">
              管理常用注水節奏與粉水比，於「開始沖煮」快速套用。
            </p>
          </div>
          <Button
            variant="primary"
            onPress={() => setIsAddTemplateOpen(true)}
            className="shrink-0"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>新增手法</span>
          </Button>
        </div>

        <div className="border-t-2 border-[var(--ink)] divide-y divide-[var(--outline)]">
          {templates.map((tpl) => {
            const ratio =
              tpl.coffeeGrams > 0
                ? (tpl.totalWaterGrams / tpl.coffeeGrams).toFixed(1)
                : '0.0';
            return (
              <article
                key={tpl.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 py-5 items-baseline hover:bg-[var(--surface-low)]/40 transition-colors px-2"
              >
                <div className="md:col-span-4 flex flex-col gap-1">
                  <h3 className="text-xl font-extrabold text-[var(--ink)] leading-tight">
                    {tpl.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-3 font-mono-num text-xs font-medium text-[var(--accent-deep)]">
                    <span>
                      {tpl.coffeeGrams}g : {tpl.totalWaterGrams}ml
                    </span>
                    <span>1:{ratio}</span>
                    <span>{tpl.waterTempC}°C</span>
                  </div>
                </div>

                <p className="md:col-span-5 font-editorial-serif text-[15px] text-[var(--ink-2)] leading-relaxed">
                  {tpl.description}
                </p>

                <div className="md:col-span-3 flex md:flex-col items-center md:items-end justify-between gap-2">
                  <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                    {formatSeconds(tpl.totalTimeSeconds)} ({tpl.steps.length} 段)
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onPress={() => setEditingTemplate(tpl)}
                    >
                      編輯
                    </Button>
                    <Button
                      size="sm"
                      variant="danger-soft"
                      onPress={() => {
                        setConfirmState({
                          title: '刪除手沖手法',
                          message: `確定要刪除手法「${tpl.name}」嗎？`,
                          confirmLabel: '確定刪除',
                          danger: true,
                          onConfirm: () => {
                            onDeleteTemplate(tpl.id);
                            setConfirmState(null);
                          },
                        });
                      }}
                    >
                      刪除
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 2: Personal Equipment Library — Unboxed 2-Column Hairline Lists */}
      <section className="flex flex-col gap-5 pt-6 border-t-2 border-[var(--ink)]">
        <h2 className="text-xl font-extrabold text-[var(--ink)]">個人器具庫</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-0 md:divide-x divide-[var(--outline)]">
          {/* Grinders */}
          <article className="md:pr-8 flex flex-col gap-4">
            <div className="flex items-baseline justify-between pb-2 border-b border-[var(--outline-strong)]">
              <h3 className="text-base font-bold text-[var(--ink)]">
                磨豆機 Grinders
              </h3>
              <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                {grinders.length} 台
              </span>
            </div>

            <ul className="flex flex-col divide-y divide-[var(--outline)]">
              {grinders.map((g) => {
                const inferred: GrinderScaleType =
                  g.scaleType ??
                  (/zp6|k-ultra|k-max|k-pro|ode/i.test(g.name)
                    ? 'decimal'
                    : 'clicks');
                return (
                  <li
                    key={g.id}
                    className="py-2.5 flex items-center justify-between gap-2 text-[15px] text-[var(--ink)]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="truncate">{g.name}</span>
                      <Chip size="sm" variant="soft" className="shrink-0">
                        <Chip.Label className="font-mono-num">
                          {GRINDER_SCALE_SHORT[inferred]}
                        </Chip.Label>
                      </Chip>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onPress={() => onDeleteEquipment(g.id)}
                      className="text-[var(--ink-muted)] hover:text-[var(--error)] shrink-0"
                    >
                      移除
                    </Button>
                  </li>
                );
              })}
            </ul>

            <form onSubmit={handleAddGrinder} className="flex flex-col gap-2 pt-2">
              <div className="flex gap-2 items-center">
                <Input
                  value={newGrinder}
                  onChange={(e) => setNewGrinder(e.target.value)}
                  placeholder="新增磨豆機（如：Fellow Ode Gen 2）"
                  className="flex-1"
                />
                <Button type="submit" variant="secondary" className="shrink-0">
                  加入
                </Button>
              </div>
              <EditorialSelect
                value={newGrinderScale}
                onChange={(val) => setNewGrinderScale(val as GrinderScaleType)}
                options={GRINDER_SCALE_OPTIONS}
                ariaLabel="磨豆機刻度形式"
                size="sm"
              />
            </form>
          </article>

          {/* Drippers */}
          <article className="md:pl-8 flex flex-col gap-4">
            <div className="flex items-baseline justify-between pb-2 border-b border-[var(--outline-strong)]">
              <h3 className="text-base font-bold text-[var(--ink)]">
                濾杯 Drippers
              </h3>
              <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                {drippers.length} 款
              </span>
            </div>

            <ul className="flex flex-col divide-y divide-[var(--outline)]">
              {drippers.map((d) => (
                <li
                  key={d.id}
                  className="py-2.5 flex items-center justify-between text-[15px] text-[var(--ink)]"
                >
                  <span>{d.name}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onPress={() => onDeleteEquipment(d.id)}
                    className="text-[var(--ink-muted)] hover:text-[var(--error)]"
                  >
                    移除
                  </Button>
                </li>
              ))}
            </ul>

            <form onSubmit={handleAddDripper} className="flex gap-2 items-center pt-2">
              <Input
                value={newDripper}
                onChange={(e) => setNewDripper(e.target.value)}
                placeholder="新增濾杯（如：Orea V4）"
                className="flex-1"
              />
              <Button type="submit" variant="secondary" className="shrink-0">
                加入
              </Button>
            </form>
          </article>
        </div>
      </section>

      {/* Section 3: Secondary System Settings — Recessed Editorial Paper-2 Well */}
      <section className="editorial-well p-6 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-0 md:divide-x divide-[var(--outline)]">
        {/* AI Bean Recognition Settings */}
        <article className="md:pr-8 flex flex-col gap-4">
          <div>
            <span className="font-mono-num text-xs text-[var(--ink-muted)]">
              AI Bean Recognition
            </span>
            <h2 className="text-lg font-extrabold text-[var(--ink)] mt-0.5">
              豆袋 AI 辨識設定
            </h2>
          </div>

          {/* Mode Toggle (HeroUI Tabs) */}
          <Tabs
            selectedKey={settings.aiMode}
            onSelectionChange={(key) =>
              onUpdateSettings({
                aiMode: String(key) as AppSettings['aiMode'],
              })
            }
            className="w-full"
          >
            <Tabs.ListContainer>
              <Tabs.List aria-label="AI 辨識模式" className="w-full">
                <Tabs.Tab id="local-bridge" className="flex-1">
                  本機 AI 訂閱橋接
                  <Tabs.Indicator />
                </Tabs.Tab>
                <Tabs.Tab id="gemini-api" className="flex-1">
                  Gemini API Key
                  <Tabs.Indicator />
                </Tabs.Tab>
              </Tabs.List>
            </Tabs.ListContainer>
          </Tabs>

          {settings.aiMode === 'local-bridge' ? (
            <div className="flex flex-col gap-3">
              <p className="font-editorial-serif text-sm text-[var(--ink-muted)] leading-relaxed">
                直接呼叫你電腦上已登入的 AI CLI 訂閱額度（支援 Windows 與 macOS），無需額外付費 API Key，也不儲存照片。
              </p>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[var(--ink)]">
                  本機 AI 供應商
                </span>
                <EditorialSelect
                  value={settings.localAiProvider}
                  onChange={(val) =>
                    onUpdateSettings({ localAiProvider: val as LocalAiProvider })
                  }
                  options={LOCAL_PROVIDER_OPTIONS}
                  ariaLabel="本機 AI 供應商"
                  size="sm"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[var(--ink)]">
                  本機橋接位址
                </span>
                <div className="flex gap-2 items-center">
                  <Input
                    value={settings.localBridgeUrl}
                    onChange={(e) =>
                      onUpdateSettings({ localBridgeUrl: e.target.value })
                    }
                    placeholder="http://127.0.0.1:47821"
                    className="flex-1 font-mono-num text-sm"
                  />
                  <Button
                    variant="secondary"
                    isDisabled={checkingBridge}
                    onPress={runBridgeCheck}
                    className="shrink-0"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${checkingBridge ? 'animate-spin' : ''}`}
                    />
                    <span>測試連線</span>
                  </Button>
                </div>
              </div>

              {bridgeHealth && (
                <div className="border-t border-[var(--outline)] pt-2.5 flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[var(--ink)]">
                      {bridgeHealth.online
                        ? '橋接服務已連線'
                        : '尚未偵測到本機橋接服務'}
                    </span>
                    <Chip
                      size="sm"
                      variant="soft"
                      color={bridgeHealth.online ? 'success' : 'default'}
                    >
                      <Chip.Label className="font-mono-num">
                        {bridgeHealth.online ? 'ONLINE' : 'OFFLINE'}
                      </Chip.Label>
                    </Chip>
                  </div>
                  {bridgeHealth.online ? (
                    <div className="flex flex-wrap gap-1.5">
                      {(['claude', 'gemini', 'codex'] as const).map((p) => (
                        <Chip
                          key={p}
                          size="sm"
                          variant="soft"
                          color={bridgeHealth.providers[p] ? 'accent' : 'default'}
                        >
                          <Chip.Label className="font-mono-num">
                            {p} {bridgeHealth.providers[p] ? '✓' : '×'}
                          </Chip.Label>
                        </Chip>
                      ))}
                    </div>
                  ) : (
                    <p className="font-mono-num text-xs text-[var(--ink-muted)]">
                      請在本機終端機執行：npm run bridge
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="font-editorial-serif text-sm text-[var(--ink-muted)] leading-relaxed">
                直接從瀏覽器呼叫 Google Gemini API（Key 儲存在資料庫設定中）。
              </p>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[var(--ink)]">
                  模型選擇
                </span>
                <EditorialSelect
                  value={settings.geminiModel}
                  onChange={(val) => onUpdateSettings({ geminiModel: val })}
                  options={GEMINI_MODEL_OPTIONS}
                  ariaLabel="模型選擇"
                  size="sm"
                />
              </div>

              <TextField
                name="gemini-api-key"
                value={settings.geminiApiKey}
                onChange={(val) => onUpdateSettings({ geminiApiKey: val })}
                fullWidth
              >
                <Label>API Key</Label>
                <InputGroup>
                  <InputGroup.Input
                    type={showKey ? 'text' : 'password'}
                    placeholder="貼上 Gemini API Key..."
                    className="font-mono-num"
                  />
                  <InputGroup.Suffix>
                    <Button
                      isIconOnly
                      size="sm"
                      variant="ghost"
                      aria-label={showKey ? '隱藏 API Key' : '顯示 API Key'}
                      onPress={() => setShowKey((s) => !s)}
                    >
                      {showKey ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Button>
                  </InputGroup.Suffix>
                </InputGroup>
              </TextField>
            </div>
          )}
        </article>

        {/* JSON Backup Export / Import */}
        <article className="md:pl-8 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="font-mono-num text-xs text-[var(--ink-muted)]">
              Data Archive
            </span>
            <h2 className="text-lg font-extrabold text-[var(--ink)]">
              JSON 資料備份與管理
            </h2>
            <p className="font-editorial-serif text-sm text-[var(--ink-muted)] leading-relaxed">
              所有咖啡豆檔案、沖煮紀錄與手法模板皆可匯出為純文字 JSON 檔案保存或還原。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="primary" onPress={onExportJson}>
              匯出 JSON 備份
            </Button>

            <input
              ref={importRef}
              type="file"
              accept="application/json"
              onChange={handleFileImport}
              className="hidden"
            />
            <Button
              variant="secondary"
              onPress={() => importRef.current?.click()}
            >
              匯入 JSON
            </Button>

            <Button
              variant="danger-soft"
              onPress={() => {
                setConfirmState({
                  title: '清空所有豆單與沖煮紀錄',
                  message:
                    '確定要清空所有咖啡豆與沖煮紀錄，從零開始嗎？（手法模板與器具庫會保留）',
                  confirmLabel: '確定清空',
                  danger: true,
                  onConfirm: () => {
                    onResetEmpty();
                    setConfirmState(null);
                  },
                });
              }}
            >
              清空資料
            </Button>

            <Button
              variant="outline"
              onPress={() => {
                setConfirmState({
                  title: '還原內建範例資料',
                  message: '要還原內建範例豆單與沖煮資料嗎？目前的紀錄將會被覆蓋。',
                  confirmLabel: '確定還原',
                  danger: false,
                  onConfirm: () => {
                    onResetSeed();
                    setConfirmState(null);
                  },
                });
              }}
            >
              還原範例
            </Button>
          </div>

          {importStatus && (
            <Alert status={importStatus.includes('成功') ? 'success' : 'danger'}>
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Description className="text-xs font-mono-num">
                  {importStatus}
                </Alert.Description>
              </Alert.Content>
            </Alert>
          )}
        </article>
      </section>

      {/* Add Template Modal */}
      {isAddTemplateOpen && (
        <TemplateFormModal
          title="新增手沖手法"
          submitLabel="新增手法"
          drippers={drippers}
          initialValues={{
            name: '',
            description: '',
            dripperName: drippers[0]?.name ?? '',
            coffeeGrams: 15,
            totalWaterGrams: 240,
            waterTempC: 92,
            totalTimeSeconds: 135,
            steps: [
              { id: 'new-1', timeSeconds: 0, targetWaterGrams: 40, action: '悶蒸' },
              { id: 'new-2', timeSeconds: 35, targetWaterGrams: 140, action: '繞圈注水' },
              { id: 'new-3', timeSeconds: 80, targetWaterGrams: 240, action: '中心注水' },
            ],
          }}
          onClose={() => setIsAddTemplateOpen(false)}
          onSave={(tpl) => {
            onAddTemplate(tpl);
            setIsAddTemplateOpen(false);
          }}
        />
      )}

      {/* Edit Template Modal */}
      {editingTemplate && (
        <TemplateFormModal
          title="編輯手沖手法"
          submitLabel="儲存修改"
          drippers={drippers}
          initialValues={editingTemplate}
          onClose={() => setEditingTemplate(null)}
          onSave={(tpl) => {
            onUpdateTemplate(editingTemplate.id, tpl);
            setEditingTemplate(null);
          }}
        />
      )}

      <EditorialConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        danger={confirmState?.danger}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
};
