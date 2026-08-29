// 创意动效背景：流动渐变 + 漂浮光晕 + 澜波（呼应「澜序」品牌）
import { useEffect } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

const AnimatedView = Animated.View;

const WAVE_PATH =
  'M0,120 Q90,60 180,120 T360,120 T540,120 T720,120 T900,120 T1080,120 T1260,120 T1440,120 L1440,220 L0,220 Z';

export function AnimatedBackground() {
  const orb1 = useSharedValue(0);
  const orb2 = useSharedValue(0);
  const orb3 = useSharedValue(0);
  const wave1 = useSharedValue(0);
  const wave2 = useSharedValue(0);
  const glow = useSharedValue(0);

  useEffect(() => {
    const loop = (sv: SharedValue<number>, dur: number) =>
      withRepeat(withTiming(1, { duration: dur, easing: Easing.inOut(Easing.ease) }), -1, true);
    orb1.value = loop(orb1, 7000);
    orb2.value = loop(orb2, 9000);
    orb3.value = loop(orb3, 8000);
    glow.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.ease) }), -1, true);
    wave1.value = withRepeat(withTiming(1, { duration: 9000, easing: Easing.linear }), -1, false);
    wave2.value = withRepeat(withTiming(1, { duration: 13000, easing: Easing.linear }), -1, false);
  }, [orb1, orb2, orb3, wave1, wave2, glow]);

  const orb1Style = useAnimatedStyle(() => ({
    transform: [{ translateY: -30 + orb1.value * 60 }, { translateX: -15 + orb1.value * 30 }],
    opacity: 0.5 + orb1.value * 0.4,
  }));
  const orb2Style = useAnimatedStyle(() => ({
    transform: [{ translateY: 20 - orb2.value * 50 }, { translateX: 10 - orb2.value * 25 }],
    opacity: 0.4 + orb2.value * 0.4,
  }));
  const orb3Style = useAnimatedStyle(() => ({
    transform: [{ translateY: -10 + orb3.value * 40 }, { translateX: -20 + orb3.value * 40 }],
    opacity: 0.35 + orb3.value * 0.35,
  }));
  const wave1Style = useAnimatedStyle(() => ({ transform: [{ translateX: -wave1.value * 360 }] }));
  const wave2Style = useAnimatedStyle(() => ({ transform: [{ translateX: -wave2.value * 360 }] }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: 0.35 + glow.value * 0.4, transform: [{ scale: 0.9 + glow.value * 0.25 }] }));

  return (
    <View pointerEvents="none" className="absolute inset-0 overflow-hidden">
      <LinearGradient
        colors={['hsl(342 45% 34%)', 'hsl(342 45% 44%)', 'hsl(342 45% 40%)']}
        style={{ flex: 1 }}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* 中央光晕 */}
      <AnimatedView
        style={[
          { position: 'absolute', alignSelf: 'center', top: '32%', width: 320, height: 320, borderRadius: 9999, backgroundColor: 'rgba(180,220,190,0.22)' },
          glowStyle,
        ]}
      />

      {/* 漂浮光晕 */}
      <AnimatedView
        style={[
          { position: 'absolute', width: 220, height: 220, borderRadius: 9999, backgroundColor: 'rgba(217,119,54,0.20)', top: 60, left: -50 },
          orb1Style,
        ]}
      />
      <AnimatedView
        style={[
          { position: 'absolute', width: 180, height: 180, borderRadius: 9999, backgroundColor: 'rgba(120,200,170,0.18)', top: 180, right: -40 },
          orb2Style,
        ]}
      />
      <AnimatedView
        style={[
          { position: 'absolute', width: 140, height: 140, borderRadius: 9999, backgroundColor: 'rgba(90,170,210,0.16)', bottom: 240, left: 30 },
          orb3Style,
        ]}
      />

      {/* 底部澜波 */}
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 240 }}>
        <AnimatedView style={[{ position: 'absolute', bottom: 0, left: -360, width: '300%', height: '100%' }, wave2Style]}>
          <Svg width="100%" height="100%" viewBox="0 0 1440 220" preserveAspectRatio="none">
            <Path d={WAVE_PATH} fill="rgba(255,255,255,0.05)" />
          </Svg>
        </AnimatedView>
        <AnimatedView style={[{ position: 'absolute', bottom: 0, left: -360, width: '300%', height: '100%' }, wave1Style]}>
          <Svg width="100%" height="100%" viewBox="0 0 1440 220" preserveAspectRatio="none">
            <Path d={WAVE_PATH} fill="rgba(255,255,255,0.08)" />
          </Svg>
        </AnimatedView>
      </View>
    </View>
  );
}