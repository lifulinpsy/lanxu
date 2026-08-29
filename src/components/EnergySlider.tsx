import { useState } from 'react';
import { LayoutChangeEvent, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';

interface Props {
  value: number;
  onChange: (v: number) => void;
}

// 0-100 可拖拽精力滑杆（Pan 手势，跨平台一致，修复 NaN 与无法拖动）
export function EnergySlider({ value, onChange }: Props) {
  const [width, setWidth] = useState(0);

  const clamp = (raw: number) => {
    const v = Math.round(raw);
    if (Number.isNaN(v)) return 0;
    return Math.max(0, Math.min(100, v));
  };

  const commit = (clientX: number) => {
    if (width <= 0) return;
    const ratio = Math.max(0, Math.min(1, clientX / width));
    onChange(clamp(ratio * 100));
  };

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      runOnJS(commit)(e.x);
    })
    .onBegin((e) => {
      runOnJS(commit)(e.x);
    });

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const safeValue = clamp(value);
  const color = safeValue >= 70 ? 'hsl(342 42% 52%)' : safeValue >= 40 ? 'hsl(18 72% 62%)' : 'hsl(350 62% 55%)';

  return (
    <View>
      <View className="flex-row items-end justify-between mb-3">
        <Text className="text-sm text-muted-foreground">当前精力</Text>
        <Text className="text-4xl font-bold" style={{ color }}>{safeValue}</Text>
      </View>

      <GestureDetector gesture={pan}>
        <View onLayout={onLayout} className="h-10 justify-center">
          <View className="h-2.5 bg-muted rounded-full overflow-hidden">
            <View className="h-full rounded-full" style={{ width: `${safeValue}%`, backgroundColor: color }} />
          </View>
          <View
            className="absolute w-6 h-6 rounded-full bg-card border-2"
            style={{
              left: `${safeValue}%`,
              marginLeft: -12,
              borderColor: color,
              shadowColor: '#000',
              shadowOpacity: 0.15,
              shadowRadius: 4,
              shadowOffset: { width: 0, height: 2 },
            }}
          />
        </View>
      </GestureDetector>

      <View className="flex-row justify-between mt-1">
        <Text className="text-xs text-muted-foreground">疲惫</Text>
        <Text className="text-xs text-muted-foreground">精力充沛</Text>
      </View>
    </View>
  );
}