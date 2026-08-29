import { useEffect } from 'react';
import { Text as RNText, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop, Line, Text } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import type { EnergyForecast } from '@/types/types';
import { PHASE_LABEL } from '@/lib/cycle';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface Props {
  forecast: EnergyForecast;
  height?: number;
}

// 精力曲线：渐变描边 + 填充 + 当前时间脉动虚线
export function EnergyCurve({ forecast, height = 170 }: Props) {
  const width = 320;
  const padX = 16;
  const padY = 18;
  const curve = forecast.curve;
  const dash = useSharedValue(0);

  useEffect(() => {
    dash.value = withRepeat(withTiming(1, { duration: 1200, easing: Easing.linear }), -1, false);
  }, [dash]);

  const dashStyle = useAnimatedProps(() => ({
    strokeDashoffset: -dash.value * 16,
  }));

  if (curve.length < 2) return null;

  const now = new Date();
  const startTime = now.getTime();
  const endTime = curve[curve.length - 1].time.getTime();
  const span = Math.max(1, endTime - startTime);

  const xFor = (t: number) => padX + ((t - startTime) / span) * (width - padX * 2);
  const yFor = (e: number) => padY + (1 - e / 100) * (height - padY * 2);

  const points = curve.map((p) => ({ x: xFor(p.time.getTime()), y: yFor(p.energy) }));

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }

  const areaPath = `${d} L ${points[points.length - 1].x} ${height - padY} L ${points[0].x} ${height - padY} Z`;
  const nowX = xFor(now.getTime());
  const nowY = yFor(curve[0].energy);
  const cycle = forecast.cycle;

  return (
    <View>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="energyFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="hsl(342 42% 52%)" stopOpacity="0.28" />
            <Stop offset="100%" stopColor="hsl(342 42% 52%)" stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="energyStroke" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor="hsl(342 42% 52%)" />
            <Stop offset="55%" stopColor="hsl(342 42% 60%)" />
            <Stop offset="100%" stopColor="hsl(18 72% 62%)" />
          </LinearGradient>
        </Defs>
        <Path d={areaPath} fill="url(#energyFill)" />
        <Path d={d} stroke="url(#energyStroke)" strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {/* 当前时间脉动虚线 */}
        <AnimatedPath
          animatedProps={dashStyle}
          d={`M ${nowX} ${padY} L ${nowX} ${height - padY}`}
          stroke="hsl(18 72% 62%)"
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />
        {/* 经期阶段影响标注 */}
        {cycle && (
          <>
            <Circle cx={padX + 4} cy={height - 6} r={3} fill="hsl(342 55% 55%)" />
            <TextTag x={padX + 12} y={height - 9} text={`${PHASE_LABEL[cycle.phase]}${cycle.energyAdjustment !== 0 ? ` ${cycle.energyAdjustment > 0 ? '+' : ''}${cycle.energyAdjustment}` : ''}`} />
          </>
        )}
        {/* 当前点 */}
        <Circle cx={nowX} cy={nowY} r={4} fill="hsl(18 72% 62%)" />
      </Svg>
      <View className="flex-row justify-between px-2 mt-1">
        <RNText className="text-xs text-muted-foreground">现在</RNText>
        <RNText className="text-xs text-muted-foreground">
          {curve[curve.length - 1].time.getHours()}:{String(curve[curve.length - 1].time.getMinutes()).padStart(2, '0')}
        </RNText>
      </View>
    </View>
  );
}

function Circle({ cx, cy, r, fill }: { cx: number; cy: number; r: number; fill: string }) {
  return <Path d={`M ${cx} ${cy} m -${r},0 a ${r},${r} 0 1,0 ${r * 2},0 a ${r},${r} 0 1,0 -${r * 2},0`} fill={fill} />;
}

function TextTag({ x, y, text }: { x: number; y: number; text: string }) {
  return <Text x={x} y={y} fontSize={10} fill="hsl(340 10% 44%)" >{text}</Text>;
}