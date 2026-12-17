import {
  CoffeeBean,
  LocalAiProvider,
  ProcessMethod,
  RoastLevel,
} from '../types/coffee';

export interface LocalBridgeHealth {
  online: boolean;
  source: 'bridge' | 'server' | 'offline';
  platform?: string;
  providers: {
    claude: boolean;
    gemini: boolean;
    codex: boolean;
    recommended: LocalAiProvider | null;
  };
}

export interface RecognizedBeanFields {
  name?: string;
  roaster?: string;
  origin?: string;
  region?: string;
  variety?: string;
  process?: ProcessMethod | string;
  roastLevel?: RoastLevel;
  roastDate?: string;
  weightGrams?: number;
  officialNotes?: string[];
}

export async function compressImageToDataUrl(
  file: File,
  maxWidth = 900,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('無法讀取圖片檔案'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('圖片格式解析失敗'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export async function recognizeBeanWithGemini(
  imageDataUrl: string,
  apiKey: string,
  model = 'gemini-2.5-flash'
): Promise<RecognizedBeanFields> {
  const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    throw new Error('圖片格式不正確');
  }
  const mimeType = match[1];
  const base64Data = match[2];

  const prompt = `你是一位精品咖啡師。請辨識這張咖啡豆包裝照片上的文字資訊，並以純 JSON 格式回傳（不要包含 markdown 程式碼區塊）。
欄位格式如下，若包裝上沒有該資訊請省略或留空：
{
  "name": "完整豆名（繁體中文優先，可保留英文原名）",
  "roaster": "烘焙商 / 咖啡廳名稱",
  "origin": "產國（例如：衣索比亞、哥倫比亞、肯亞、巴拿馬）",
  "region": "產區或莊園",
  "variety": "品種（例如：Geisha, Bourbon, SL28）",
  "process": "處理法，請盡量對應：水洗、日曬、蜜處理、厭氧發酵、特殊處理、濕刨法",
  "roastLevel": "烘焙度，請對應其中之一：極淺焙、淺焙、淺中焙、中焙、中深焙、深焙",
  "roastDate": "烘豆日期 YYYY-MM-DD（如果有印日期）",
  "weightGrams": 數字（例如 227 或 200）,
  "officialNotes": ["風味關鍵字1", "風味關鍵字2"]
}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: base64Data,
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API 錯誤 (${res.status}): ${errText.slice(0, 180)}`);
  }

  const payload = await res.json();
  const rawText: string | undefined =
    payload?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!rawText) {
    throw new Error('模型未回傳辨識結果');
  }

  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  return JSON.parse(cleaned) as RecognizedBeanFields;
}

export async function checkLocalAiBridge(
  bridgeUrl = 'http://127.0.0.1:47821'
): Promise<LocalBridgeHealth> {
  const cleanUrl = bridgeUrl.replace(/\/+$/, '');
  try {
    const res = await fetch(`${cleanUrl}/health`, {
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.ok && json?.providers) {
        return {
          online: true,
          source: 'bridge',
          platform: json.platform,
          providers: json.providers,
        };
      }
    }
  } catch {
    // fall through to same-origin server check (for native Windows/macOS runs)
  }

  try {
    const res = await fetch('/api/health', {
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.localProviders?.recommended) {
        return {
          online: true,
          source: 'server',
          providers: json.localProviders,
        };
      }
    }
  } catch {
    // ignore
  }

  return {
    online: false,
    source: 'offline',
    providers: { claude: false, gemini: false, codex: false, recommended: null },
  };
}

export async function recognizeBeanWithLocalBridge(
  imageDataUrl: string,
  bridgeUrl = 'http://127.0.0.1:47821',
  provider: LocalAiProvider = 'claude'
): Promise<{ provider: string; fields: RecognizedBeanFields }> {
  const cleanUrl = bridgeUrl.replace(/\/+$/, '');
  const endpoints = [`${cleanUrl}/recognize-bean`, '/api/ai/recognize-bean'];

  let lastError = '無法連線到本機 AI 橋接服務，請先執行 npm run bridge';

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl, provider }),
      });
      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload?.ok && payload?.fields) {
        return {
          provider: payload.provider || provider,
          fields: payload.fields as RecognizedBeanFields,
        };
      }
      if (payload?.error) {
        lastError = payload.error;
        // If the bridge itself responded with a real CLI error, don't mask it
        if (endpoint.startsWith(cleanUrl)) {
          throw new Error(payload.error);
        }
      }
    } catch (err) {
      if (err instanceof Error && err.message === lastError) {
        throw err;
      }
      // try next endpoint
    }
  }

  throw new Error(lastError);
}

export function getDemoRecognizedBean(): RecognizedBeanFields {
  const today = new Date();
  today.setDate(today.getDate() - 5);
  return {
    name: '巴拿馬 翡翠莊園 綠標藝伎',
    roaster: 'Brev Roasters（模擬辨識）',
    origin: '巴拿馬',
    region: '波奎特 Boquete',
    variety: 'Geisha 藝伎',
    process: '水洗',
    roastLevel: '淺焙',
    roastDate: today.toISOString().slice(0, 10),
    weightGrams: 100,
    officialNotes: ['茉莉花', '佛手柑', '白桃', '蜂蜜'],
  };
}

export function formatDaysSinceRoast(roastDate: string, referenceDate?: string): number | null {
  if (!roastDate) return null;
  const roast = new Date(roastDate + 'T00:00:00');
  if (Number.isNaN(roast.getTime())) return null;
  const ref = referenceDate ? new Date(referenceDate) : new Date();
  const diffMs = ref.getTime() - roast.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function getBeanById(beans: CoffeeBean[], id: string): CoffeeBean | undefined {
  return beans.find((b) => b.id === id);
}
