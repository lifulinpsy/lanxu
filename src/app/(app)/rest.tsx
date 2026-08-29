import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Minus, Plus, Wind, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { insertRestSession } from '@/db/api';
import { useAppData } from '@/lib/app-context';

type Phase = 'inhale' | 'hold' | 'exhale';
const PHASE_DURATION: Record<Phase, number> = { inhale: 4000, hold: 4000, exhale: 6000 };
const PHASE_TEXT: Record<Phase, string> = { inhale: '吸气', hold: '屏息', exhale: '呼气' };
const PHASE_SCALE: Record<Phase, number> = { inhale: 1.5, hold: 1.5, exhale: 1 };

const SEQUENCE: Phase[] = ['inhale', 'hold', 'exhale'];

export default function RestScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAppData();
  const [scale, setScale] = useState(1);
  const phaseIndex = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [mode, setMode] = useState<'idle' | 'breathing' | 'relaxation'>('idle');
  const [phase, setPhase] = useState<Phase>('inhale');
  const [cycle, setCycle] = useState(0);
  const [totalCycles, setTotalCycles] = useState(5);
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef<number>(0);

  const animatedStyle = { transform: [{ scale }] };

  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const finish = useCallback(async () => {
    stop();
    const now = Date.now();
    const seconds = Math.max(1, Math.round((now - startRef.current) / 1000));
    if (profile) {
      try {
        await insertRestSession({
          user_id: profile.id,
          rest_type: mode === 'relaxation' ? 'relaxation' : 'breathing',
          duration_seconds: seconds,
          started_at: new Date(startRef.current).toISOString(),
          ended_at: new Date(now).toISOString(),
        });
      } catch (e) {
        console.error('保存休息记录失败', e);
      }
    }
    setMode('idle');
    setPhase('inhale');
    setCycle(0);
    setElapsed(0);
    setScale(1);
  }, [profile, mode, stop]);

  const runCycle = useCallback(() => {
    const p = SEQUENCE[phaseIndex.current];
    setPhase(p);
    setScale(PHASE_SCALE[p]);
    timer.current = setTimeout(() => {
      phaseIndex.current += 1;
      if (phaseIndex.current >= SEQUENCE.length) {
        phaseIndex.current = 0;
        setCycle((c) => {
          const next = c + 1;
          if (next >= totalCycles) {
            finish();
            return next;
          }
          return next;
        });
      }
      runCycle();
    }, PHASE_DURATION[p]);
  }, [totalCycles, finish]);

  const start = useCallback((m: 'breathing' | 'relaxation') => {
    startRef.current = Date.now();
    phaseIndex.current = 0;
    setCycle(0);
    setElapsed(0);
    setMode(m);
    setPhase('inhale');
    setScale(PHASE_SCALE.inhale);
    timer.current = setTimeout(() => {
      phaseIndex.current = 1;
      runCycle();
    }, PHASE_DURATION.inhale);
  }, [runCycle]);

  // 计时
  useEffect(() => {
    if (mode === 'idle') return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [mode]);

  useFocusEffect(useCallback(() => () => stop(), [stop]));

  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top + 8 }} className="px-5 flex-row items-center justify-between">
        <Text className="text-lg font-bold text-foreground">深度休息</Text>
        <Pressable onPress={() => router.back()} className="w-8 h-8 rounded-full bg-muted items-center justify-center">
          <X size={18} color="hsl(340 10% 44%)" />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
        {mode === 'idle' ? (
          <View className="gap-4">
            <View className="bg-card rounded-2xl p-5" style={{ borderCurve: 'continuous' }}>
              <Text className="text-sm font-bold text-foreground mb-1">状态偏低时，先休息一下</Text>
              <Text className="text-xs text-muted-foreground leading-6">
                跟随呼吸引导，让身心慢慢放松。一次完整的呼吸循环约 14 秒，建议进行 5 次。
              </Text>
            </View>

            {/* 呼吸引导 */}
            <Pressable onPress={() => start('breathing')} className="active:opacity-90">
              <LinearGradient
                colors={['hsl(265 45% 66%)', 'hsl(342 42% 62%)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="rounded-2xl p-6 items-center"
                style={{ borderCurve: 'continuous' }}
              >
                <View className="w-14 h-14 rounded-full bg-white/25 items-center justify-center mb-3">
                  <Wind size={26} color="#ffffff" />
                </View>
                <Text className="text-base font-bold text-white">呼吸引导</Text>
                <Text className="text-xs text-white/85 mt-1">吸气 4 秒 · 屏息 4 秒 · 呼气 6 秒</Text>
              </LinearGradient>
            </Pressable>

            {/* 循环次数 */}
            <View className="bg-card rounded-2xl p-4 flex-row items-center justify-between" style={{ borderCurve: 'continuous' }}>
              <Text className="text-xs text-muted-foreground">呼吸循环次数</Text>
              <View className="flex-row items-center gap-4">
                <Pressable onPress={() => setTotalCycles((c) => Math.max(1, c - 1))} className="w-8 h-8 rounded-full bg-muted items-center justify-center active:opacity-70">
                  <Minus size={16} color="hsl(340 10% 44%)" />
                </Pressable>
                <Text className="text-base font-bold text-foreground w-6 text-center">{totalCycles}</Text>
                <Pressable onPress={() => setTotalCycles((c) => Math.min(15, c + 1))} className="w-8 h-8 rounded-full bg-muted items-center justify-center active:opacity-70">
                  <Plus size={16} color="hsl(340 10% 44%)" />
                </Pressable>
              </View>
            </View>

            {/* 放松引导 */}
            <Pressable onPress={() => start('relaxation')} className="active:opacity-90">
              <View className="bg-card rounded-2xl p-6 items-center border border-border" style={{ borderCurve: 'continuous' }}>
                <View className="w-14 h-14 rounded-full items-center justify-center mb-3" style={{ backgroundColor: 'hsl(342 42% 52% / 0.12)' }}>
                  <Text className="text-xl">🌿</Text>
                </View>
                <Text className="text-base font-bold text-foreground">放松引导</Text>
                <Text className="text-xs text-muted-foreground mt-1">跟随舒缓文案，放松肩膀与思绪</Text>
              </View>
            </Pressable>
          </View>
        ) : (
          <View className="items-center pt-8">
            <Animated.View
              style={[{ width: 220, height: 220, transitionProperty: 'transform', transitionDuration: '4s' }, animatedStyle]}
              className="rounded-full items-center justify-center"
            >
              <LinearGradient
                colors={mode === 'breathing' ? ['hsl(265 45% 66%)', 'hsl(342 42% 62%)'] : ['hsl(342 42% 56%)', 'hsl(18 72% 62%)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="w-full h-full rounded-full items-center justify-center"
              >
                <Text className="text-2xl font-bold text-white">{mode === 'breathing' ? PHASE_TEXT[phase] : '放松'}</Text>
                <Text className="text-xs text-white/85 mt-2">{mode === 'breathing' ? `第 ${Math.min(cycle + 1, totalCycles)} / ${totalCycles} 次` : '慢慢呼吸'}</Text>
              </LinearGradient>
            </Animated.View>

            <Text className="text-3xl font-bold text-foreground mt-10" style={{ fontVariant: ['tabular-nums'] }}>
              {mm}:{ss}
            </Text>
            <Text className="text-xs text-muted-foreground mt-1">已休息时长</Text>

            <Pressable onPress={finish} className="mt-10 px-10 py-3.5 rounded-full bg-primary active:opacity-80">
              <Text className="text-sm font-semibold text-primary-foreground">结束休息</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}