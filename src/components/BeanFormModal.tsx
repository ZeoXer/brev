import React, { useMemo, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { parseDate } from '@internationalized/date';
import {
  Alert,
  Button,
  Calendar,
  ColorArea,
  ColorPicker,
  ColorSlider,
  ColorSwatch,
  ColorSwatchPicker,
  DateField,
  DatePicker,
  Input,
  Label,
  Modal,
  Spinner,
  TextArea,
  TextField,
  parseColor,
} from '@heroui/react';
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
import { EditorialNumberStepper, EditorialSelect } from './EditorialControls';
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

  const parsedRoastDate = useMemo(() => {
    if (!roastDate) return null;
    try {
      return parseDate(roastDate.slice(0, 10));
    } catch {
      return null;
    }
  }, [roastDate]);

  const parsedBagColor = useMemo(() => {
    try {
      return parseColor(bagColor);
    } catch {
      return parseColor('#D8D2C5');
    }
  }, [bagColor]);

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
            <Modal.Heading>
              {initialBean ? '編輯咖啡豆' : '新增咖啡豆'}
            </Modal.Heading>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              建立豆袋檔案，或透過 AI 辨識豆袋標籤。
            </p>
          </Modal.Header>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col min-h-0 flex-1 overflow-hidden"
          >
            <Modal.Body className="flex flex-col gap-4 px-2 pt-1.5 pb-2">
              {/* AI Photo Auto-Fill Strip */}
              <div className="p-3.5 rounded-2xl border border-[var(--outline)] bg-[var(--surface)] flex flex-col gap-2.5">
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
                    <Button
                      size="sm"
                      variant="ghost"
                      onPress={handleDemoRecognition}
                    >
                      模擬辨識
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      isDisabled={isRecognizing}
                      onPress={() => fileInputRef.current?.click()}
                    >
                      {isRecognizing ? (
                        <Spinner size="sm" />
                      ) : (
                        <Camera className="w-3.5 h-3.5 text-[var(--accent)]" strokeWidth={1.75} />
                      )}
                      <span>{isRecognizing ? '辨識中...' : '拍照自動填表'}</span>
                    </Button>
                  </div>
                </div>

                {aiMessage && (
                  <Alert
                    status={
                      aiMessage.type === 'success'
                        ? 'success'
                        : aiMessage.type === 'error'
                        ? 'danger'
                        : 'accent'
                    }
                  >
                    <Alert.Indicator />
                    <Alert.Content>
                      <Alert.Description className="text-xs">
                        {aiMessage.text}
                      </Alert.Description>
                    </Alert.Content>
                  </Alert>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <TextField
                  isRequired
                  name="bean-name"
                  value={name}
                  onChange={setName}
                  fullWidth
                  className="sm:col-span-2"
                >
                  <Label>豆名</Label>
                  <Input placeholder="例如：衣索比亞 古吉 罕貝拉" />
                </TextField>

                <TextField
                  name="bean-roaster"
                  value={roaster}
                  onChange={setRoaster}
                  fullWidth
                >
                  <Label>烘焙商</Label>
                  <Input placeholder="例如：Simple Kaffa" />
                </TextField>

                <TextField
                  name="bean-origin"
                  value={origin}
                  onChange={setOrigin}
                  fullWidth
                >
                  <Label>產國</Label>
                  <Input placeholder="例如：衣索比亞" />
                </TextField>

                <TextField
                  name="bean-region"
                  value={region}
                  onChange={setRegion}
                  fullWidth
                >
                  <Label>產區 / 莊園</Label>
                  <Input placeholder="例如：耶加雪菲" />
                </TextField>

                <TextField
                  name="bean-variety"
                  value={variety}
                  onChange={setVariety}
                  fullWidth
                >
                  <Label>品種</Label>
                  <Input placeholder="例如：Geisha / SL28" />
                </TextField>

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

            <DatePicker
              name="bean-roast-date"
              value={parsedRoastDate}
              onChange={(val) => setRoastDate(val ? val.toString() : '')}
              className="w-full"
            >
              <Label>烘焙日期</Label>
              <DateField.Group fullWidth>
                <DateField.Input>
                  {(segment) => <DateField.Segment segment={segment} />}
                </DateField.Input>
                <DateField.Suffix>
                  <DatePicker.Trigger>
                    <DatePicker.TriggerIndicator />
                  </DatePicker.Trigger>
                </DateField.Suffix>
              </DateField.Group>
              <DatePicker.Popover>
                <Calendar aria-label="選擇烘焙日期">
                  <Calendar.Header>
                    <Calendar.YearPickerTrigger>
                      <Calendar.YearPickerTriggerHeading />
                      <Calendar.YearPickerTriggerIndicator />
                    </Calendar.YearPickerTrigger>
                    <Calendar.NavButton slot="previous" />
                    <Calendar.NavButton slot="next" />
                  </Calendar.Header>
                  <Calendar.Grid>
                    <Calendar.GridHeader>
                      {(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}
                    </Calendar.GridHeader>
                    <Calendar.GridBody>
                      {(date) => <Calendar.Cell date={date} />}
                    </Calendar.GridBody>
                  </Calendar.Grid>
                  <Calendar.YearPickerGrid>
                    <Calendar.YearPickerGridBody>
                      {({ year }) => <Calendar.YearPickerCell year={year} />}
                    </Calendar.YearPickerGridBody>
                  </Calendar.YearPickerGrid>
                </Calendar>
              </DatePicker.Popover>
            </DatePicker>

            <TextField
              name="bean-official-notes"
              value={officialNotesText}
              onChange={setOfficialNotesText}
              fullWidth
            >
              <Label>官方風味（頓號或逗號分隔）</Label>
              <Input placeholder="例如：白桃、佛手柑、蜂蜜" />
            </TextField>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[var(--ink)]">
                總克數 (g)
              </span>
              <EditorialNumberStepper
                value={weightGrams}
                onChange={(val) => {
                  setWeightGrams(val);
                  if (!initialBean) {
                    setRemainingGrams(val);
                  } else if (remainingGrams > val) {
                    setRemainingGrams(val);
                  }
                }}
                min={10}
                max={2000}
                sliderMax={1000}
                step={1}
                unit="g"
                ariaLabel="總克數"
                size="sm"
                fullWidth
              />
              <div className="flex flex-wrap gap-1.5">
                {[100, 200, 227, 454].map((preset) => (
                  <Button
                    key={preset}
                    size="sm"
                    variant={weightGrams === preset ? 'primary' : 'secondary'}
                    onPress={() => {
                      setWeightGrams(preset);
                      if (!initialBean) {
                        setRemainingGrams(preset);
                      } else if (remainingGrams > preset) {
                        setRemainingGrams(preset);
                      }
                    }}
                    className="h-7 min-w-0 px-2.5 font-mono-num text-xs"
                  >
                    {preset}g
                  </Button>
                ))}
              </div>
            </div>

            {initialBean ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[var(--ink)]">
                  剩餘克數 (g)
                </span>
                <EditorialNumberStepper
                  value={remainingGrams}
                  onChange={setRemainingGrams}
                  min={0}
                  max={weightGrams}
                  step={1}
                  unit="g"
                  ariaLabel="剩餘克數"
                  size="sm"
                  fullWidth
                />
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: '0g', value: 0 },
                    { label: '半袋', value: Math.round(weightGrams / 2) },
                    { label: '滿袋', value: weightGrams },
                  ].map((preset) => (
                    <Button
                      key={preset.label}
                      size="sm"
                      variant={
                        remainingGrams === preset.value ? 'primary' : 'secondary'
                      }
                      onPress={() => setRemainingGrams(preset.value)}
                      className="h-7 min-w-0 px-2.5 font-mono-num text-xs"
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[var(--ink)]">
                  購入價格（選填）
                </span>
                <EditorialNumberStepper
                  value={price ? Number(price) : 0}
                  onChange={(val) => setPrice(val > 0 ? String(val) : '')}
                  min={0}
                  max={5000}
                  sliderMax={2000}
                  step={1}
                  formatValue={(val) => (val > 0 ? `NT$ ${val}` : '未填')}
                  ariaLabel="購入價格"
                  size="sm"
                  fullWidth
                />
                <div className="flex flex-wrap gap-1.5">
                  {[0, 350, 450, 600, 800].map((preset) => {
                    const currentPrice = price ? Number(price) : 0;
                    return (
                      <Button
                        key={preset}
                        size="sm"
                        variant={
                          currentPrice === preset ? 'primary' : 'secondary'
                        }
                        onPress={() =>
                          setPrice(preset > 0 ? String(preset) : '')
                        }
                        className="h-7 min-w-0 px-2.5 font-mono-num text-xs"
                      >
                        {preset === 0 ? '未填' : `$${preset}`}
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}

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
              <div className="flex flex-wrap items-center gap-2.5">
                <ColorSwatchPicker
                  aria-label="選擇預設豆袋顏色"
                  variant="circle"
                  size="md"
                  value={parsedBagColor}
                  onChange={(nextColor) =>
                    setBagColor(nextColor.toString('hex'))
                  }
                >
                  {BAG_COLOR_PRESETS.map((preset) => (
                    <ColorSwatchPicker.Item
                      key={preset.hex}
                      color={preset.hex}
                    >
                      <ColorSwatchPicker.Swatch />
                      <ColorSwatchPicker.Indicator />
                    </ColorSwatchPicker.Item>
                  ))}
                </ColorSwatchPicker>

                <ColorPicker
                  value={parsedBagColor}
                  onChange={(nextColor) =>
                    setBagColor(nextColor.toString('hex'))
                  }
                >
                  <ColorPicker.Trigger className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--outline)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer">
                    <ColorSwatch size="xs" />
                    <span>自訂顏色</span>
                  </ColorPicker.Trigger>
                  <ColorPicker.Popover className="p-3 flex flex-col gap-3 w-60">
                    <ColorArea
                      aria-label="色彩區域"
                      className="max-w-full"
                      colorSpace="hsb"
                      xChannel="saturation"
                      yChannel="brightness"
                    >
                      <ColorArea.Thumb />
                    </ColorArea>
                    <ColorSlider
                      channel="hue"
                      className="gap-1 px-1"
                      colorSpace="hsb"
                    >
                      <Label>色相</Label>
                      <ColorSlider.Output className="text-[var(--ink-muted)]" />
                      <ColorSlider.Track>
                        <ColorSlider.Thumb />
                      </ColorSlider.Track>
                    </ColorSlider>
                  </ColorPicker.Popover>
                </ColorPicker>
              </div>
            </div>

            <TextField
              name="bean-notes"
              value={notes}
              onChange={setNotes}
              fullWidth
              className="sm:col-span-2"
            >
              <Label>備註 / 養豆建議</Label>
              <TextArea
                rows={2}
                placeholder="例如：建議養豆 10 天後開喝、水溫 91 度"
              />
            </TextField>
          </div>
            </Modal.Body>

            <Modal.Footer>
              <Button variant="tertiary" onPress={onClose}>
                取消
              </Button>
              <Button type="submit" variant="primary">
                {initialBean ? '儲存修改' : '儲存咖啡豆'}
              </Button>
            </Modal.Footer>
          </form>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
};
