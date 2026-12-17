import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Plus, RefreshCw } from 'lucide-react';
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
          <button
            type="button"
            onClick={() => setIsAddTemplateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[var(--primary)] text-[var(--on-primary)] text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-opacity transition-transform shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>新增手法</span>
          </button>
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
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setEditingTemplate(tpl)}
                      className="text-sm font-semibold text-[var(--ink)] underline decoration-[var(--outline-strong)] hover:decoration-[var(--accent)] underline-offset-4 transition-colors cursor-pointer"
                    >
                      編輯
                    </button>
                    <button
                      type="button"
                      onClick={() => {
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
                      className="text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--error)] transition-colors cursor-pointer"
                    >
                      刪除
                    </button>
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
                      <span className="px-1.5 py-0.5 border border-[var(--outline)] bg-[var(--surface-low)] font-mono-num text-[11px] text-[var(--ink-muted)] shrink-0">
                        {GRINDER_SCALE_SHORT[inferred]}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteEquipment(g.id)}
                      className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--error)] transition-colors cursor-pointer shrink-0"
                    >
                      移除
                    </button>
                  </li>
                );
              })}
            </ul>

            <form onSubmit={handleAddGrinder} className="flex flex-col gap-2 pt-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newGrinder}
                  onChange={(e) => setNewGrinder(e.target.value)}
                  placeholder="新增磨豆機（如：Fellow Ode Gen 2）"
                  className="flex-1 px-3 py-2 bg-[var(--surface-pure)] border border-[var(--outline-strong)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 border border-[var(--ink)] text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-low)] transition-colors cursor-pointer shrink-0"
                >
                  加入
                </button>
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
                  <button
                    type="button"
                    onClick={() => onDeleteEquipment(d.id)}
                    className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--error)] transition-colors cursor-pointer"
                  >
                    移除
                  </button>
                </li>
              ))}
            </ul>

            <form onSubmit={handleAddDripper} className="flex gap-2 pt-2">
              <input
                type="text"
                value={newDripper}
                onChange={(e) => setNewDripper(e.target.value)}
                placeholder="新增濾杯（如：Orea V4）"
                className="flex-1 px-3 py-2 bg-[var(--surface-pure)] border border-[var(--outline-strong)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="submit"
                className="px-4 py-2 border border-[var(--ink)] text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-low)] transition-colors cursor-pointer"
              >
                加入
              </button>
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

          {/* Mode Toggle */}
          <div
            role="tablist"
            aria-label="AI 辨識模式"
            className="grid grid-cols-2 border border-[var(--outline-strong)] bg-[var(--surface-pure)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={settings.aiMode === 'local-bridge'}
              onClick={() => onUpdateSettings({ aiMode: 'local-bridge' })}
              className={`py-2 text-xs font-semibold transition-colors cursor-pointer ${
                settings.aiMode === 'local-bridge'
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              本機 AI 訂閱橋接
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={settings.aiMode === 'gemini-api'}
              onClick={() => onUpdateSettings({ aiMode: 'gemini-api' })}
              className={`py-2 text-xs font-semibold transition-colors cursor-pointer ${
                settings.aiMode === 'gemini-api'
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              Gemini API Key
            </button>
          </div>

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
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={settings.localBridgeUrl}
                    onChange={(e) =>
                      onUpdateSettings({ localBridgeUrl: e.target.value })
                    }
                    placeholder="http://127.0.0.1:47821"
                    className="flex-1 px-3 py-2 bg-[var(--surface-pure)] border border-[var(--outline-strong)] font-mono-num text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={runBridgeCheck}
                    disabled={checkingBridge}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[var(--ink)] bg-[var(--surface-pure)] text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-high)] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${checkingBridge ? 'animate-spin' : ''}`}
                    />
                    <span>測試連線</span>
                  </button>
                </div>
              </div>

              {bridgeHealth && (
                <div className="border-t border-[var(--outline)] pt-2.5 flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[var(--ink)]">
                      {bridgeHealth.online
                        ? '橋接服務已連線'
                        : '尚未偵測到本機橋接服務'}
                    </span>
                    <span
                      className={`font-mono-num font-semibold ${
                        bridgeHealth.online
                          ? 'text-[var(--success)]'
                          : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {bridgeHealth.online ? 'ONLINE' : 'OFFLINE'}
                    </span>
                  </div>
                  {bridgeHealth.online ? (
                    <div className="flex flex-wrap gap-2 font-mono-num text-xs">
                      {(['claude', 'gemini', 'codex'] as const).map((p) => (
                        <span
                          key={p}
                          className={`px-2 py-0.5 border ${
                            bridgeHealth.providers[p]
                              ? 'border-[var(--accent)] text-[var(--accent-deep)] bg-[var(--surface-pure)]'
                              : 'border-[var(--outline)] text-[var(--ink-muted)] opacity-60'
                          }`}
                        >
                          {p} {bridgeHealth.providers[p] ? '✓' : '×'}
                        </span>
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

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[var(--ink)]">
                  API Key
                </span>
                <div className="relative">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={settings.geminiApiKey}
                    onChange={(e) =>
                      onUpdateSettings({ geminiApiKey: e.target.value })
                    }
                    placeholder="貼上 Gemini API Key..."
                    className="w-full pl-3 pr-9 py-2 bg-[var(--surface-pure)] border border-[var(--outline-strong)] font-mono-num text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    {showKey ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </label>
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
            <button
              type="button"
              onClick={onExportJson}
              className="px-4 py-2 bg-[var(--primary)] text-[var(--on-primary)] text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              匯出 JSON 備份
            </button>

            <input
              ref={importRef}
              type="file"
              accept="application/json"
              onChange={handleFileImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="px-4 py-2 bg-[var(--surface-pure)] border border-[var(--outline-strong)] text-sm font-medium text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
            >
              匯入 JSON
            </button>

            <button
              type="button"
              onClick={() => {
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
              className="px-3.5 py-2 border border-[var(--outline-strong)] text-sm font-medium text-[var(--error)] hover:border-[var(--error)] transition-colors cursor-pointer"
            >
              清空資料
            </button>

            <button
              type="button"
              onClick={() => {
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
              className="px-3.5 py-2 border border-[var(--outline-strong)] text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
            >
              還原範例
            </button>
          </div>

          {importStatus && (
            <p className="font-mono-num text-sm text-[var(--success)]">
              {importStatus}
            </p>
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
