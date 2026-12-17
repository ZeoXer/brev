export interface FlavorCategory {
  id: string;
  label: string;
  color: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  subcategories: {
    group: string;
    flavors: string[];
  }[];
}

export const FLAVOR_WHEEL: FlavorCategory[] = [
  {
    id: 'fruity',
    label: '果香',
    color: '#D95D39',
    bgClass: 'bg-orange-50',
    borderClass: 'border-orange-200',
    textClass: 'text-orange-800',
    subcategories: [
      { group: '柑橘類', flavors: ['檸檬', '萊姆', '葡萄柚', '柳橙', '佛手柑', '柚子'] },
      { group: '莓果類', flavors: ['藍莓', '草莓', '覆盆子', '黑莓', '蔓越莓'] },
      { group: '核果與熱帶', flavors: ['白桃', '杏桃', '芒果', '百香果', '鳳梨', '荔枝'] },
      { group: '其他水果', flavors: ['紅蘋果', '青蘋果', '葡萄', '無花果', '葡萄乾'] },
    ],
  },
  {
    id: 'floral',
    label: '花香',
    color: '#C86D8F',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
    textClass: 'text-rose-800',
    subcategories: [
      { group: '白花與花束', flavors: ['茉莉花', '橙花', '洋甘菊', '野薑花', '玫瑰', '薰衣草', '桂花'] },
    ],
  },
  {
    id: 'sweet',
    label: '甜感',
    color: '#C78A2E',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    textClass: 'text-amber-900',
    subcategories: [
      { group: '焦糖與糖類', flavors: ['焦糖', '黑糖', '蜂蜜', '楓糖漿', '太妃糖', '蔗糖', '香草'] },
    ],
  },
  {
    id: 'nutty-cocoa',
    label: '堅果可可',
    color: '#7A4E36',
    bgClass: 'bg-stone-100',
    borderClass: 'border-stone-300',
    textClass: 'text-stone-800',
    subcategories: [
      { group: '可可與巧克力', flavors: ['黑巧克力', '牛奶巧克力', '可可粉', '摩卡'] },
      { group: '堅果', flavors: ['榛果', '杏仁', '核桃', '花生', '烤腰果'] },
    ],
  },
  {
    id: 'tea-herbal',
    label: '茶感草本',
    color: '#52795A',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    textClass: 'text-emerald-900',
    subcategories: [
      { group: '茶香', flavors: ['伯爵茶', '烏龍茶', '紅茶', '綠茶', '洛神花茶'] },
      { group: '草本', flavors: ['薄荷', '檸檬草', '鼠尾草'] },
    ],
  },
  {
    id: 'spices',
    label: '香料酒香',
    color: '#9A463D',
    bgClass: 'bg-red-50',
    borderClass: 'border-red-200',
    textClass: 'text-red-900',
    subcategories: [
      { group: '香料', flavors: ['肉桂', '丁香', '肉豆蔻', '黑胡椒', '小荳蔻'] },
      { group: '發酵酒香', flavors: ['紅酒', '蘭姆酒', '威士忌', '雪莉酒', '酒釀'] },
    ],
  },
  {
    id: 'roasted',
    label: '烘焙奶油',
    color: '#5C4B42',
    bgClass: 'bg-neutral-100',
    borderClass: 'border-neutral-300',
    textClass: 'text-neutral-800',
    subcategories: [
      { group: '烘焙與口感', flavors: ['烤吐司', '麥芽', '奶油', '煙燻', '木質調', '雪松'] },
    ],
  },
];

export function findFlavorCategory(flavor: string): FlavorCategory | undefined {
  return FLAVOR_WHEEL.find((cat) =>
    cat.subcategories.some((sub) => sub.flavors.includes(flavor))
  );
}
