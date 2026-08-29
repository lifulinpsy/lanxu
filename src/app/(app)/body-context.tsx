import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { CalendarDays, ChevronDown, Droplets, HeartPulse, Info, Plus } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { deleteBodyRecord, getBodyRecords, insertBodyRecord, updateProfile } from '@/db/api';
import { Header } from '@/app/(app)/model';
import { PHASE_ADJUSTMENT, PHASE_DESC, PHASE_LABEL, computeCycleStatus } from '@/lib/cycle';
import { useAppData } from '@/lib/app-context';
import { toLocalDateString } from '@/lib/date-utils';
import type { BodyRecord, FlowLevel } from '@/types/types';

const SYMPTOMS = ['疲劳', '头痛', '腹胀', '腰酸', '情绪波动'];
const FLOW_LABEL: Record<string, string> = { light: '轻', medium: '中', heavy: '重' };

// 生成可选年月日（近 2 年）
function buildDateOptions() {
  const now = new Date();
  const years: number[] = [];
  for (let y = now.getFullYear() - 1; y <= now.getFullYear(); y++) years.push(y);
  return { years, months: Array.from({ length: 12 }, (_, i) => i + 1), days: Array.from({ length: 31 }, (_, i) => i + 1) };
}

export default function BodyContextScreen() {
  const insets = useSafeAreaInsets();
  const { profile, bodyRecords, refresh } = useAppData();
  const [records, setRecords] = useState<BodyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [enabled, setEnabled] = useState(profile?.body_context_enabled ?? false);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // 录入表单
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [day, setDay] = useState(now.getDate());
  const [cycleLength, setCycleLength] = useState(28);
  const [periodDays, setPeriodDays] = useState(5);
  const [flow, setFlow] = useState<FlowLevel | null>('medium');
  const [pain, setPain] = useState(3);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [showPicker, setShowPicker] = useState(false);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const data = await getBodyRecords(profile.id);
      setRecords(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useFocusEffect(useCallback(() => {
    load();
    setEnabled(profile?.body_context_enabled ?? false);
  }, [load, profile]));

  const cycleStatus = computeCycleStatus(records);
  const selectedDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const toggleEnabled = async () => {
    if (!profile) return;
    const next = !enabled;
    setEnabled(next);
    await updateProfile(profile.id, { body_context_enabled: next });
    await refresh();
  };

  const addRecord = async () => {
    if (!profile) return;
    // 日期合法性校验
    const test = new Date(year, month - 1, day);
    if (test.getMonth() !== month - 1) {
      setError('日期不合法，请重新选择');
      return;
    }
    if (cycleLength < 15 || cycleLength > 60) {
      setError('周期长度需在 15-60 天之间');
      return;
    }
    if (periodDays < 1 || periodDays > 14) {
      setError('经期天数需在 1-14 天之间');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await insertBodyRecord({
        user_id: profile.id,
        period_start: selectedDate,
        flow,
        pain,
        symptoms,
        cycle_length: cycleLength,
        period_days: periodDays,
      });
      setAdding(false);
      setFlow('medium');
      setPain(3);
      setSymptoms([]);
      await load();
      await refresh();
    } catch (e) {
      console.error(e);
      setError('保存失败，请重试');
    } finally {
      setSaving(false);
    }
  };

  const removeRecord = async (id: string) => {
    await deleteBodyRecord(id);
    await load();
    await refresh();
  };

  const opts = buildDateOptions();

  return (
    <View className="flex-1 bg-background">
      <Header title="身体情境" insets={insets} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* 模型授权 */}
        <View className="bg-card rounded-2xl p-4 mt-2" style={{ borderCurve: 'continuous' }}>
          <View className="flex-row items-center gap-2 mb-2">
            <HeartPulse size={16} color="hsl(18 72% 62%)" />
            <Text className="text-sm font-semibold text-foreground">模型授权</Text>
          </View>
          <Text className="text-xs text-muted-foreground leading-5 mb-3">
            开启后，经期阶段将进入个人精力模型，影响精力预测曲线。关闭后，新预测立即停止使用相关变量。
          </Text>
          <Pressable
            onPress={toggleEnabled}
            className={`py-2.5 rounded-xl items-center ${enabled ? 'bg-primary' : 'bg-muted'}`}
          >
            <Text className={`text-sm font-semibold ${enabled ? 'text-primary-foreground' : 'text-muted-foreground'}`}>{enabled ? '已授权进入模型' : '未授权（默认关闭）'}</Text>
          </Pressable>
        </View>

        {/* 当前阶段卡 */}
        {cycleStatus && (
          <View className="rounded-2xl p-5 mt-4" style={{ backgroundColor: 'hsl(342 40% 96%)', borderCurve: 'continuous' }}>
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-xs text-muted-foreground mb-1">当前阶段</Text>
                <Text className="text-2xl font-bold" style={{ color: 'hsl(342 55% 46%)' }}>
                  {PHASE_LABEL[cycleStatus.phase]}
                </Text>
              </View>
              <View className="items-end">
                <Text className="text-xs text-muted-foreground">周期第 {cycleStatus.cycleDay} 天</Text>
                <Text className="text-xs text-muted-foreground mt-1">
                  精力修正 {cycleStatus.energyAdjustment > 0 ? '+' : ''}{cycleStatus.energyAdjustment}
                </Text>
              </View>
            </View>
            <Text className="text-xs leading-5 mt-3 text-muted-foreground">{PHASE_DESC[cycleStatus.phase]}</Text>
            <View className="flex-row items-center gap-1.5 mt-3 pt-3 border-t" style={{ borderColor: 'hsl(342 30% 90%)' }}>
              <CalendarDays size={13} color="hsl(342 55% 46%)" />
              <Text className="text-xs text-muted-foreground">
                预计下次经期：{cycleStatus.nextPeriodDate}
                {cycleStatus.isPredicted ? '（跨周期推算，建议核对）' : ''}
              </Text>
            </View>
          </View>
        )}

        <View className="flex-row items-center gap-1.5 mt-4 mb-2">
          <Info size={13} color="hsl(340 10% 44%)" />
          <Text className="text-xs text-muted-foreground">身体情境为可选功能，关闭不影响核心规划能力</Text>
        </View>

        {/* 添加按钮 */}
        <View className="flex-row items-center justify-between mt-2 mb-2">
          <Text className="text-sm font-semibold text-foreground">经期记录</Text>
          {!adding && (
            <Pressable onPress={() => setAdding(true)} className="flex-row items-center gap-1">
              <Plus size={14} color="hsl(342 42% 52%)" />
              <Text className="text-xs text-primary">记录经期</Text>
            </Pressable>
          )}
        </View>

        {/* 录入表单 */}
        {adding && (
          <View className="bg-card rounded-2xl p-4 mb-3" style={{ borderCurve: 'continuous' }}>
            <Text className="text-xs text-muted-foreground mb-2">本次经期开始日期</Text>
            <Pressable
              onPress={() => setShowPicker(!showPicker)}
              className="flex-row items-center justify-between border border-input rounded-xl px-4 py-3 mb-3"
            >
              <Text className="text-sm text-foreground">{selectedDate}</Text>
              <ChevronDown size={16} color="hsl(340 12% 62%)" />
            </Pressable>
            {showPicker && (
              <View className="gap-3 mb-3">
                {[
                  { label: '年', list: opts.years, value: year, set: setYear },
                  { label: '月', list: opts.months, value: month, set: setMonth },
                  { label: '日', list: opts.days, value: day, set: setDay },
                ].map((col) => (
                  <View key={col.label}>
                    <Text className="text-xs text-muted-foreground mb-1.5">{col.label}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                      {col.list.map((v) => (
                        <Pressable
                          key={v}
                          onPress={() => col.set(v as number)}
                          className={`px-3 py-1.5 rounded-lg ${col.value === v ? 'bg-primary' : 'bg-muted'}`}
                        >
                          <Text className={`text-xs ${col.value === v ? 'text-primary-foreground' : 'text-muted-foreground'}`}>{v}</Text>
                        </Pressable>
                      ))}
                    </ScrollView>
                  </View>
                ))}
              </View>
            )}

            <View className="flex-row gap-3 mb-3">
              <Stepper label="周期长度" unit="天" value={cycleLength} onChange={setCycleLength} min={15} max={60} />
              <Stepper label="经期天数" unit="天" value={periodDays} onChange={setPeriodDays} min={1} max={14} />
            </View>

            <Text className="text-xs text-muted-foreground mb-2">流量（可选）</Text>
            <View className="flex-row gap-2 mb-3">
              {(['light', 'medium', 'heavy'] as const).map((f) => (
                <Pressable key={f} onPress={() => setFlow(flow === f ? null : f)} className={`flex-1 py-2 rounded-lg border ${flow === f ? 'border-primary bg-primary' : 'border-border bg-card'}`}>
                  <Text className={`text-xs text-center ${flow === f ? 'text-primary-foreground' : 'text-foreground'}`}>{FLOW_LABEL[f]}</Text>
                </Pressable>
              ))}
            </View>

            <Text className="text-xs text-muted-foreground mb-2">疼痛 {pain}/10</Text>
            <View className="flex-row gap-2 mb-3">
              {Array.from({ length: 11 }, (_, i) => (
                <Pressable
                  key={i}
                  onPress={() => setPain(i)}
                  className={`flex-1 h-8 rounded-lg items-center justify-center ${pain === i ? 'bg-accent' : 'bg-muted'}`}
                >
                  <Text className={`text-[10px] ${pain === i ? 'text-white' : 'text-muted-foreground'}`}>{i}</Text>
                </Pressable>
              ))}
            </View>

            <Text className="text-xs text-muted-foreground mb-2">症状（可选）</Text>
            <View className="flex-row flex-wrap gap-2 mb-3">
              {SYMPTOMS.map((s) => {
                const active = symptoms.includes(s);
                return (
                  <Pressable key={s} onPress={() => setSymptoms((prev) => (active ? prev.filter((x) => x !== s) : [...prev, s]))} className={`px-3 py-1.5 rounded-full border ${active ? 'border-primary bg-primary' : 'border-border bg-card'}`}>
                    <Text className={`text-xs ${active ? 'text-primary-foreground' : 'text-foreground'}`}>{s}</Text>
                  </Pressable>
                );
              })}
            </View>

            {error ? <Text className="text-destructive text-xs mb-2">{error}</Text> : null}

            <View className="flex-row gap-2">
              <Pressable onPress={() => { setAdding(false); setError(''); }} className="flex-1 py-2.5 rounded-xl bg-muted items-center"><Text className="text-xs text-muted-foreground">取消</Text></Pressable>
              <Pressable onPress={addRecord} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-primary items-center">
                {saving ? <ActivityIndicator size="small" color="#ffffff" /> : <Text className="text-xs text-primary-foreground font-semibold">保存</Text>}
              </Pressable>
            </View>
          </View>
        )}

        {/* 历史记录 */}
        {loading ? (
          <View className="py-8 items-center"><ActivityIndicator color="hsl(342 42% 52%)" /></View>
        ) : records.length === 0 ? (
          <View className="bg-card rounded-2xl p-6 items-center gap-2" style={{ borderCurve: 'continuous' }}>
            <Droplets size={28} color="hsl(340 12% 62%)" />
            <Text className="text-sm text-muted-foreground">还没有经期记录</Text>
            <Text className="text-xs text-muted-foreground text-center">记录一次经期开始日期，即可自动推算阶段与精力影响</Text>
          </View>
        ) : (
          <View className="gap-2">
            {records.map((r) => (
              <View key={r.id} className="bg-card rounded-2xl p-4" style={{ borderCurve: 'continuous' }}>
                <View className="flex-row items-center justify-between">
                  <View className="flex-1">
                    <Text className="text-sm font-medium text-foreground">{r.period_start ?? '—'}</Text>
                    <Text className="text-xs text-muted-foreground mt-1">
                      周期 {r.cycle_length ?? 28} 天 · 经期 {r.period_days ?? 5} 天
                      {r.flow ? ` · 流量${FLOW_LABEL[r.flow]}` : ''}
                      {r.pain != null ? ` · 疼痛 ${r.pain}/10` : ''}
                    </Text>
                    {r.symptoms && r.symptoms.length > 0 ? (
                      <Text className="text-xs text-muted-foreground mt-0.5">{r.symptoms.join('、')}</Text>
                    ) : null}
                  </View>
                  <Pressable onPress={() => removeRecord(r.id)}><Text className="text-xs text-muted-foreground">删除</Text></Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* 阶段参考表 */}
        <Text className="text-sm font-semibold text-foreground mt-6 mb-2">阶段与精力参考</Text>
        <View className="bg-card rounded-2xl p-4 gap-2" style={{ borderCurve: 'continuous' }}>
          {(['menstrual', 'follicular', 'ovulatory', 'luteal', 'premenstrual'] as const).map((p) => (
            <View key={p} className="flex-row items-center justify-between">
              <Text className="text-xs text-foreground">{PHASE_LABEL[p]}</Text>
              <Text className="text-xs text-muted-foreground">
                {PHASE_ADJUSTMENT[p] > 0 ? '+' : ''}{PHASE_ADJUSTMENT[p]} 精力
              </Text>
            </View>
          ))}
          <Text className="text-[10px] text-muted-foreground mt-1">基于个人历史数据持续学习，初期为保守默认值</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function Stepper({ label, unit, value, onChange, min, max }: { label: string; unit: string; value: number; onChange: (v: number) => void; min: number; max: number }) {
  return (
    <View className="flex-1">
      <Text className="text-xs text-muted-foreground mb-1.5">{label}</Text>
      <View className="flex-row items-center border border-input rounded-xl overflow-hidden">
        <Pressable onPress={() => onChange(Math.max(min, value - 1))} className="w-9 h-10 items-center justify-center bg-muted">
          <Text className="text-base text-muted-foreground">−</Text>
        </Pressable>
        <View className="flex-1 items-center justify-center">
          <Text className="text-sm font-medium text-foreground">{value} {unit}</Text>
        </View>
        <Pressable onPress={() => onChange(Math.min(max, value + 1))} className="w-9 h-10 items-center justify-center bg-muted">
          <Text className="text-base text-muted-foreground">+</Text>
        </Pressable>
      </View>
    </View>
  );
}