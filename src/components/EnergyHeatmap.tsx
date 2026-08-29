import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { toLocalDateString } from '@/lib/date-utils';
import type { EmaRecord } from '@/types/types';

const HOUR_START = 6;
const HOUR_END = 23;
const DAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

function colorFor(energy: number | null): string {
  if (energy === null) return 'hsl(340 12% 90%)';
  if (energy >= 70) return 'hsl(342 55% 55%)';
  if (energy >= 40) return 'hsl(342 38% 76%)';
  return 'hsl(30 40% 90%)';
}

// 计算本周周一
function mondayOf(d: Date): Date {
  const date = new Date(d);
  const day = (date.getDay() + 6) % 7; // 周一=0
  date.setDate(date.getDate() - day);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function EnergyHeatmap({ data }: { data: EmaRecord[] }) {
  const hours = useMemo(() => {
    const arr: number[] = [];
    for (let h = HOUR_START; h <= HOUR_END; h++) arr.push(h);
    return arr;
  }, []);

  // grid[dayIndex][hourIndex] = 平均精力 | null
  const grid = useMemo(() => {
    const monday = mondayOf(new Date());
    const buckets: (Map<number, { sum: number; count: number }>)[] = [];
    for (let d = 0; d < 7; d++) buckets.push(new Map());

    for (const e of data) {
      const t = new Date(e.created_at);
      const dayDiff = Math.floor((t.getTime() - monday.getTime()) / 86400000);
      if (dayDiff < 0 || dayDiff > 6) continue;
      const h = t.getHours();
      if (h < HOUR_START || h > HOUR_END) continue;
      const m = buckets[dayDiff].get(h) ?? { sum: 0, count: 0 };
      m.sum += e.energy;
      m.count += 1;
      buckets[dayDiff].set(h, m);
    }

    return buckets.map((b) =>
      hours.map((h) => {
        const v = b.get(h);
        return v ? Math.round(v.sum / v.count) : null;
      }),
    );
  }, [data, hours]);

  const todayStr = toLocalDateString(new Date());

  return (
    <View>
      <View className="flex-row items-center mb-2">
        <View className="w-7" />
        {hours.map((h) => (
          <View key={h} className="flex-1 items-center">
            <Text className="text-[8px] text-muted-foreground">{h % 3 === 0 ? `${h}` : ''}</Text>
          </View>
        ))}
      </View>
      {grid.map((row, di) => {
        const dayDate = new Date(mondayOf(new Date()).getTime() + di * 86400000);
        const isToday = toLocalDateString(dayDate) === todayStr;
        return (
          <View key={di} className="flex-row items-center mb-[3px]">
            <View className="w-7 items-center">
              <Text className={`text-[10px] ${isToday ? 'text-primary font-bold' : 'text-muted-foreground'}`}>
                {DAY_LABELS[di]}
              </Text>
            </View>
            {row.map((energy, hi) => (
              <View key={hi} className="flex-1 px-[1px]">
                <View
                  className="rounded-[3px]"
                  style={{ backgroundColor: colorFor(energy), height: 18, borderCurve: 'continuous' }}
                />
              </View>
            ))}
          </View>
        );
      })}
      {/* 图例 */}
      <View className="flex-row items-center justify-end gap-3 mt-2">
        <View className="flex-row items-center gap-1">
          <View className="w-3 h-3 rounded-[2px]" style={{ backgroundColor: 'hsl(342 55% 55%)' }} />
          <Text className="text-[9px] text-muted-foreground">高</Text>
        </View>
        <View className="flex-row items-center gap-1">
          <View className="w-3 h-3 rounded-[2px]" style={{ backgroundColor: 'hsl(342 38% 76%)' }} />
          <Text className="text-[9px] text-muted-foreground">中</Text>
        </View>
        <View className="flex-row items-center gap-1">
          <View className="w-3 h-3 rounded-[2px]" style={{ backgroundColor: 'hsl(30 40% 90%)' }} />
          <Text className="text-[9px] text-muted-foreground">低</Text>
        </View>
        <View className="flex-row items-center gap-1">
          <View className="w-3 h-3 rounded-[2px]" style={{ backgroundColor: 'hsl(340 12% 90%)' }} />
          <Text className="text-[9px] text-muted-foreground">无数据</Text>
        </View>
      </View>
    </View>
  );
}