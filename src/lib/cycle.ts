// 经期阶段推算引擎：基于录入的经期开始日期、周期长度、经期天数，推算当前阶段与精力修正
// 阶段精力修正为保守默认值（X(t) 情境修正项的一部分），不使用「周期阶段=固定情绪/精力」的硬编码表述
import type { BodyRecord, CyclePhase, CycleStatus, EmaRecord, Profile } from '@/types/types';
import { circadianBaseline } from '@/lib/pem';
import { toLocalDateString } from '@/lib/date-utils';

export const PHASE_LABEL: Record<CyclePhase, string> = {
  menstrual: '经期中',
  follicular: '经期后',
  ovulatory: '排卵期',
  luteal: '黄体期',
  premenstrual: '经期前',
};

export const PHASE_DESC: Record<CyclePhase, string> = {
  menstrual: '经期中精力可能偏低，建议减少高负荷任务',
  follicular: '经期后状态逐步回升，适合安排专注工作',
  ovulatory: '排卵期精力相对充沛',
  luteal: '黄体期精力平稳略降',
  premenstrual: '经期前精力可能偏低，建议安排轻量任务',
};

// 保守默认精力修正（百分点，负为折扣）——初期默认值，随个人历史数据积累可个性化
export const PHASE_ADJUSTMENT: Record<CyclePhase, number> = {
  menstrual: -15,
  follicular: 4,
  ovulatory: 3,
  luteal: -5,
  premenstrual: -10,
};

const DAY_MS = 86400000;
const MIN_CALIBRATION_SAMPLES = 5; // 阶段样本不足时回退默认值

// 阶段判定：经期中 → 排卵期（周期中点±2天）→ 经期前（最后7天）→ 经期后（排卵前）→ 黄体期
function phaseFor(cycleDay: number, cycleLength: number, periodDays: number): CyclePhase {
  if (cycleDay <= periodDays) return 'menstrual';
  const center = Math.round(cycleLength / 2);
  if (cycleDay >= center - 2 && cycleDay <= center + 2) return 'ovulatory';
  if (cycleDay > cycleLength - 7) return 'premenstrual';
  if (cycleDay < center - 2) return 'follicular';
  return 'luteal';
}

// 阶段自校准：按阶段聚合历史 EMA 与昼夜节律基线的偏差，学习个性化阶段修正值
export interface PhaseCalibration {
  phase: CyclePhase;
  adjustment: number;
  sampleCount: number;
  isDefault: boolean;
}

export function calibratePhaseAdjustments(
  emaHistory: EmaRecord[],
  records: BodyRecord[],
  profile: Profile,
): PhaseCalibration[] {
  const map = new Map<CyclePhase, { sum: number; count: number }>();
  for (const e of emaHistory) {
    const t = new Date(e.created_at);
    const before = records.filter(
      (r) => r.period_start && new Date(`${r.period_start}T23:59:59`).getTime() <= t.getTime(),
    );
    const status = computeCycleStatus(before, t);
    if (!status) continue;
    const minute = t.getHours() * 60 + t.getMinutes();
    const baseline = circadianBaseline(minute, profile);
    const deviation = e.energy - baseline; // 正偏差=该阶段比节律基线高，负偏差=偏低
    const prev = map.get(status.phase) ?? { sum: 0, count: 0 };
    prev.sum += deviation;
    prev.count += 1;
    map.set(status.phase, prev);
  }

  return (Object.keys(PHASE_ADJUSTMENT) as CyclePhase[]).map((phase) => {
    const v = map.get(phase);
    if (v && v.count >= MIN_CALIBRATION_SAMPLES) {
      return { phase, adjustment: Math.round(v.sum / v.count), sampleCount: v.count, isDefault: false };
    }
    return { phase, adjustment: PHASE_ADJUSTMENT[phase], sampleCount: v?.count ?? 0, isDefault: true };
  });
}

// 计算当前经期阶段状态；无经期数据或数据过旧（超过 2 个周期）返回 null
export function computeCycleStatus(records: BodyRecord[], now: Date = new Date(), calibration?: PhaseCalibration[]): CycleStatus | null {
  const withStart = records
    .filter((r) => !!r.period_start)
    .sort((a, b) => (a.period_start! < b.period_start! ? 1 : -1));
  if (withStart.length === 0) return null;

  const latest = withStart[0];
  const cycleLength = latest.cycle_length ?? 28;
  const periodDays = latest.period_days ?? 5;

  const start = new Date(`${latest.period_start}T00:00:00`);
  const diffDays = Math.floor((now.getTime() - start.getTime()) / DAY_MS);
  if (diffDays < 0 || diffDays >= cycleLength * 2) return null; // 数据过旧，停止推算

  const cycleDay = (diffDays % cycleLength) + 1;
  const isPredicted = diffDays >= cycleLength;
  const phase = phaseFor(cycleDay, cycleLength, periodDays);

  // 下周期开始日期 = 最近经期开始 + 已过周期数 × 周期长度
  const cyclesPassed = Math.floor(diffDays / cycleLength) + 1;
  const next = new Date(start.getTime() + cyclesPassed * cycleLength * DAY_MS);

  const cal = calibration?.find((c) => c.phase === phase);
  const energyAdjustment = cal ? cal.adjustment : PHASE_ADJUSTMENT[phase];

  return {
    phase,
    cycleDay,
    cycleLength,
    periodDays,
    energyAdjustment,
    nextPeriodDate: toLocalDateString(next),
    lastPeriodStart: latest.period_start!,
    isPredicted,
    isCalibrated: cal ? !cal.isDefault : false,
    sampleCount: cal?.sampleCount ?? 0,
  };
}