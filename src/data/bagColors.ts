import { RoastLevel } from '../types/coffee';

export interface BagColorPreset {
  name: string;
  hex: string;
}

export const BAG_COLOR_PRESETS: BagColorPreset[] = [
  { name: '霧灰白', hex: '#D8DFE0' },
  { name: '象牙白', hex: '#EFECE4' },
  { name: '牛皮紙', hex: '#CFA97E' },
  { name: '鼠尾草綠', hex: '#9AB0A2' },
  { name: '森林綠', hex: '#2F5D46' },
  { name: '岩板藍', hex: '#6F8396' },
  { name: '陶土紅', hex: '#B86B52' },
  { name: '霧面炭黑', hex: '#3B3E42' },
];

export function getDefaultBagColor(roastLevel: RoastLevel): string {
  switch (roastLevel) {
    case '極淺焙':
      return '#EFECE4';
    case '淺焙':
    case '淺中焙':
      return '#D8DFE0';
    case '中焙':
      return '#CFA97E';
    case '中深焙':
    case '深焙':
      return '#3B3E42';
    default:
      return '#D8DFE0';
  }
}
