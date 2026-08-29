import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { Check, Minus, Music, Pause, Play, Plus, Square, Target, Timer as TimerIcon, Volume2, X, Zap } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { getFocusSessions, insertEma, insertFocusSession } from '@/db/api';
import { useAppData } from '@/lib/app-context';
import { FOCUS_PRESETS, recommendFocusDuration } from '@/lib/focus';
import { AMBIENT_SOUNDS, useAmbientSound, type AmbientSoundKey } from '@/lib/ambient-sounds';
import { toLocalDateString } from '@/lib/date-utils';
import type { FocusSession } from '@/types/types';

type Phase = 'idle' | 'running' | 'paused' | 'finished';

const SIZE = 240;
const STROKE = 12;
const R = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * R;

function formatClock(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function FocusScreen() {
  const insets = useSafeAreaInsets();
  const { profile, forecast, tasks, refresh } = useAppData();
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [duration, setDuration] = useState(30);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [remaining, setRemaining] = useState(0);
  const [energyEnd, setEnergyEnd] = useState(60);
  const totalRef = useRef(0);
  const startEnergyRef = useRef(0);
  const startAtRef = useRef<number>(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const ambient = useAmbientSound();
  const ambientPlay = ambient.play;
  const ambientPause = ambient.pause;
  const [ambientKey, setAmbientKey] = useState<AmbientSoundKey | null>(null);
  const [volume, setVolume] = useState(0.6);
  const [showPicker, setShowPicker] = useState(false);

  const selectSound = useCallback((key: AmbientSoundKey | null) => {
    setAmbientKey(key);
    if (key) {
      ambient.select(key);
      ambient.setVolume(volume);
      ambient.play();
    } else {
      ambientPause();
    }
  }, [ambient, volume, ambientPause]);

  const changeVolume = useCallback((v: number) => {
    setVolume(v);
    ambient.setVolume(v);
  }, [ambient]);

  const energy = forecast?.currentEnergy ?? 60;
  const recommendation = useMemo(() => recommendFocusDuration(energy), [energy]);
  const todayTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'done' && t.status !== 'skipped').slice(0, 6),
    [tasks],
  );

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      setSessions(await getFocusSessions(profile.id));
    } catch (e) {
      console.error(e);
    }
  }, [profile]);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  const todayStr = toLocalDateString(new Date());
  const todaySessions = useMemo(() => sessions.filter((s) => toLocalDateString(new Date(s.started_at)) === todayStr), [sessions, todayStr]);
  const todayMinutes = todaySessions.reduce((sum, s) => sum + s.duration_minutes, 0);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    totalRef.current = duration * 60;
    startEnergyRef.current = energy;
    startAtRef.current = Date.now();
    setRemaining(totalRef.current);
    setPhase('running');
    clearTimer();
    if (ambientKey) ambientPlay();
    intervalRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearTimer();
          setPhase('finished');
          setEnergyEnd(startEnergyRef.current);
          ambientPause();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
  }, [duration, energy, clearTimer, ambientKey, ambientPlay, ambientPause]);

  const pause = useCallback(() => {
    clearTimer();
    setPhase('paused');
    ambientPause();
  }, [clearTimer, ambientPause]);

  const resume = useCallback(() => {
    setPhase('running');
    if (ambientKey) ambientPlay();
    intervalRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearTimer();
          setPhase('finished');
          setEnergyEnd(startEnergyRef.current);
          ambientPause();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
  }, [clearTimer, ambientKey, ambientPlay, ambientPause]);

  const endEarly = useCallback(() => {
    clearTimer();
    setPhase('finished');
    setEnergyEnd(startEnergyRef.current);
    ambientPause();
  }, [clearTimer, ambientPause]);

  const confirmEnd = useCallback(async () => {
    ambientPause();
    if (!profile) return;
    const elapsedMin = Math.max(1, Math.round((totalRef.current - remaining) / 60));
    try {
      const task = taskId ? tasks.find((t) => t.id === taskId) : null;
      await insertFocusSession({
        user_id: profile.id,
        task_id: taskId,
        task_title: task?.title ?? null,
        duration_minutes: elapsedMin,
        started_at: new Date(startAtRef.current).toISOString(),
        ended_at: new Date().toISOString(),
        energy_start: startEnergyRef.current,
        energy_end: energyEnd,
      });
      await insertEma({ user_id: profile.id, energy: energyEnd, ema_type: 'task_impact', note: '专注后' });
      await refresh();
      await load();
    } catch (e) {
      console.error('保存专注记录失败', e);
    }
    setPhase('idle');
    setRemaining(0);
  }, [profile, remaining, taskId, tasks, energyEnd, refresh, load]);

  useEffect(() => () => clearTimer(), [clearTimer]);

  const progress = totalRef.current > 0 ? 1 - remaining / totalRef.current : 0;
  const isRunning = phase === 'running' || phase === 'paused';

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top + 8 }} className="px-5 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <TimerIcon size={20} color="hsl(342 42% 52%)" />
          <Text className="text-lg font-bold text-foreground">专注</Text>
        </View>
        <View className="flex-row items-center gap-1 px-3 py-1.5 rounded-full" style={{ backgroundColor: 'hsl(342 42% 52% / 0.12)' }}>
          <Zap size={13} color="hsl(342 42% 52%)" />
          <Text className="text-xs font-semibold" style={{ color: 'hsl(342 42% 52%)' }}>当前精力 {energy}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
        {/* 今日专注统计 */}
        <Animated.View entering={FadeInDown.duration(400)} className="bg-card rounded-2xl p-4 mb-4 flex-row items-center" style={{ borderCurve: 'continuous' }}>
          <View className="flex-1">
            <Text className="text-xs text-muted-foreground">今日专注</Text>
            <Text className="text-2xl font-bold text-foreground mt-0.5">
              {Math.floor(todayMinutes / 60) > 0 ? `${Math.floor(todayMinutes / 60)}小时` : ''}
              {todayMinutes % 60}分钟
            </Text>
            <Text className="text-[11px] text-muted-foreground mt-0.5">完成 {todaySessions.length} 次专注会话</Text>
          </View>
          <View className="w-12 h-12 rounded-full items-center justify-center" style={{ backgroundColor: 'hsl(342 42% 52% / 0.12)' }}>
            <Target size={22} color="hsl(342 42% 52%)" />
          </View>
        </Animated.View>

        {/* 计时器 */}
        <View className="items-center mb-5">
          <View style={{ width: SIZE, height: SIZE }} className="items-center justify-center">
            <Svg width={SIZE} height={SIZE}>
              <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke="hsl(340 16% 90%)" strokeWidth={STROKE} fill="none" />
              <Circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={R}
                stroke="hsl(342 42% 52%)"
                strokeWidth={STROKE}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={CIRC}
                strokeDashoffset={CIRC * (1 - progress)}
                transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
              />
            </Svg>
            <View className="absolute items-center">
              <Text className="text-4xl font-bold text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
                {phase === 'idle' ? formatClock(duration * 60) : formatClock(remaining)}
              </Text>
              <Text className="text-xs text-muted-foreground mt-1">
                {phase === 'idle' ? '准备开始' : phase === 'finished' ? '专注完成' : isRunning ? '专注中' : '已暂停'}
              </Text>
            </View>
          </View>
        </View>

        {phase === 'finished' ? (
          /* Focus End EMA */
          <View className="gap-4">
            <View className="bg-card rounded-2xl p-5" style={{ borderCurve: 'continuous' }}>
              <Text className="text-sm font-bold text-foreground mb-3">专注后精力如何？</Text>
              <View className="items-center mb-3">
                <Text className="text-3xl font-bold" style={{ color: 'hsl(342 42% 52%)' }}>{energyEnd}</Text>
              </View>
              <View className="h-3 rounded-full overflow-hidden mb-3" style={{ backgroundColor: 'hsl(340 16% 94%)' }}>
                <View className="h-full rounded-full" style={{ width: `${energyEnd}%`, backgroundColor: 'hsl(342 42% 52%)' }} />
              </View>
              <View className="flex-row items-center justify-between">
                <Pressable onPress={() => setEnergyEnd((v) => Math.max(0, v - 5))} className="w-10 h-10 rounded-full bg-muted items-center justify-center active:opacity-70">
                  <Minus size={18} color="hsl(340 10% 44%)" />
                </Pressable>
                <Pressable onPress={() => setEnergyEnd((v) => Math.min(100, v + 5))} className="w-10 h-10 rounded-full bg-muted items-center justify-center active:opacity-70">
                  <Plus size={18} color="hsl(340 10% 44%)" />
                </Pressable>
              </View>
            </View>
            <Pressable onPress={confirmEnd} className="rounded-xl py-3.5 items-center active:opacity-80" style={{ backgroundColor: 'hsl(342 42% 52%)' }}>
              <Text className="text-sm font-semibold text-white">保存并记录</Text>
            </Pressable>
          </View>
        ) : phase === 'idle' ? (
          <View className="gap-4">
            {/* 精力推荐 */}
            <View className="rounded-2xl p-4" style={{ backgroundColor: 'hsl(342 42% 52% / 0.1)', borderCurve: 'continuous' }}>
              <Text className="text-xs font-semibold" style={{ color: 'hsl(342 42% 52%)' }}>精力推荐</Text>
              <Text className="text-xs text-muted-foreground mt-1 leading-5">{recommendation.reason}</Text>
              {recommendation.suggestRest && (
                <Text className="text-[11px] mt-1" style={{ color: 'hsl(18 72% 62%)' }}>建议先短暂休息，再开始专注</Text>
              )}
            </View>

            {/* 时长选择 */}
            <View>
              <Text className="text-xs font-semibold text-foreground mb-2">专注时长（分钟）</Text>
              <View className="flex-row flex-wrap gap-2">
                {FOCUS_PRESETS.map((p) => (
                  <Pressable
                    key={p}
                    onPress={() => setDuration(p)}
                    className={`px-4 py-2 rounded-xl border ${duration === p ? '' : 'border-border'}`}
                    style={duration === p ? { backgroundColor: 'hsl(342 42% 52%)', borderColor: 'hsl(342 42% 52%)' } : undefined}
                  >
                    <Text className={`text-xs font-medium ${duration === p ? 'text-white' : 'text-muted-foreground'}`}>{p}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* 背景音 */}
            <View>
              <Text className="text-xs font-semibold text-foreground mb-2">背景音（可选）</Text>
              <Pressable
                onPress={() => setShowPicker(true)}
                className="flex-row items-center justify-between bg-card rounded-xl px-4 py-3 border border-border active:opacity-80"
                style={{ borderCurve: 'continuous' }}
              >
                <View className="flex-row items-center gap-2">
                  <Music size={16} color="hsl(342 42% 52%)" />
                  <Text className="text-xs text-foreground">
                    {ambientKey ? AMBIENT_SOUNDS.find((s) => s.key === ambientKey)?.name : '无（保持安静）'}
                  </Text>
                </View>
                <Text className="text-xs text-muted-foreground">选择 ›</Text>
              </Pressable>
            </View>

            {/* 任务关联 */}
            <View>
              <Text className="text-xs font-semibold text-foreground mb-2">关联任务（可选）</Text>
              {todayTasks.length === 0 ? (
                <Text className="text-xs text-muted-foreground">今天暂无任务，可直接开始专注</Text>
              ) : (
                <View className="flex-row flex-wrap gap-2">
                  {todayTasks.map((t) => (
                    <Pressable
                      key={t.id}
                      onPress={() => setTaskId(taskId === t.id ? null : t.id)}
                      className={`px-3 py-2 rounded-xl border ${taskId === t.id ? '' : 'border-border'}`}
                      style={taskId === t.id ? { backgroundColor: 'hsl(18 72% 62% / 0.15)', borderColor: 'hsl(18 72% 62%)' } : undefined}
                    >
                      <Text className={`text-xs ${taskId === t.id ? 'text-foreground font-medium' : 'text-muted-foreground'}`} numberOfLines={1}>{t.title}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>

            <Pressable onPress={start} className="active:opacity-90">
              <LinearGradient
                colors={['hsl(342 42% 52%)', 'hsl(342 42% 60%)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="rounded-xl py-4 flex-row items-center justify-center gap-2"
              >
                <Play size={18} color="#ffffff" fill="#ffffff" />
                <Text className="text-sm font-semibold text-white">开始专注 {duration} 分钟</Text>
              </LinearGradient>
            </Pressable>
          </View>
        ) : (
          /* 运行中 / 暂停 */
          <View className="flex-row items-center justify-center gap-4">
            {phase === 'running' ? (
              <Pressable onPress={pause} className="px-6 py-3.5 rounded-full bg-card border border-border flex-row items-center gap-2 active:opacity-70">
                <Pause size={18} color="hsl(340 10% 44%)" />
                <Text className="text-sm font-medium text-foreground">暂停</Text>
              </Pressable>
            ) : (
              <Pressable onPress={resume} className="px-6 py-3.5 rounded-full flex-row items-center gap-2 active:opacity-80" style={{ backgroundColor: 'hsl(342 42% 52%)' }}>
                <Play size={18} color="#ffffff" fill="#ffffff" />
                <Text className="text-sm font-semibold text-white">继续</Text>
              </Pressable>
            )}
            <Pressable onPress={endEarly} className="px-6 py-3.5 rounded-full bg-card border border-border flex-row items-center gap-2 active:opacity-70">
              <Square size={16} color="hsl(340 10% 44%)" />
              <Text className="text-sm font-medium text-foreground">结束</Text>
            </Pressable>
          </View>
        )}

        {/* 历史记录 */}
        {phase === 'idle' && sessions.length > 0 && (
          <View className="mt-6">
            <Text className="text-xs font-semibold text-foreground mb-2">最近专注</Text>
            <View className="gap-2">
              {sessions.slice(0, 5).map((s) => {
                const delta = s.energy_end != null ? s.energy_end - s.energy_start : null;
                return (
                  <View key={s.id} className="bg-card rounded-xl p-3 flex-row items-center" style={{ borderCurve: 'continuous' }}>
                    <View className="w-9 h-9 rounded-full items-center justify-center mr-3" style={{ backgroundColor: 'hsl(342 42% 52% / 0.12)' }}>
                      <Check size={16} color="hsl(342 42% 52%)" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-xs font-medium text-foreground" numberOfLines={1}>{s.task_title || '自由专注'}</Text>
                      <Text className="text-[10px] text-muted-foreground">{toLocalDateString(new Date(s.started_at))} · {s.duration_minutes} 分钟</Text>
                    </View>
                    {delta != null && (
                      <Text className={`text-xs font-semibold ${delta >= 0 ? '' : ''}`} style={{ color: delta >= 0 ? 'hsl(342 42% 52%)' : 'hsl(18 72% 62%)' }}>
                        {delta >= 0 ? '+' : ''}{delta}
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      {/* 背景音选择弹窗 */}
      <Modal visible={showPicker} transparent animationType="slide" onRequestClose={() => setShowPicker(false)}>
        <Pressable className="flex-1 bg-black/40 justify-end" onPress={() => setShowPicker(false)}>
          <Pressable className="bg-background rounded-t-3xl px-5 pt-5 pb-8" style={{ borderCurve: 'continuous' }} onPress={() => {}}>
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-base font-bold text-foreground">选择背景音</Text>
              <Pressable onPress={() => setShowPicker(false)} className="w-8 h-8 rounded-full items-center justify-center bg-muted">
                <X size={18} color="hsl(340 10% 44%)" />
              </Pressable>
            </View>
            <View className="gap-2">
              <Pressable
                onPress={() => selectSound(null)}
                className={`flex-row items-center justify-between rounded-xl px-4 py-3 ${ambientKey === null ? '' : 'bg-card'}`}
                style={ambientKey === null ? { backgroundColor: 'hsl(342 42% 52% / 0.12)' } : undefined}
              >
                <Text className={`text-sm ${ambientKey === null ? 'text-primary font-medium' : 'text-foreground'}`}>无（保持安静）</Text>
                {ambientKey === null && <Check size={16} color="hsl(342 42% 52%)" />}
              </Pressable>
              {AMBIENT_SOUNDS.map((s) => {
                const active = ambientKey === s.key;
                const Icon = s.icon;
                return (
                  <Pressable
                    key={s.key}
                    onPress={() => selectSound(s.key)}
                    className={`flex-row items-center justify-between rounded-xl px-4 py-3 ${active ? '' : 'bg-card'}`}
                    style={active ? { backgroundColor: 'hsl(342 42% 52% / 0.12)' } : undefined}
                  >
                    <View className="flex-row items-center gap-2">
                      <Icon size={16} color="hsl(342 42% 52%)" />
                      <Text className={`text-sm ${active ? 'text-primary font-medium' : 'text-foreground'}`}>{s.name}</Text>
                    </View>
                    {active && <Check size={16} color="hsl(342 42% 52%)" />}
                  </Pressable>
                );
              })}
            </View>
            <View className="mt-5">
              <View className="flex-row items-center gap-2 mb-2">
                <Volume2 size={14} color="hsl(340 10% 44%)" />
                <Text className="text-xs font-medium text-foreground">音量</Text>
              </View>
              <View className="flex-row gap-2">
                {[0.3, 0.6, 0.95].map((v) => {
                  const on = Math.abs(volume - v) < 0.05;
                  return (
                    <Pressable
                      key={v}
                      onPress={() => changeVolume(v)}
                      className={`flex-1 py-2.5 rounded-xl items-center ${on ? '' : 'bg-card'}`}
                      style={on ? { backgroundColor: 'hsl(342 42% 52%)' } : undefined}
                    >
                      <Text className={`text-xs ${on ? 'text-white font-medium' : 'text-muted-foreground'}`}>
                        {v === 0.3 ? '小' : v === 0.6 ? '中' : '大'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}