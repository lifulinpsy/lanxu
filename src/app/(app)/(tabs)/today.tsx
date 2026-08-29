import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CalendarPlus, ChevronRight, Compass, HeartPulse, Sparkles, Target, Timer, Waves, Wind, X, Zap } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { EnergyCurve } from '@/components/EnergyCurve';
import { StateCard } from '@/components/StateCard';
import { getFocusSessions } from '@/db/api';
import { toLocalDateString } from '@/lib/date-utils';
import { useAppData } from '@/lib/app-context';
import { formatDateCN, greeting, LOAD_TYPE_LABEL } from '@/lib/date-utils';
import { generateSuggestion } from '@/lib/suggestions';
import type { FocusSession, Task } from '@/types/types';

export default function TodayScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, tasks, forecast, latestEma, loading, refresh } = useAppData();
  const [dismissed, setDismissed] = useState('');
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);

  const loadFocus = useCallback(async () => {
    if (!profile) return;
    try {
      setFocusSessions(await getFocusSessions(profile.id));
    } catch (e) {
      console.error(e);
    }
  }, [profile]);

  useFocusEffect(useCallback(() => {
    refresh();
    loadFocus();
  }, [refresh, loadFocus]));

  // 经期预告：临近下次经期（≤5 天）且当前非经期中时显示，可当天关闭
  const periodPreview = useMemo(() => {
    const cycle = forecast?.cycle;
    if (!cycle || cycle.phase === 'menstrual') return null;
    const next = new Date(`${cycle.nextPeriodDate}T00:00:00`).getTime();
    const days = Math.ceil((next - Date.now()) / 86400000);
    if (days < 0 || days > 5) return null;
    if (dismissed === toLocalDateString(new Date())) return null;
    return { days, nextPeriodDate: cycle.nextPeriodDate };
  }, [forecast?.cycle, dismissed]);

  const todayTasks = useMemo(() => {
    const today = new Date().toDateString();
    return tasks
      .filter((t) => t.status !== 'done' && t.status !== 'skipped')
      .sort((a, b) => {
        const at = a.start_time ? new Date(a.start_time).getTime() : Number.POSITIVE_INFINITY;
        const bt = b.start_time ? new Date(b.start_time).getTime() : Number.POSITIVE_INFINITY;
        return at - bt;
      });
  }, [tasks]);

  const suggestion = useMemo(() => (forecast ? generateSuggestion(forecast, tasks) : null), [forecast, tasks]);

  const todayStr = toLocalDateString(new Date());
  const todayFocus = useMemo(
    () => focusSessions.filter((s) => toLocalDateString(new Date(s.started_at)) === todayStr),
    [focusSessions, todayStr],
  );
  const todayFocusMinutes = todayFocus.reduce((sum, s) => sum + s.duration_minutes, 0);
  const lowEnergy = (forecast?.currentEnergy ?? 100) < 40;

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color="hsl(342 42% 52%)" />
      </View>
    );
  }

  if (!profile || !forecast) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-8">
        <Text className="text-base text-muted-foreground text-center mb-4">数据加载失败，请重试</Text>
        <Pressable onPress={() => refresh()} className="px-6 py-3 rounded-full bg-primary active:opacity-80">
          <Text className="text-sm font-semibold text-primary-foreground">重新加载</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* 顶部 */}
        <View className="flex-row items-center justify-between px-6 mb-6">
          <View>
            <Text className="text-xs text-muted-foreground tracking-wide">{formatDateCN(new Date())}</Text>
            <Text className="text-2xl font-bold text-foreground mt-1">{greeting()}，{profile.display_name}</Text>
          </View>
          <Pressable
            onPress={() => router.push('/me')}
            className="w-11 h-11 rounded-full bg-primary items-center justify-center active:opacity-80"
          >
            <Text className="text-base font-semibold text-primary-foreground">{profile.display_name.slice(0, 1)}</Text>
          </Pressable>
        </View>

        <View className="px-6 gap-5">
          <Animated.View entering={FadeInDown.duration(450)}>
            <StateCard forecast={forecast} latestEmaAt={latestEma?.created_at} onQuickCalibrate={() => router.push('/(app)/check-in')} />
          </Animated.View>

          {/* 经期预告卡片 */}
          {periodPreview && (
            <Animated.View entering={FadeInDown.delay(60).duration(450)}>
              <LinearGradient
                colors={['hsl(342 55% 60%)', 'hsl(265 45% 66%)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="rounded-2xl p-4 flex-row items-center"
                style={{ borderCurve: 'continuous' }}
              >
                <View className="w-10 h-10 rounded-full bg-white/25 items-center justify-center mr-3">
                  <HeartPulse size={20} color="#ffffff" />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-bold text-white">
                    {periodPreview.days === 0 ? '下次经期预计今天到来' : `下次经期还有 ${periodPreview.days} 天`}
                  </Text>
                  <Text className="text-[11px] text-white/85 mt-0.5">下周期即将到来，可以提前调整计划</Text>
                </View>
                <Pressable
                  onPress={() => setDismissed(toLocalDateString(new Date()))}
                  className="w-7 h-7 rounded-full bg-white/20 items-center justify-center ml-2 active:opacity-70"
                >
                  <X size={14} color="#ffffff" />
                </Pressable>
              </LinearGradient>
            </Animated.View>
          )}

          {/* 精力曲线 */}
          <Animated.View
            entering={FadeInDown.delay(80).duration(450)}
            className="bg-card rounded-2xl p-4 shadow-sm shadow-black/5"
            style={{ borderCurve: 'continuous' }}
          >
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-sm font-semibold text-foreground">精力曲线</Text>
              <View className="flex-row items-center gap-1">
                <View className="w-2 h-2 rounded-full" style={{ backgroundColor: 'hsl(342 42% 52%)' }} />
                <Text className="text-xs text-muted-foreground">高状态</Text>
                <View className="w-2 h-2 rounded-full ml-2" style={{ backgroundColor: 'hsl(18 72% 62%)' }} />
                <Text className="text-xs text-muted-foreground">低状态</Text>
              </View>
            </View>
            <EnergyCurve forecast={forecast} />
          </Animated.View>

          {/* AI 建议 */}
          {suggestion && (
            <Animated.View entering={FadeInDown.delay(160).duration(450)}>
              <LinearGradient
                colors={['hsl(342 42% 52%)', 'hsl(342 42% 56%)']}
                className="rounded-2xl p-4"
                style={{ borderCurve: 'continuous' }}
              >
                <View className="flex-row items-center gap-1.5 mb-2">
                  <Sparkles size={16} color="#ffffff" />
                  <Text className="text-sm font-semibold text-white">AI 建议</Text>
                </View>
                <Text className="text-base text-white leading-6">{suggestion.main}</Text>
                {suggestion.alternative ? (
                  <Text className="text-xs text-white/70 mt-2">备选：{suggestion.alternative}</Text>
                ) : null}
              </LinearGradient>
            </Animated.View>
          )}

          {/* 低谷休息入口 */}
          {lowEnergy && (
            <Animated.View entering={FadeInDown.delay(180).duration(450)}>
              <Pressable onPress={() => router.push('/(app)/rest')} className="active:opacity-90">
                <LinearGradient
                  colors={['hsl(265 45% 66%)', 'hsl(342 42% 62%)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  className="rounded-2xl p-4 flex-row items-center"
                  style={{ borderCurve: 'continuous' }}
                >
                  <View className="w-10 h-10 rounded-full bg-white/25 items-center justify-center mr-3">
                    <Wind size={20} color="#ffffff" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-white">需要休息？</Text>
                    <Text className="text-[11px] text-white/85 mt-0.5">当前精力偏低，试试一次呼吸引导</Text>
                  </View>
                  <ChevronRight size={18} color="rgba(255,255,255,0.7)" />
                </LinearGradient>
              </Pressable>
            </Animated.View>
          )}

          {/* 今日专注统计 */}
          <Animated.View entering={FadeInDown.delay(200).duration(450)}>
            <Pressable onPress={() => router.push('/(app)/(tabs)/focus')} className="bg-card rounded-2xl p-4 flex-row items-center active:opacity-80" style={{ borderCurve: 'continuous' }}>
              <View className="w-10 h-10 rounded-full items-center justify-center mr-3" style={{ backgroundColor: 'hsl(342 42% 52% / 0.12)' }}>
                <Target size={20} color="hsl(342 42% 52%)" />
              </View>
              <View className="flex-1">
                <Text className="text-xs text-muted-foreground">今日专注</Text>
                <Text className="text-sm font-bold text-foreground mt-0.5">
                  {todayFocusMinutes > 0 ? `${Math.floor(todayFocusMinutes / 60) > 0 ? `${Math.floor(todayFocusMinutes / 60)}小时` : ''}${todayFocusMinutes % 60}分钟 · ${todayFocus.length} 次` : '还没有专注记录'}
                </Text>
              </View>
              <View className="flex-row items-center gap-1 px-3 py-1.5 rounded-full" style={{ backgroundColor: 'hsl(342 42% 52% / 0.1)' }}>
                <Timer size={13} color="hsl(342 42% 52%)" />
                <Text className="text-xs font-semibold" style={{ color: 'hsl(342 42% 52%)' }}>开始专注</Text>
              </View>
            </Pressable>
          </Animated.View>

          {/* 创意快捷操作区：主操作突出 + 次要操作分层 */}
          <Animated.View entering={FadeInDown.delay(220).duration(450)}>
            {/* 主操作：记录状态 */}
            <Pressable
              onPress={() => router.push('/(app)/check-in')}
              className="rounded-2xl overflow-hidden active:opacity-90"
              android_ripple={{ color: 'rgba(255,255,255,0.18)' }}
              style={{ borderCurve: 'continuous' }}
            >
              <LinearGradient
                colors={['hsl(342 42% 52%)', 'hsl(342 42% 60%)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ paddingVertical: 16, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 14 }}
              >
                <View className="w-11 h-11 rounded-full items-center justify-center" style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}>
                  <Zap size={22} color="#ffffff" />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-bold text-white">记录现在的状态</Text>
                  <Text className="text-xs text-white/70 mt-0.5">5 秒更新精力模型，调整今天后续预测</Text>
                </View>
                <ChevronRight size={18} color="rgba(255,255,255,0.7)" />
              </LinearGradient>
            </Pressable>

            {/* 次要操作：2x 网格 */}
            <View className="flex-row gap-3 mt-3">
              <SecondaryAction icon={<CalendarPlus size={17} color="hsl(342 42% 52%)" />} label="添加任务" desc="创建待办" onPress={() => router.push('/(app)/tasks/create')} />
              <SecondaryAction icon={<Sparkles size={17} color="hsl(18 72% 62%)" />} label="重新规划" desc="按状态重排" onPress={() => router.push('/(app)/replan')} />
            </View>
            <View className="flex-row gap-3 mt-3">
              <SecondaryAction icon={<Compass size={17} color="hsl(265 40% 62%)" />} label="出去走走" desc="City Walk" onPress={() => router.push('/(app)/travel/create')} />
              <SecondaryAction icon={<HeartPulse size={17} color="hsl(342 55% 55%)" />} label="身体情境" desc={forecast.cycle ? '查看阶段' : '经期记录'} onPress={() => router.push('/(app)/body-context')} />
            </View>
          </Animated.View>

          {/* 今日计划时间线 */}
          <Animated.View entering={FadeInDown.delay(280).duration(450)} className="mt-1">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-base font-semibold text-foreground">今日计划</Text>
              <Pressable onPress={() => router.push('/plan')}>
                <Text className="text-xs text-primary">查看全部</Text>
              </Pressable>
            </View>
            {todayTasks.length === 0 ? (
              <View className="bg-card rounded-2xl p-6 items-center gap-2" style={{ borderCurve: 'continuous' }}>
                <Waves size={28} color="hsl(340 12% 62%)" />
                <Text className="text-sm text-muted-foreground">今天还没有必须完成的事</Text>
                <Pressable onPress={() => router.push('/(app)/tasks/create')} className="mt-1">
                  <Text className="text-sm text-primary">添加任务或安排活动</Text>
                </Pressable>
              </View>
            ) : (
              <View className="gap-2.5">
                {todayTasks.map((task) => (
                  <TimelineItem key={task.id} task={task} onPress={() => router.push(`/(app)/tasks/${task.id}`)} />
                ))}
              </View>
            )}
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}

// 次要操作：白卡左侧色条 + 图标 + 主/副文案，形成视觉分层
function SecondaryAction({ icon, label, desc, onPress }: { icon: React.ReactNode; label: string; desc: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-1 flex-row items-center gap-3 bg-card rounded-2xl p-3.5 active:opacity-80"
      android_ripple={{ color: 'rgba(0,0,0,0.05)' }}
      style={{ borderCurve: 'continuous' }}
    >
      <View className="w-9 h-9 rounded-xl bg-muted items-center justify-center">{icon}</View>
      <View className="flex-1" style={{ minWidth: 0 }}>
        <Text className="text-sm font-semibold text-foreground">{label}</Text>
        <Text className="text-[11px] text-muted-foreground mt-0.5">{desc}</Text>
      </View>
    </Pressable>
  );
}

function TimelineItem({ task, onPress }: { task: Task; onPress: () => void }) {
  const timeStr = task.start_time ? `${new Date(task.start_time).getHours().toString().padStart(2, '0')}:${new Date(task.start_time).getMinutes().toString().padStart(2, '0')}` : '待安排';
  const isFixed = task.flexibility === 'fixed' || task.locked;
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 bg-card rounded-2xl p-3.5 active:opacity-80"
      android_ripple={{ color: 'rgba(0,0,0,0.05)' }}
      style={{ borderCurve: 'continuous' }}
    >
      <View className="w-1 self-stretch rounded-full" style={{ backgroundColor: isFixed ? 'hsl(340 12% 72%)' : 'hsl(342 42% 52%)' }} />
      <View className="flex-1" style={{ minWidth: 0 }}>
        <Text className="text-sm font-medium text-foreground" numberOfLines={1}>{task.title}</Text>
        <View className="flex-row items-center gap-2 mt-1">
          <Text className="text-xs text-muted-foreground">{timeStr}</Text>
          <View className="px-1.5 py-0.5 rounded bg-muted">
            <Text className="text-[10px] text-muted-foreground">{LOAD_TYPE_LABEL[task.load_type] || task.load_type}</Text>
          </View>
          {isFixed && <Text className="text-[10px] text-muted-foreground">固定</Text>}
        </View>
      </View>
    </Pressable>
  );
}