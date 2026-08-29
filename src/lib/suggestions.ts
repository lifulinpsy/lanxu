// AI 建议生成器：基于当前精力与待办任务，生成可执行的具体建议

import type { AISuggestion, EnergyForecast, Task } from '@/types/types';

export function generateSuggestion(forecast: EnergyForecast, tasks: Task[]): AISuggestion {
  const pending = tasks.filter((t) => t.status === 'todo' || t.status === 'in_progress');
  const energy = forecast.currentEnergy;

  if (pending.length === 0) {
    return {
      main: '今天还没有必须完成的事，要不要安排一次散步或休息？',
      alternative: '可以提前规划明天的任务',
    };
  }

  // 高精力：优先高负荷任务
  if (energy >= 70) {
    const heavy = pending
      .filter((t) => t.load_level >= 4)
      .sort((a, b) => priorityRank(b) - priorityRank(a));
    if (heavy.length > 0) {
      const task = heavy[0];
      return {
        main: `现在的状态比较适合做「${task.title}」，先完成 ${task.est_duration} 分钟？`,
        alternative: '也可以处理其他高优先级任务',
      };
    }
    const top = pending.sort((a, b) => priorityRank(b) - priorityRank(a))[0];
    return {
      main: `精力充足，建议优先推进「${top.title}」`,
      alternative: '状态好时适合处理需要专注的事情',
    };
  }

  // 中等精力：常规任务
  if (energy >= 40) {
    const light = pending
      .filter((t) => t.load_level <= 3)
      .sort((a, b) => priorityRank(b) - priorityRank(a));
    if (light.length > 0) {
      const task = light[0];
      return {
        main: `当前状态平稳，可以先做「${task.title}」`,
        alternative: '也可以处理一些沟通或整理类任务',
      };
    }
    const top = pending.sort((a, b) => priorityRank(b) - priorityRank(a))[0];
    return {
      main: `状态平稳，建议推进「${top.title}」，必要时拆小处理`,
    };
  }

  // 低精力：轻量任务或休息
  const easy = pending.filter((t) => t.load_level <= 2 && t.flexibility === 'flexible');
  if (easy.length > 0) {
    return {
      main: `状态偏低，建议先做轻量任务「${easy[0].title}」`,
      alternative: '也可以先休息一会儿再开始',
    };
  }

  // 低精力且只有重任务
  const heavy = pending.find((t) => t.load_level >= 4);
  if (heavy) {
    return {
      main: `状态偏低，但「${heavy.title}」负荷较高，建议先休息恢复再开始`,
      alternative: '或尝试将其拆分为更小的部分',
    };
  }

  return {
    main: `状态偏低，建议先安排一次短暂休息`,
    alternative: '恢复后再处理待办任务',
  };
}

function priorityRank(t: Task): number {
  return (t.priority === 'P1' ? 3 : t.priority === 'P2' ? 2 : 1) * 10 + t.load_level;
}

// 个人规律提示（基于历史样本的保守表达）
export function buildInsight(samples: number, text: string): string {
  if (samples < 3) return `${text}（还在学习中）`;
  return `${text}（样本 ${samples} 次）`;
}