// 日期与时间格式化工具（本地时区，避免 UTC 偏移）

export function formatHHMM(date: Date): string {
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

export function formatDateCN(date: Date): string {
  const week = ['日', '一', '二', '三', '四', '五', '六'];
  return `${date.getMonth() + 1}月${date.getDate()}日 周${week[date.getDay()]}`;
}

export function toLocalDateString(date: Date): string {
  return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 6) return '夜深了';
  if (h < 11) return '早上好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
}

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return '刚刚';
  if (min < 60) return `${min}分钟前`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour}小时前`;
  const day = Math.floor(hour / 24);
  return `${day}天前`;
}

export function moodLabel(mood: string | null): string {
  const map: Record<string, string> = {
    low: '低落',
    irritable: '烦躁',
    tense: '紧张',
    calm: '平静',
    relaxed: '轻松',
    happy: '开心',
    excited: '兴奋',
  };
  return mood ? map[mood] || mood : '说不上来';
}

export const MOOD_OPTIONS = [
  { key: 'low', label: '低落' },
  { key: 'irritable', label: '烦躁' },
  { key: 'tense', label: '紧张' },
  { key: 'calm', label: '平静' },
  { key: 'relaxed', label: '轻松' },
  { key: 'happy', label: '开心' },
  { key: 'excited', label: '兴奋' },
  { key: 'unknown', label: '说不上来' },
];

export const LOAD_TYPE_LABEL: Record<string, string> = {
  mental: '高认知',
  physical: '体力',
  social: '社交',
  mixed: '综合',
};

export const CATEGORY_LABEL: Record<string, string> = {
  sport: '运动',
  social: '社交',
  leisure: '休闲',
  rest: '休息',
  creative: '创作',
  other: '其他',
};

export const INTENSITY_LABEL: Record<string, string> = {
  relaxed: '轻松',
  moderate: '适中',
  full: '充实',
};

export const FLOW_LABEL: Record<string, string> = {
  light: '轻',
  medium: '中',
  heavy: '重',
};