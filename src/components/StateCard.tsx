import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Activity, Droplets } from 'lucide-react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { energyLevelColor, energyLevelLabel } from '@/lib/pem';
import { PHASE_LABEL } from '@/lib/cycle';
import { relativeTime } from '@/lib/date-utils';
import type { EnergyForecast } from '@/types/types';

const AnimatedView = Animated.View;

interface Props {
  forecast: EnergyForecast;
  latestEmaAt?: string | null;
  onQuickCalibrate?: () => void;
}

export function StateCard({ forecast, latestEmaAt, onQuickCalibrate }: Props) {
  const { currentEnergy, confidence, source } = forecast;
  const color = energyLevelColor(currentEnergy);
  const lowConfidence = confidence < 0.55;

  const flow = useSharedValue(0);
  const ring = useSharedValue(0);

  useEffect(() => {
    flow.value = withRepeat(withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.ease) }), -1, true);
    ring.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [flow, ring]);

  const flowStyle = useAnimatedStyle(() => ({
    opacity: 0.4 + flow.value * 0.4,
    transform: [{ scale: 0.85 + flow.value * 0.3 }],
  }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.5 - ring.value * 0.4,
    transform: [{ scale: 1 + ring.value * 0.5 }],
  }));

  return (
    <View className="rounded-2xl overflow-hidden shadow-sm shadow-black/5" style={{ borderCurve: 'continuous' }}>
      <LinearGradient
        colors={['hsl(342 45% 40%)', 'hsl(342 42% 48%)', 'hsl(342 45% 42%)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ padding: 20 }}
      >
        {/* 流动光晕 */}
        <AnimatedView
          pointerEvents="none"
          style={[
            { position: 'absolute', width: 200, height: 200, borderRadius: 9999, backgroundColor: 'rgba(180,220,190,0.18)', top: -60, right: -40 },
            flowStyle,
          ]}
        />

        <View className="flex-row items-end justify-between">
          <View>
            <Text className="text-sm text-white/70 mb-1">当前精力</Text>
            <View className="flex-row items-end gap-1">
              <View className="w-16 h-16 items-center justify-center">
                <AnimatedView
                  pointerEvents="none"
                  style={[
                    { position: 'absolute', width: 60, height: 60, borderRadius: 9999, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.5)' },
                    ringStyle,
                  ]}
                />
                <Text className="text-5xl font-bold text-white">{currentEnergy}</Text>
              </View>
              <Text className="text-base text-white/60 mb-2">/100</Text>
            </View>
            <Text className="text-sm font-medium mt-1 text-white/90">{energyLevelLabel(currentEnergy)}</Text>
          </View>
          <View className="items-end">
            <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}>
              <Text className="text-xs text-white/80">{source}</Text>
            </View>
            <Text className="text-xs text-white/60 mt-1">
              {latestEmaAt ? relativeTime(latestEmaAt) : '尚未记录'}
            </Text>
          </View>
        </View>

        {/* 经期阶段标签 */}
        {forecast.cycle && (
          <View className="self-start mt-3 px-2.5 py-1 rounded-full flex-row items-center gap-1" style={{ backgroundColor: 'rgba(217,119,54,0.15)' }}>
            <Droplets size={11} color="hsl(18 72% 62%)" />
            <Text className="text-[11px] font-medium" style={{ color: 'hsl(18 72% 62%)' }}>
              {PHASE_LABEL[forecast.cycle.phase]} · 第 {forecast.cycle.cycleDay} 天
              {forecast.cycle.energyAdjustment !== 0 ? ` · 精力${forecast.cycle.energyAdjustment > 0 ? '+' : ''}${forecast.cycle.energyAdjustment}` : ''}
            </Text>
          </View>
        )}

        {/* 置信度条 */}
        <View className="mt-4">
          <View className="flex-row justify-between mb-1">
            <Text className="text-xs text-white/70">预测置信度</Text>
            <Text className="text-xs text-white/70">{Math.round(confidence * 100)}%</Text>
          </View>
          <View className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}>
            <View className="h-full rounded-full" style={{ width: `${Math.round(confidence * 100)}%`, backgroundColor: color }} />
          </View>
        </View>

        {lowConfidence && onQuickCalibrate && (
          <Pressable
            onPress={onQuickCalibrate}
            className="mt-3 flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl active:opacity-80"
            android_ripple={{ color: 'rgba(217,119,54,0.25)' }}
            style={{ backgroundColor: 'rgba(217,119,54,0.18)', borderWidth: 1, borderColor: 'rgba(217,119,54,0.5)' }}
          >
            <Activity size={16} color="hsl(18 72% 62%)" />
            <Text className="text-sm font-medium" style={{ color: 'hsl(18 72% 62%)' }}>快速确认一下？</Text>
          </Pressable>
        )}
      </LinearGradient>
    </View>
  );
}