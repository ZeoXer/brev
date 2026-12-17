import React, { useRef, useState } from 'react';
import {
  Camera,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  AppSettings,
  CoffeeBean,
  ProcessMethod,
  RoastLevel,
} from '../types/coffee';
import {
  compressImageToDataUrl,
  getDemoRecognizedBean,
  recognizeBeanWithGemini,
  recognizeBeanWithLocalBridge,
} from '../services/aiBeanRecognition';
import { EditorialSelect } from './EditorialControls';
import { BAG_COLOR_PRESETS, getDefaultBagColor } from '../data/bagColors';

interface BeanFormModalProps {
  initialBean?: CoffeeBean | null;
  settings: AppSettings;
  onSave: (beanData: Omit<CoffeeBean, 'id' | 'createdAt'>) => void;
  onClose: () => void;
}

const ROAST_LEVELS: RoastLevel[] = [
  '極淺焙',
  '淺焙',
  '淺中焙',
  '中焙',
  '中深焙',
  '深焙',
];

const PROCESS_METHODS: ProcessMethod[] = [
  '水洗',
  '日曬',
  '蜜處理',
  '厭氧發酵',
  '特殊處理',
  '濕刨法',
];

export const BeanFormModal: React.FC<BeanFormModalProps> = ({
  initialBean,
  settings,
  onSave,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(initialBean?.name ?? '');
  const [roaster, setRoaster] = useState(initialBean?.roaster ?? '');
  const [origin, setOrigin] = useState(initialBean?.origin ?? '');
  const [region, setRegion] = useState(initialBean?.region ?? '');
  const [variety, setVariety] = useState(initialBean?.variety ?? '');
  const [process, setProcess] = useState<string>(initialBean?.process ?? '水洗');
  const [roastLevel, setRoastLevel] = useState<RoastLevel>(
    initialBean?.roastLevel ?? '淺焙'
  );
  const [roastDate, setRoastDate] = useState(
    initialBean?.roastDate ?? new Date().toISOString().slice(0, 10)
  );
  const [weightGrams, setWeightGrams] = useState(
    initialBean?.weightGrams ?? 227
  );
  const [remainingGrams, setRemainingGrams] = useState(
    initialBean?.remainingGrams ?? 227
  );
  const [price, setPrice] = useState<string>(
    initialBean?.price ? String(initialBean.price) : ''
  );
  const [officialNotesText, setOfficialNotesText] = useState(
    initialBean?.officialNotes?.join('、') ?? ''
  );
  const [bagColor, setBagColor] = useState<string>(
    initialBean?.bagColor ?? getDefaultBagColor(initialBean?.roastLevel ?? '淺焙')
  );
  const [notes, setNotes] = useState(initialBean?.notes ?? '');

  const [isRecognizing, setIsRecognizing] = useState(false);
  const [aiMessage, setAiMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const applyRecognizedFields = (
    fields: ReturnType<typeof getDemoRecognizedBean>
  ) => {
    if (fields.name) setName(fields.name);
    if (fields.roaster) setRoaster(fields.roaster);
    if (fields.origin) setOrigin(fields.origin);
    if (fields.region) setRegion(fields.region);
    if (fields.variety) setVariety(fields.variety);
    if (fields.process) setProcess(fields.process);
    if (fields.roastLevel && ROAST_LEVELS.includes(fields.roastLevel)) {
      setRoastLevel(fields.roastLevel);
    }
    if (fields.roastDate) setRoastDate(fields.roastDate);
    if (fields.weightGrams && fields.weightGrams > 0) {
      setWeightGrams(fields.weightGrams);
      if (!initialBean) setRemainingGrams(fields.weightGrams);
    }
    if (fields.officialNotes?.length) {
      setOfficialNotesText(fields.officialNotes.join('、'));
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setAiMessage(null);
    try {
      setIsRecognizing(true);
      const compressed = await compressImageToDataUrl(file);

      if (settings.aiMode === 'local-bridge') {
        const { provider, fields } = await recognizeBeanWithLocalBridge(
          compressed,
          settings.localBridgeUrl,
          settings.localAiProvider
        );
        applyRecognizedFields(fields);
        setAiMessage({
          type: 'success',
          text: `已透過本機 ${provider} 訂閱辨識填入豆袋資訊，請確認後儲存。`,
        });
      } else {
        if (!settings.geminiApiKey.trim()) {
          setAiMessage({
            type: 'info',
            text: '尚未設定 Gemini API Key，請先至「手法與設定」設定，或切換為本機 AI 橋接。',
          });
          return;
        }
        const result = await recognizeBeanWithGemini(
          compressed,
          settings.geminiApiKey.trim(),
          settings.geminiModel
        );
        applyRecognizedFields(result);
        setAiMessage({
          type: 'success',
          text: '已透過 Gemini API 辨識填入豆袋資訊，請確認後儲存。',
        });
      }
    } catch (err) {
      setAiMessage({
        type: 'error',
        text: err instanceof Error ? err.message : '辨識失敗，請稍後再試',
      });
    } finally {
      setIsRecognizing(false);
    }
  };

  const handleDemoRecognition = () => {
    setIsRecognizing(true);
    setAiMessage(null);
    setTimeout(() => {
      applyRecognizedFields(getDemoRecognizedBean());
      setIsRecognizing(false);
      setAiMessage({
        type: 'success',
        text: '已填入模擬辨識結果，可直接修改欄位後儲存。',
      });
    }, 350);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const parsedNotes = officialNotesText
      .split(/[、,，/\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    onSave({
      name: name.trim(),
      roaster: roaster.trim() || '未填寫烘焙商',
      origin: origin.trim() || '綜合 / 未分類',
      region: region.trim() || undefined,
      variety: variety.trim() || undefined,
      process: process.trim() || '水洗',
      roastLevel,
      roastDate,
      weightGrams: Number(weightGrams) || 200,
      remainingGrams: initialBean
        ? Math.min(Number(weightGrams) || 200, Number(remainingGrams) || 0)
        : Number(weightGrams) || 200,
      price: price ? Number(price) : undefined,
      officialNotes: parsedNotes,
      bagColor,
      archived: initialBean?.archived ?? false,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--backdrop)] backdrop-blur-[1px] p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] flex flex-col bg-[var(--surface-pure)] border-t-4 border-t-[var(--ink)] border-x border-b border-[var(--outline-strong)] text-[var(--ink)] overflow-hidden"
      >
        <header className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--outline)] shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-[var(--ink)]">
              {initialBean ? '編輯咖啡豆' : '新增咖啡豆'}
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              建立豆袋檔案，或透過 AI 辨識豆袋標籤。
            </p>
          </div>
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
          {/* AI Photo Auto-Fill Strip */}
          <div className="p-3.5 border border-[var(--outline)] bg-[var(--surface)] flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-medium text-[var(--ink)]">
                  AI 豆袋辨識（
                  {settings.aiMode === 'local-bridge'
                    ? `本機 ${settings.localAiProvider === 'auto' ? '自動' : settings.localAiProvider.toUpperCase()} 橋接`
                    : 'Gemini API'}
                  ）
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  僅擷取文字欄位，辨識完立即刪除暫存圖檔
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDemoRecognition}
                  className="text-xs font-medium text-[var(--accent-deep)] hover:underline cursor-pointer"
                >
                  模擬辨識
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isRecognizing}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--surface-pure)] border border-[var(--outline-strong)] text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isRecognizing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
                  ) : (
                    <Camera className="w-3.5 h-3.5 text-[var(--accent)]" strokeWidth={1.6} />
                  )}
                  <span>{isRecognizing ? '辨識中...' : '拍照自動填表'}</span>
                </button>
              </div>
            </div>

            {aiMessage && (
              <div
                className={`flex items-start gap-1.5 text-xs ${
                  aiMessage.type === 'success'
                    ? 'text-[var(--success)]'
                    : aiMessage.type === 'error'
                    ? 'text-[var(--error)]'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                {aiMessage.type === 'success' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                )}
                <span>{aiMessage.text}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="sm:col-span-2 flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink)]">
                豆名 *
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：衣索比亞 古吉 罕貝拉"
                className="px-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink)]">
                烘焙商
              </span>
              <input
                type="text"
                value={roaster}
                onChange={(e) => setRoaster(e.target.value)}
                placeholder="例如：Simple Kaffa"
                className="px-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink)]">
                產國
              </span>
              <input
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="例如：衣索比亞"
                className="px-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink)]">
                產區 / 莊園
              </span>
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="例如：耶加雪菲"
                className="px-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink)]">
                品種
              </span>
              <input
                type="text"
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                placeholder="例如：Geisha / SL28"
                className="px-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
              />
            </label>

            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-[var(--ink)]">
                處理法
              </span>
              <EditorialSelect
                value={process}
                onChange={setProcess}
                options={PROCESS_METHODS.map((m) => ({ value: m, label: m }))}
                ariaLabel="處理法"
                size="sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-[var(--ink)]">
                焙度
              </span>
              <EditorialSelect
                value={roastLevel}
                onChange={(val) => setRoastLevel(val as RoastLevel)}
                options={ROAST_LEVELS.map((lvl) => ({ value: lvl, label: lvl }))}
                ariaLabel="焙度"
                size="sm"
              />
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink)]">
                烘焙日期
              </span>
              <input
                type="date"
                value={roastDate}
                onChange={(e) => setRoastDate(e.target.value)}
                className="px-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] font-mono-num text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink)]">
                總克數 (g)
              </span>
              <input
                type="number"
                min={10}
                value={weightGrams}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setWeightGrams(val);
                  if (!initialBean) setRemainingGrams(val);
                }}
                className="px-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] font-mono-num text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
              />
            </label>

            {initialBean ? (
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-[var(--ink)]">
                  剩餘克數 (g)
                </span>
                <input
                  type="number"
                  min={0}
                  max={weightGrams}
                  value={remainingGrams}
                  onChange={(e) => setRemainingGrams(Number(e.target.value))}
                  className="px-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] font-mono-num text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                />
              </label>
            ) : (
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-[var(--ink)]">
                  購入價格（選填）
                </span>
                <input
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="NT$"
                  className="px-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] font-mono-num text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                />
              </label>
            )}

            <label className="sm:col-span-2 flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink)]">
                官方風味（頓號或逗號分隔）
              </span>
              <input
                type="text"
                value={officialNotesText}
                onChange={(e) => setOfficialNotesText(e.target.value)}
                placeholder="例如：白桃、佛手柑、蜂蜜"
                className="px-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
              />
            </label>

            <div className="sm:col-span-2 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--ink)]">
                  豆袋顏色
                </span>
                <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                  {BAG_COLOR_PRESETS.find(
                    (c) => c.hex.toLowerCase() === bagColor.toLowerCase()
                  )?.name ?? bagColor.toUpperCase()}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {BAG_COLOR_PRESETS.map((preset) => {
                  const isSelected =
                    bagColor.toLowerCase() === preset.hex.toLowerCase();
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      title={preset.name}
                      aria-label={`選擇豆袋顏色：${preset.name}`}
                      onClick={() => setBagColor(preset.hex)}
                      className={`w-8 h-8 border transition-transform cursor-pointer ${
                        isSelected
                          ? 'border-2 border-[var(--ink)] scale-105 ring-2 ring-[var(--accent)] ring-offset-1'
                          : 'border-[var(--outline-strong)] hover:scale-105'
                      }`}
                      style={{ backgroundColor: preset.hex }}
                    />
                  );
                })}
                <label
                  title="自訂顏色"
                  className="inline-flex items-center gap-1.5 px-2.5 h-8 border border-[var(--outline-strong)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                >
                  <input
                    type="color"
                    value={bagColor}
                    onChange={(e) => setBagColor(e.target.value)}
                    aria-label="自訂豆袋顏色"
                    className="w-4 h-4 border-0 p-0 bg-transparent cursor-pointer"
                  />
                  <span>自訂</span>
                </label>
              </div>
            </div>

            <label className="sm:col-span-2 flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink)]">
                備註 / 養豆建議
              </span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="例如：建議養豆 10 天後開喝、水溫 91 度"
                className="px-3 py-2 bg-[var(--surface)] border border-[var(--outline-strong)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
              />
            </label>
          </div>

          <footer className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--outline)]">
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
              {initialBean ? '儲存修改' : '儲存咖啡豆'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
};
