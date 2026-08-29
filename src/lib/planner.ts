// AI 重新规划引擎（规则驱动，可解释）
// 优化目标：最大化任务价值、减少精力不匹配、避免高负荷堆叠、尊重 Deadline、减少上下文切换

import type { EnergyForecast, ReplanChange, Task, TravelNode } from '@/types/types';

const priorityWeight = (p: Task['priority']): number => (p === 'P1' ? 3 : p === 'P2' ? 2 : 1);

// 在指定时刻的预测精力
function energyAt(forecast: EnergyForecast, date: Date): number {
  const target = date.getTime();
  let closest = forecast.curve[0];
  let minDiff = Number.POSITIVE_INFINITY;
  for (const point of forecast.curve) {
    const diff = Math.abs(point.time.getTime() - target);
    if (diff < minDiff) {
      minDiff = diff;
      closest = point;
    }
  }
  return closest.energy;
}

// 生成时间槽（从现在到睡眠窗口，每 30 分钟一个槽）
function generateSlots(forecast: EnergyForecast, now: Date): { start: Date; energy: number }[] {
  const slots: { start: Date; energy: number }[] = [];
  const stepMin = 30;
  const start = new Date(now);
  start.setMinutes(Math.ceil(start.getMinutes() / stepMin) * stepMin, 0, 0);
  const end = forecast.curve[forecast.curve.length - 1].time;
  for (let t = start.getTime(); t < end.getTime(); t += stepMin * 60000) {
    const date = new Date(t);
    slots.push({ start: date, energy: energyAt(forecast, date) });
  }
  return slots;
}

export interface ReplanResult {
  changes: ReplanChange[];
  newTasks: Task[];
}

export function replan(params: { tasks: Task[]; forecast: EnergyForecast; now?: Date }): ReplanResult {
  const now = params.now ?? new Date();
  const { tasks, forecast } = params;

  // 经期中阶段：触发高负荷任务避让（优先安排到今日精力相对最高的窗口）
  const inMenstrual = forecast.cycle?.phase === 'menstrual';

  // 仅处理未完成且未锁定的灵活任务
  const flexible = tasks.filter((t) => t.flexibility === 'flexible' && !t.locked && t.status !== 'done' && t.status !== 'skipped');
  const fixed = tasks.filter((t) => t.flexibility === 'fixed' || t.locked);

  const slots = generateSlots(forecast, now);

  // 已被固定任务占用的时间槽
  const occupied = new Set<number>();
  for (const f of fixed) {
    if (f.start_time) {
      const s = new Date(f.start_time).getTime();
      const e = new Date(f.end_time || f.start_time).getTime();
      for (let t = s; t < e; t += 30 * 60000) occupied.add(t);
    }
  }

  // 按价值排序：优先级高 + 负荷高优先匹配高精力窗口
  const sorted = [...flexible].sort((a, b) => priorityWeight(b.priority) * b.load_level - priorityWeight(a.priority) * a.load_level);

  const changes: ReplanChange[] = [];
  const newTasks: Task[] = [...fixed];
  const usedSlots = new Set<number>();

  for (const task of sorted) {
    const durationSlots = Math.max(1, Math.ceil(task.est_duration / 30));
    const needHighEnergy = task.load_level >= 4;

    // 寻找最佳连续槽
    let bestStart: Date | null = null;
    let bestScore = -1;

    for (let i = 0; i <= slots.length - durationSlots; i++) {
      const slotStart = slots[i].start.getTime();
      if (occupied.has(slotStart) || usedSlots.has(slotStart)) continue;

      // 检查连续槽可用
      let available = true;
      let energySum = 0;
      for (let j = 0; j < durationSlots; j++) {
        const key = slots[i + j].start.getTime();
        if (occupied.has(key) || usedSlots.has(key)) {
          available = false;
          break;
        }
        energySum += slots[i + j].energy;
      }
      if (!available) continue;

      const avgEnergy = energySum / durationSlots;
      // 评分：高负荷任务偏好高精力槽；经期中阶段加强偏好，集中安排到最佳窗口
      let score: number;
      if (needHighEnergy) {
        score = avgEnergy + (inMenstrual ? 6 : 0);
      } else {
        score = avgEnergy * 0.6 + 40; // 低负荷任务对精力要求宽松
      }

      if (score > bestScore) {
        bestScore = score;
        bestStart = slots[i].start;
      }
    }

    if (bestStart) {
      for (let j = 0; j < durationSlots; j++) {
        usedSlots.add(new Date(bestStart.getTime() + j * 30 * 60000).getTime());
      }
      const newEnd = new Date(bestStart.getTime() + task.est_duration * 60000);
      const oldTimeStr = task.start_time ? formatTime(new Date(task.start_time)) : '未安排';
      const newTimeStr = formatTime(bestStart);

      if (oldTimeStr !== newTimeStr) {
        const reason = generateReason(task, bestStart, forecast, inMenstrual);
        changes.push({
          taskId: task.id,
          title: task.title,
          oldTime: task.start_time,
          newTime: bestStart.toISOString(),
          reason,
        });
      }

      newTasks.push({
        ...task,
        start_time: bestStart.toISOString(),
        end_time: newEnd.toISOString(),
      });
    } else {
      newTasks.push(task);
    }
  }

  return { changes, newTasks };
}

function generateReason(task: Task, newStart: Date, forecast: EnergyForecast, inMenstrual: boolean): string {
  const energy = energyAt(forecast, newStart);
  if (task.load_level >= 4) {
    if (inMenstrual) return `经期中精力偏低，已将高负荷任务安排到今日精力相对较高的时段（${energy}分）`;
    if (energy >= 70) return `该时段预测精力充足（${energy}分），适合安排高负荷任务`;
    return `该时段精力相对较高（${energy}分），尽量优先完成`;
  }
  if (energy < 40) return `该时段精力偏低（${energy}分），安排了轻量任务`;
  return `该时段精力平稳（${energy}分），适合常规任务`;
}

function formatTime(date: Date): string {
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

// 任务拆分：高负荷任务拆为 15-45 分钟子任务
export function splitTask(task: Task): { title: string; est_duration: number }[] {
  const total = task.est_duration;
  const chunkSize = task.load_level >= 4 ? 30 : 45;
  const count = Math.max(1, Math.ceil(total / chunkSize));
  const per = Math.round(total / count);
  const parts: { title: string; est_duration: number }[] = [];
  for (let i = 0; i < count; i++) {
    parts.push({
      title: `${task.title}（第${i + 1}部分）`,
      est_duration: per,
    });
  }
  return parts;
}

// City Walk 节点生成：根据偏好、强度与总时长生成路线节点
export function buildTravelNodes(
  preferences: string[],
  intensity: 'relaxed' | 'moderate' | 'full',
  totalMinutes: number,
): Partial<TravelNode>[] {
  const pool: Record<string, string[]> = {
    拍照: ['风景打卡点', '观景平台', '特色街角'],
    咖啡: ['精品咖啡馆', '本地茶饮店', '甜品店'],
    展览: ['艺术展览馆', '文化博物馆', '创意市集'],
    自然: ['城市公园', '湖边步道', '花园绿地'],
    购物: ['特色小店', '文创市集', '本地手作店'],
    美食: ['本地餐厅', '小吃街', '特色美食店'],
  };
  const names: string[] = [];
  const keys = preferences.length > 0 ? preferences : ['拍照', '咖啡', '自然'];
  for (const key of keys) {
    const arr = pool[key] || ['探索点'];
    for (const n of arr) names.push(n);
  }
  const baseCount = intensity === 'full' ? 6 : intensity === 'moderate' ? 4 : 3;
  const count = Math.min(names.length, Math.max(2, baseCount));
  const perNode = Math.round(totalMinutes / count);
  const walkPerNode = intensity === 'relaxed' ? 400 : intensity === 'moderate' ? 600 : 800;
  const nodes: Partial<TravelNode>[] = [];
  for (let i = 0; i < count; i++) {
    nodes.push({
      name: names[i] || `探索点 ${i + 1}`,
      walk_distance: walkPerNode,
      locked: i === 0,
      must_visit: i === 0,
      estimated_minutes: perNode,
      status: 'planned',
      sort_order: i,
    });
  }
  return nodes;
}