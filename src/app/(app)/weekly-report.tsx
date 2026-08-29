import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { BarChart3, Grid3x3, HeartPulse, Sparkles, TrendingUp } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getActivityImpacts, getEmaHistory, getTasks } from '@/db/api';
import { Header } from '@/app/(app)/model';
import { EnergyHeatmap } from '@/components/EnergyHeatmap';
import { useAppData } from '@/lib/app-context';
import { computeCycleStatus, PHASE_LABEL } from '@/lib/cycle';
import { buildInsight } from '@/lib/suggestions';
import type { ActivityImpact, BodyRecord, CyclePhase, EmaRecord } from '@/types/types';

export default function WeeklyReport() {
  const insets = useSafeAreaInsets();
  const { profile, modelState, bodyRecords } = useAppData();
  const [ema, setEma] = useState<EmaRecord[]>([]);
  const [impacts, setImpacts] = useState<ActivityImpact[]>([]);
  const [deviationCount, setDeviationCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const since = Date.now() - 7 * 86400000;
      const [allEma, allImpacts, tasks] = await Promise.all([
        getEmaHistory(profile.id, 200),
        getActivityImpacts(profile.id),
        getTasks(profile.id),
      ]);
      setEma(allEma.filter((e) => new Date(e.created_at).getTime() >= since));
      setImpacts(allImpacts.filter((i) => new Date(i.created_at).getTime() >= since));
      setDeviationCount(tasks.filter((t) => t.actual_duration && t.est_duration && t.actual_duration > t.est_duration * 1.3).length);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  // 按星期聚合平均精力
  const weekDayAvg = (() => {
    const sums = [0, 0, 0, 0, 0, 0, 0];
    const counts = [0, 0, 0, 0, 0, 0, 0];
    for (const e of ema) {
      const d = new Date(e.created_at).getDay();
      sums[d] += e.energy;
      counts[d] += 1;
    }
    return sums.map((s, i) => (counts[i] > 0 ? Math.round(s / counts[i]) : 0));
  })();
  const weekNames = ['日', '一', '二', '三', '四', '五', '六'];
  const maxAvg = Math.max(1, ...weekDayAvg);

  const insight = (() => {
    if (!modelState) return null;
    const valid = weekDayAvg.map((v, i) => ({ v, i })).filter((x) => x.v > 0);
    if (valid.length === 0) return null;
    const peak = valid.reduce((a, b) => (b.v > a.v ? b : a));
    return buildInsight(modelState.sample_count, `本周周${weekNames[peak.i]}状态相对较高，可优先安排重要任务`);
  })();

  // 活动影响聚合
  const activityStats = (() => {
    const map = new Map<string, { sum: number; count: number }>();
    for (const i of impacts) {
      const delta = i.energy_after - i.energy_before;
      const prev = map.get(i.activity_name) ?? { sum: 0, count: 0 };
      prev.sum += delta;
      prev.count += 1;
      map.set(i.activity_name, prev);
    }
    return Array.from(map.entries()).map(([name, v]) => ({ name, avg: Math.round(v.sum / v.count), n: v.count }));
  })();

  // 经期阶段精力关联：按阶段聚合本周 EMA 平均精力（样本不足时保守提示）
  const phaseStats = (() => {
    if (!profile?.body_context_enabled) return null;
    const map = new Map<CyclePhase, { sum: number; count: number }>();
    // 逆推：按记录时间快照逐条计算当时所处阶段
    for (const e of ema) {
      const before: BodyRecord[] = bodyRecords.filter(
        (r) => r.period_start && new Date(`${r.period_start}T23:59:59`).getTime() <= new Date(e.created_at).getTime(),
      );
      const status = computeCycleStatus(before, new Date(e.created_at));
      if (!status) continue;
      const prev = map.get(status.phase) ?? { sum: 0, count: 0 };
      prev.sum += e.energy;
      prev.count += 1;
      map.set(status.phase, prev);
    }
    return Array.from(map.entries())
      .filter(([, v]) => v.count > 0)
      .map(([phase, v]) => ({ phase, avg: Math.round(v.sum / v.count), n: v.count }))
      .sort((a, b) => a.avg - b.avg);
  })();

  // 周期快照：本周内所处阶段与下周期预测
  const cycleNow = profile?.body_context_enabled ? computeCycleStatus(bodyRecords) : null;

  if (loading) {
    return <View className="flex-1 items-center justify-center bg-background"><ActivityIndicator color="hsl(342 42% 52%)" /></View>;
  }

  return (
    <View className="flex-1 bg-background">
      <Header title="本周状态报告" insets={insets} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <Text className="text-sm text-muted-foreground mt-2 mb-4">基于过去 7 天的状态记录与活动反馈生成</Text>

        {/* 一周状态曲线 */}
        <Section icon={<BarChart3 size={16} color="hsl(342 42% 52%)" />} title="一周状态曲线">
          <View className="flex-row items-end justify-between h-32 mt-2">
            {weekDayAvg.map((v, i) => (
              <View key={i} className="items-center flex-1">
                <View className="w-5 rounded-t-md bg-primary" style={{ height: `${(v / maxAvg) * 100}%`, minHeight: 4 }} />
                <Text className="text-[10px] text-muted-foreground mt-1">{weekNames[i]}</Text>
              </View>
            ))}
          </View>
        </Section>

        {/* 个人规律提示 */}
        {insight && (
          <Section icon={<Sparkles size={16} color="hsl(18 72% 62%)" />} title="个人规律">
            <Text className="text-xs text-foreground leading-5">{insight}</Text>
          </Section>
        )}

        {/* 活动影响 */}
        <Section icon={<TrendingUp size={16} color="hsl(342 42% 52%)" />} title="活动影响">
          {activityStats.length === 0 ? (
            <Text className="text-xs text-muted-foreground">还没有活动反馈数据，完成高负荷任务后记录即可积累</Text>
          ) : (
            <View className="gap-2 mt-1">
              {activityStats.map((a) => (
                <View key={a.name} className="flex-row items-center justify-between">
                  <Text className="text-xs text-foreground flex-1" numberOfLines={1}>{a.name}</Text>
                  <Text className="text-xs font-medium" style={{ color: a.avg >= 0 ? 'hsl(342 42% 52%)' : 'hsl(350 62% 55%)' }}>
                    {a.avg >= 0 ? '+' : ''}{a.avg} 分
                  </Text>
                  <Text className="text-[10px] text-muted-foreground ml-2">n={a.n}</Text>
                </View>
              ))}
            </View>
          )}
        </Section>

        {/* 经期阶段精力关联 */}
        {phaseStats && phaseStats.length > 0 && (
          <Section icon={<HeartPulse size={16} color="hsl(342 55% 55%)" />} title="经期阶段与精力">
            {cycleNow && (
              <Text className="text-xs text-muted-foreground leading-5 mb-2">
                本周所处阶段：{PHASE_LABEL[cycleNow.phase]}（周期第 {cycleNow.cycleDay} 天）· 预计下次经期 {cycleNow.nextPeriodDate}
              </Text>
            )}
            <View className="gap-2 mt-1">
              {phaseStats.map((s) => (
                <View key={s.phase} className="flex-row items-center justify-between">
                  <Text className="text-xs text-foreground flex-1">{PHASE_LABEL[s.phase]}</Text>
                  <Text className="text-xs font-medium text-foreground">均 {s.avg} 分</Text>
                  <Text className="text-[10px] text-muted-foreground ml-2">n={s.n}</Text>
                </View>
              ))}
            </View>
            <Text className="text-[10px] text-muted-foreground mt-2">仅呈现同时出现的关联，不构成因果结论；样本会随记录持续积累</Text>
          </Section>
        )}

        {/* 精力热力图 */}
        <Section icon={<Grid3x3 size={16} color="hsl(342 42% 52%)" />} title="精力热力图">
          <Text className="text-[10px] text-muted-foreground mb-3">本周每天各时段的精力分布，颜色越深精力越高</Text>
          <EnergyHeatmap data={ema} />
          {ema.length < 3 && (
            <Text className="text-[10px] text-muted-foreground mt-3">数据还在积累中，多记录几次状态即可看到规律</Text>
          )}
        </Section>

        {/* 计划偏差 */}
        <Section icon={<BarChart3 size={16} color="hsl(342 42% 52%)" />} title="计划偏差">
          <Text className="text-xs text-foreground leading-5">
            {deviationCount > 0
              ? `本周有 ${deviationCount} 项任务实际时长高于预计 30%，可考虑将复杂任务拆小。`
              : '本周任务时长与预计基本一致，继续保持。'}
          </Text>
        </Section>
      </ScrollView>
    </View>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <View className="bg-card rounded-2xl p-4 mb-3" style={{ borderCurve: 'continuous' }}>
      <View className="flex-row items-center gap-2 mb-2">
        {icon}
        <Text className="text-sm font-semibold text-foreground">{title}</Text>
      </View>
      {children}
    </View>
  );
}