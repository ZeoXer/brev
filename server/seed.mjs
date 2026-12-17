export const DEFAULT_SETTINGS = {
  aiMode: 'local-bridge',
  localAiProvider: 'claude',
  localBridgeUrl: 'http://127.0.0.1:47821',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
};

export const DEFAULT_EQUIPMENT = [
  {
    id: 'eq-grinder-c40',
    type: 'grinder',
    name: 'Comandante C40 MK4',
    scaleType: 'clicks',
    notes: '手沖主力，常見刻度 22–28 格',
  },
  {
    id: 'eq-grinder-zp6',
    type: 'grinder',
    name: '1Zpresso ZP6 Special',
    scaleType: 'decimal',
    notes: '乾淨明亮，常見刻度 4.5–5.5',
  },
  {
    id: 'eq-dripper-v60',
    type: 'dripper',
    name: 'Hario V60 01 樹脂',
    notes: '錐形肋骨，流速快、層次分明',
  },
  {
    id: 'eq-dripper-origami',
    type: 'dripper',
    name: 'Origami 摺紙濾杯 S',
    notes: '可搭錐形或蛋糕濾紙',
  },
  {
    id: 'eq-dripper-kalita',
    type: 'dripper',
    name: 'Kalita Wave 155',
    notes: '平底三孔，甜感圓潤穩定',
  },
];

export const DEFAULT_TEMPLATES = [
  {
    id: 'tpl-classic-3pour',
    name: '經典三段式手沖',
    description: '平衡乾淨、適合淺焙至中淺焙單品，粉水比 1:16',
    dripperName: 'Hario V60 01 樹脂',
    coffeeGrams: 15,
    totalWaterGrams: 240,
    waterTempC: 92,
    totalTimeSeconds: 140,
    isBuiltIn: true,
    steps: [
      { id: 's1', timeSeconds: 0, targetWaterGrams: 40, action: '悶蒸', note: '均勻浸濕粉層 35 秒' },
      { id: 's2', timeSeconds: 35, targetWaterGrams: 140, action: '繞圈注水', note: '穩定小水流由內而外' },
      { id: 's3', timeSeconds: 80, targetWaterGrams: 240, action: '中心注水', note: '柔水拉高甜感' },
    ],
  },
  {
    id: 'tpl-46-method',
    name: '粕谷哲 4:6 沖煮法',
    description: '前 40% 決定酸甜，後 60% 決定濃度，研磨度建議偏粗',
    dripperName: 'Hario V60 01 樹脂',
    coffeeGrams: 15,
    totalWaterGrams: 225,
    waterTempC: 90,
    totalTimeSeconds: 185,
    isBuiltIn: true,
    steps: [
      { id: 's1', timeSeconds: 0, targetWaterGrams: 45, action: '悶蒸', note: '第一段（決定甜酸平衡）' },
      { id: 's2', timeSeconds: 45, targetWaterGrams: 90, action: '繞圈注水', note: '第二段（完成前 40%）' },
      { id: 's3', timeSeconds: 90, targetWaterGrams: 135, action: '繞圈注水', note: '第三段（調整濃度）' },
      { id: 's4', timeSeconds: 125, targetWaterGrams: 180, action: '繞圈注水', note: '第四段' },
      { id: 's5', timeSeconds: 155, targetWaterGrams: 225, action: '收尾注水', note: '第五段收尾' },
    ],
  },
  {
    id: 'tpl-hoffmann-1cup',
    name: 'Hoffmann 一人份五段式',
    description: '高萃取率、甜感與明亮感兼具，適合淺焙水洗豆',
    dripperName: 'Hario V60 01 樹脂',
    coffeeGrams: 15,
    totalWaterGrams: 250,
    waterTempC: 94,
    totalTimeSeconds: 180,
    isBuiltIn: true,
    steps: [
      { id: 's1', timeSeconds: 0, targetWaterGrams: 50, action: '悶蒸', note: '輕搖濾杯讓粉層均勻受水' },
      { id: 's2', timeSeconds: 45, targetWaterGrams: 100, action: '繞圈注水', note: '15 秒內注滿至 100g' },
      { id: 's3', timeSeconds: 70, targetWaterGrams: 150, action: '繞圈注水', note: '維持高水位保溫' },
      { id: 's4', timeSeconds: 95, targetWaterGrams: 200, action: '繞圈注水', note: '穩定水流' },
      { id: 's5', timeSeconds: 120, targetWaterGrams: 250, action: '收尾注水', note: '注完後輕輕搖晃整平粉床' },
    ],
  },
];

export function buildSeedBeansAndBrews() {
  const daysAgo = (days) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().slice(0, 10);
  };
  const isoDaysAgo = (days, hour = 9) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(hour, 15, 0, 0);
    return d.toISOString();
  };

  const beans = [
    {
      id: 'bean-ethiopia-worka',
      name: '衣索比亞 耶加雪菲 沃卡村 G1',
      roaster: 'Simple Kaffa 興波咖啡',
      origin: '衣索比亞',
      region: '耶加雪菲 沃卡村',
      variety: 'Heirloom 原生種',
      process: '水洗',
      roastLevel: '淺焙',
      roastDate: daysAgo(12),
      weightGrams: 227,
      remainingGrams: 182,
      price: 520,
      officialNotes: ['茉莉花', '佛手柑', '白桃', '蜂蜜'],
      archived: false,
      notes: '建議養豆 7 天以上，水溫 92°C 表現最乾淨。',
      createdAt: isoDaysAgo(11),
    },
    {
      id: 'bean-colombia-pink-bourbon',
      name: '哥倫比亞 粉紅波旁 厭氧日曬',
      roaster: 'Fika Fika Cafe',
      origin: '哥倫比亞',
      region: '薇拉產區 Huila',
      variety: 'Pink Bourbon',
      process: '厭氧發酵',
      roastLevel: '淺中焙',
      roastDate: daysAgo(9),
      weightGrams: 200,
      remainingGrams: 170,
      price: 580,
      officialNotes: ['草莓', '百香果', '紅酒', '黑糖'],
      archived: false,
      notes: '降溫到 89°C 沖比較不會過萃出雜味。',
      createdAt: isoDaysAgo(8),
    },
    {
      id: 'bean-kenya-nyeri',
      name: '肯亞 涅里 AA 雙重水洗',
      roaster: 'Rufous Coffee',
      origin: '肯亞',
      region: '涅里 Nyeri',
      variety: 'SL28 / SL34',
      process: '水洗',
      roastLevel: '淺中焙',
      roastDate: daysAgo(28),
      weightGrams: 227,
      remainingGrams: 0,
      price: 480,
      officialNotes: ['葡萄柚', '黑莓', '烏龍茶', '蔗糖'],
      archived: true,
      notes: '已喝完，非常耐喝的一支肯亞。',
      createdAt: isoDaysAgo(27),
    },
  ];

  const brews = [
    {
      id: 'brew-demo-1',
      beanId: 'bean-ethiopia-worka',
      brewedAt: isoDaysAgo(8, 9),
      grinderName: 'Comandante C40 MK4',
      grindSetting: '24 格',
      dripperName: 'Hario V60 01 樹脂',
      coffeeGrams: 15,
      totalWaterGrams: 240,
      waterTempC: 92,
      totalTimeSeconds: 132,
      steps: [
        { id: 'b1s1', timeSeconds: 0, targetWaterGrams: 40, action: '悶蒸' },
        { id: 'b1s2', timeSeconds: 35, targetWaterGrams: 140, action: '繞圈注水' },
        { id: 'b1s3', timeSeconds: 80, targetWaterGrams: 240, action: '中心注水' },
      ],
      flavors: ['檸檬', '茉莉花', '紅茶'],
      ratings: { acidity: 4, sweetness: 3, body: 3, bitterness: 2, aftertaste: 3, balance: 3 },
      overallScore: 3.5,
      notes: '養豆第 4 天，花香已出來但甜感還沒完全展開，尾韻稍微短一點。',
      templateUsed: '經典三段式手沖',
    },
    {
      id: 'brew-demo-2',
      beanId: 'bean-ethiopia-worka',
      brewedAt: isoDaysAgo(4, 10),
      grinderName: 'Comandante C40 MK4',
      grindSetting: '23 格',
      dripperName: 'Hario V60 01 樹脂',
      coffeeGrams: 15,
      totalWaterGrams: 240,
      waterTempC: 93,
      totalTimeSeconds: 142,
      steps: [
        { id: 'b2s1', timeSeconds: 0, targetWaterGrams: 45, action: '悶蒸' },
        { id: 'b2s2', timeSeconds: 40, targetWaterGrams: 145, action: '繞圈注水' },
        { id: 'b2s3', timeSeconds: 85, targetWaterGrams: 240, action: '中心注水' },
      ],
      flavors: ['佛手柑', '白桃', '茉莉花', '蜂蜜'],
      ratings: { acidity: 4, sweetness: 5, body: 4, bitterness: 1, aftertaste: 4, balance: 5 },
      overallScore: 4.5,
      notes: '調細一格、水溫加 1 度，白桃甜感跟蜂蜜尾韻整個跳出來！降溫後更甜。',
      templateUsed: '經典三段式手沖',
    },
    {
      id: 'brew-demo-3',
      beanId: 'bean-ethiopia-worka',
      brewedAt: isoDaysAgo(1, 8),
      grinderName: '1Zpresso ZP6 Special',
      grindSetting: '5.0',
      dripperName: 'Origami 摺紙濾杯 S',
      coffeeGrams: 15,
      totalWaterGrams: 245,
      waterTempC: 92,
      totalTimeSeconds: 148,
      steps: [
        { id: 'b3s1', timeSeconds: 0, targetWaterGrams: 45, action: '悶蒸' },
        { id: 'b3s2', timeSeconds: 40, targetWaterGrams: 150, action: '繞圈注水' },
        { id: 'b3s3', timeSeconds: 90, targetWaterGrams: 245, action: '中心注水' },
      ],
      flavors: ['白桃', '茉莉花', '蜂蜜', '伯爵茶'],
      ratings: { acidity: 4, sweetness: 5, body: 4, bitterness: 1, aftertaste: 5, balance: 5 },
      overallScore: 5.0,
      notes: '目前最好喝的一杯！ZP6 配摺紙濾杯，茶感乾淨到像現泡伯爵白桃茶，甜感飽滿。',
      templateUsed: '經典三段式手沖',
    },
    {
      id: 'brew-demo-4',
      beanId: 'bean-colombia-pink-bourbon',
      brewedAt: isoDaysAgo(2, 14),
      grinderName: 'Comandante C40 MK4',
      grindSetting: '26 格',
      dripperName: 'Hario V60 01 樹脂',
      coffeeGrams: 15,
      totalWaterGrams: 225,
      waterTempC: 89,
      totalTimeSeconds: 185,
      steps: [
        { id: 'b4s1', timeSeconds: 0, targetWaterGrams: 45, action: '悶蒸' },
        { id: 'b4s2', timeSeconds: 45, targetWaterGrams: 90, action: '繞圈注水' },
        { id: 'b4s3', timeSeconds: 90, targetWaterGrams: 135, action: '繞圈注水' },
        { id: 'b4s4', timeSeconds: 125, targetWaterGrams: 180, action: '繞圈注水' },
        { id: 'b4s5', timeSeconds: 155, targetWaterGrams: 225, action: '收尾注水' },
      ],
      flavors: ['草莓', '百香果', '紅酒', '黑糖'],
      ratings: { acidity: 4, sweetness: 5, body: 4, bitterness: 2, aftertaste: 4, balance: 4 },
      overallScore: 4.5,
      notes: '用 89 度降溫沖厭氧豆非常對味，草莓果醬跟百香果香氣明顯，不會過於發酵刺鼻。',
      templateUsed: '粕谷哲 4:6 沖煮法',
    },
  ];

  return { beans, brews };
}
