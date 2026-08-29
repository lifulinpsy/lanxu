// 专注时长推荐算法（#16）：根据当前精力预测推荐合适的专注时长
export interface FocusRecommendation {
  minutes: number;
  reason: string;
  suggestRest: boolean; // 精力过低时建议先休息
}

export function recommendFocusDuration(energy: number): FocusRecommendation {
  if (energy >= 70) {
    return { minutes: 50, reason: '当前精力较高，适合较长的深度专注', suggestRest: false };
  }
  if (energy >= 40) {
    return { minutes: 30, reason: '当前精力中等，建议 30 分钟左右的专注块', suggestRest: false };
  }
  return { minutes: 15, reason: '当前精力偏低，建议先短暂休息，或进行 15 分钟轻量专注', suggestRest: true };
}

export const FOCUS_PRESETS = [15, 25, 30, 45, 50, 60];