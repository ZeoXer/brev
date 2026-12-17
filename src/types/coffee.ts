export type RoastLevel = '極淺焙' | '淺焙' | '淺中焙' | '中焙' | '中深焙' | '深焙';

export type ProcessMethod =
  | '水洗'
  | '日曬'
  | '蜜處理'
  | '厭氧發酵'
  | '特殊處理'
  | '濕刨法';

export interface CoffeeBean {
  id: string;
  name: string;
  roaster: string;
  origin: string;
  region?: string;
  variety?: string;
  process: ProcessMethod | string;
  roastLevel: RoastLevel;
  roastDate: string; // YYYY-MM-DD
  weightGrams: number;
  remainingGrams: number;
  price?: number;
  officialNotes: string[];
  bagColor?: string;
  imageDataUrl?: string;
  archived: boolean;
  notes?: string;
  createdAt: string;
}

export type GrinderScaleType = 'clicks' | 'decimal' | 'half';

export interface EquipmentItem {
  id: string;
  type: 'grinder' | 'dripper';
  name: string;
  brand?: string;
  scaleType?: GrinderScaleType;
  notes?: string;
}

export type PourAction =
  | '悶蒸'
  | '中心注水'
  | '繞圈注水'
  | '大水攪拌'
  | '收尾注水';

export interface PourStep {
  id: string;
  timeSeconds: number; // start timestamp in seconds
  targetWaterGrams: number; // cumulative water weight in grams/ml
  action: PourAction;
  note?: string;
}

export interface RecipeTemplate {
  id: string;
  name: string;
  description: string;
  dripperName?: string;
  coffeeGrams: number;
  totalWaterGrams: number;
  waterTempC: number;
  totalTimeSeconds: number;
  steps: PourStep[];
  isBuiltIn?: boolean;
}

export interface TastingRatings {
  acidity: number; // 1-5 酸度
  sweetness: number; // 1-5 甜度
  body: number; // 1-5 口感/醇厚度
  bitterness: number; // 1-5 苦度
  aftertaste: number; // 1-5 尾韻
  balance: number; // 1-5 平衡度
}

export interface BrewLog {
  id: string;
  beanId: string;
  brewedAt: string; // ISO string
  grinderId?: string;
  grinderName: string;
  grindSetting: string;
  dripperId?: string;
  dripperName: string;
  filterPaper?: string;
  coffeeGrams: number;
  totalWaterGrams: number;
  waterTempC: number;
  totalTimeSeconds: number;
  steps: PourStep[];
  flavors: string[];
  ratings: TastingRatings;
  overallScore: number; // 1.0 - 5.0 (step 0.5)
  notes: string;
  photoDataUrl?: string;
  templateUsed?: string;
}

export type AiMode = 'local-bridge' | 'gemini-api';
export type LocalAiProvider = 'claude' | 'gemini' | 'codex' | 'auto';

export interface AppSettings {
  aiMode: AiMode;
  localAiProvider: LocalAiProvider;
  localBridgeUrl: string;
  geminiApiKey: string;
  geminiModel: string;
}

export interface CoffeeStoreData {
  version: number;
  beans: CoffeeBean[];
  brews: BrewLog[];
  templates: RecipeTemplate[];
  equipment: EquipmentItem[];
  settings: AppSettings;
}

export type AppTab = 'beans' | 'new-brew' | 'templates';
