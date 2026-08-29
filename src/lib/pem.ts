// Personal Energy Model (PEM) 核心引擎
// E(t+Δt) = clip[E(t) + Cᵢ(t) + ΣIₖ(t) + X(t) + ε(t), 0, 100]

import type { CycleStatus, EmaRecord, EnergyForecast, EnergyPoint, ModelState, Profile, Task } from '@/types/types';

const clip = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

// 解析 HH:mm 为分钟
const parseTime = (t: string): number => {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

// 当前分钟数（本地）
const nowMinutes = (date: Date): number => date.getHours() * 60 + date.getMinutes();

// 个人节律基线 Cᵢ(t)：基于起床/睡眠时间与最忙时段
// 模型：醒后上升 → 午后低谷 → 回升 → 晚间衰减
export function circadianBaseline(minute: number, profile: Profile): number {
  const wake = parseTime(profile.wake_time || '07:30');
  const sleep = parseTime(profile.sleep_time || '23:00');
  const busy = profile.busy_period === 'morning' ? 'morning' : profile.busy_period === 'evening' ? 'evening' : 'afternoon';

  // 睡眠时段：低能量
  if (minute < wake || minute >= sleep) return 15;

  const sinceWake = minute - wake; // 醒后分钟
  const awakeSpan = sleep - wake;

  // 归一化进度 0~1
  const progress = Math.min(1, Math.max(0, sinceWake / awakeSpan));

  // 基础双峰曲线：上午峰 + 下午峰 + 午后谷
  // 使用组合高斯
  const morningPeak = gaussian(progress, 0.15, 0.12); // 醒后不久
  const afternoonPeak = gaussian(progress, 0.55, 0.14); // 下午
  const eveningDecay = gaussian(progress, 0.85, 0.1);

  let base = 35 + morningPeak * 35 + afternoonPeak * 30 + eveningDecay * 15;

  // 最忙时段微调
  if (busy === 'morning') base += morningPeak * 5;
  if (busy === 'afternoon') base += afternoonPeak * 5;
  if (busy === 'evening') base += eveningDecay * 5;

  return clip(base);
}

function gaussian(x: number, mu: number, sigma: number): number {
  const d = (x - mu) / sigma;
  return Math.exp(-0.5 * d * d);
}

// 任务对精力的预期影响（负向消耗）
function taskImpact(task: Task): number {
  // load_level 1-5 → 消耗 3~15
  const drain = task.load_level * 3;
  return -drain;
}

// 估算置信度
export function estimateConfidence(modelState: ModelState | null, latestEma: EmaRecord | null, now: Date): number {
  const samples = modelState?.sample_count ?? 0;
  let confidence = 0.3 + Math.min(0.5, samples * 0.03); // 样本越多越高

  if (latestEma) {
    const ageMin = (now.getTime() - new Date(latestEma.created_at).getTime()) / 60000;
    if (ageMin < 30) confidence += 0.25;
    else if (ageMin < 120) confidence += 0.15;
    else if (ageMin < 360) confidence += 0.05;
  }

  return Math.min(0.95, confidence);
}

// 生成未来精力曲线（从现在到睡眠窗口）
export function computeForecast(params: {
  latestEma: EmaRecord | null;
  profile: Profile;
  modelState: ModelState | null;
  tasks: Task[];
  cycleStatus?: CycleStatus | null; // 经期阶段修正（X(t) 情境项）
  now?: Date;
}): EnergyForecast {
  const now = params.now ?? new Date();
  const { latestEma, profile, modelState, tasks, cycleStatus } = params;

  const sleep = parseTime(profile.sleep_time || '23:00');
  const sleepDate = new Date(now);
  if (nowMinutes(now) >= sleep) {
    sleepDate.setDate(sleepDate.getDate() + 1);
  }
  sleepDate.setHours(Math.floor(sleep / 60), sleep % 60, 0, 0);

  // 锚点：最近 EMA 或节律基线
  const anchorEnergy = latestEma ? latestEma.energy : circadianBaseline(nowMinutes(now), profile);
  const anchorTime = latestEma ? new Date(latestEma.created_at) : now;

  const curve: EnergyPoint[] = [];
  const stepMin = 15;
  const start = now.getTime();
  const end = sleepDate.getTime();

  for (let t = start; t <= end; t += stepMin * 60000) {
    const date = new Date(t);
    const minute = nowMinutes(date);
    const circadian = circadianBaseline(minute, profile);

    // 从锚点平滑过渡到节律基线（EMA 影响随时间衰减）
    const ageMin = Math.max(0, (t - anchorTime.getTime()) / 60000);
    const emaWeight = Math.exp(-ageMin / 180); // 3 小时半衰期
    let energy = clip(anchorEnergy * emaWeight + circadian * (1 - emaWeight));

    // X(t) 情境修正：经期阶段精力折扣（EMA 刚更新时权重随时间衰减后逐步生效）
    if (cycleStatus) {
      const cycleWeight = 1 - emaWeight * 0.5; // 刚记录的真实状态优先，随时间推移经期修正逐步生效
      energy = clip(energy + cycleStatus.energyAdjustment * cycleWeight);
    }

    curve.push({ time: date, energy });
  }

  // 找高/低状态窗口
  const highWindows = findWindows(curve, 70);
  const lowWindows = findWindows(curve, 40, true);

  const confidence = estimateConfidence(modelState, latestEma, now);
  const source: '预测' | '刚刚由你更新' = latestEma && (now.getTime() - new Date(latestEma.created_at).getTime()) < 30 * 60000
    ? '刚刚由你更新'
    : '预测';

  return { currentEnergy: anchorEnergy, confidence, source, curve, highWindows, lowWindows, cycle: cycleStatus ?? null };
}

function findWindows(curve: EnergyPoint[], threshold: number, below = false): { start: Date; end: Date }[] {
  const windows: { start: Date; end: Date }[] = [];
  let inWindow = false;
  let winStart: Date | null = null;

  for (const point of curve) {
    const match = below ? point.energy < threshold : point.energy >= threshold;
    if (match && !inWindow) {
      inWindow = true;
      winStart = point.time;
    } else if (!match && inWindow && winStart) {
      inWindow = false;
      windows.push({ start: winStart, end: point.time });
      winStart = null;
    }
  }
  if (inWindow && winStart) {
    windows.push({ start: winStart, end: curve[curve.length - 1].time });
  }
  return windows;
}

// 精力等级描述（仅用于界面层级，不使用危险/异常措辞）
export function energyLevelLabel(energy: number): string {
  if (energy >= 70) return '状态充足';
  if (energy >= 40) return '状态平稳';
  return '状态偏低';
}

export function energyLevelColor(energy: number): string {
  if (energy >= 70) return 'hsl(342 42% 52%)';
  if (energy >= 40) return 'hsl(18 72% 62%)';
  return 'hsl(350 62% 55%)';
}