import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { CalendarPlus, ChevronRight, Compass } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useAppData } from '@/lib/app-context';
import { LOAD_TYPE_LABEL, toLocalDateString } from '@/lib/date-utils';
import type { Task, TaskStatus } from '@/types/types';

const STATUS_FILTERS: { key: TaskStatus | 'all'; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'todo', label: '待办' },
  { key: 'in_progress', label: '进行中' },
  { key: 'done', label: '已完成' },
  { key: 'skipped', label: '跳过' },
];

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: '待办',
  in_progress: '进行中',
  done: '已完成',
  skipped: '跳过',
};

export default function PlanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { tasks, loading, refresh } = useAppData();
  const [filter, setFilter] = useState<TaskStatus | 'all'>('all');
  const [selectedDate, setSelectedDate] = useState(toLocalDateString(new Date()));

  useFocusEffect(useCallback(() => {
    refresh();
  }, [refresh]));

  const filtered = useMemo(() => {
    return tasks
      .filter((t) => (filter === 'all' ? true : t.status === filter))
      .filter((t) => {
        if (!t.start_time) return true;
        return toLocalDateString(new Date(t.start_time)) === selectedDate;
      })
      .sort((a, b) => {
        const at = a.start_time ? new Date(a.start_time).getTime() : Number.POSITIVE_INFINITY;
        const bt = b.start_time ? new Date(b.start_time).getTime() : Number.POSITIVE_INFINITY;
        return at - bt;
      });
  }, [tasks, filter, selectedDate]);

  // 简易日历：当前月
  const calendarDays = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return { cells, year, month };
  }, []);

  const hasTaskOn = (day: number) => {
    const dateStr = `${calendarDays.year}-${String(calendarDays.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return tasks.some((t) => t.start_time && toLocalDateString(new Date(t.start_time)) === dateStr);
  };

  return (
    <View className="flex-1 bg-background">
      <Animated.View entering={FadeInDown.duration(400)} style={{ paddingTop: insets.top + 12 }} className="px-5 pb-2">
        <Text className="text-2xl font-bold text-foreground">计划</Text>
        <Text className="text-sm text-muted-foreground mt-0.5">统一管理你的任务与活动</Text>
      </Animated.View>

      {/* 日历 */}
      <Animated.View entering={FadeInDown.delay(80).duration(400)} className="mx-5 mb-3 bg-card rounded-2xl p-3 shadow-sm shadow-black/5" style={{ borderCurve: 'continuous' }}>
        <Text className="text-sm font-semibold text-foreground mb-2">{calendarDays.year}年{calendarDays.month + 1}月</Text>
        <View className="flex-row">
          {['日', '一', '二', '三', '四', '五', '六'].map((w) => (
            <View key={w} className="flex-1 items-center py-1">
              <Text className="text-xs text-muted-foreground">{w}</Text>
            </View>
          ))}
        </View>
        <View className="flex-row flex-wrap">
          {calendarDays.cells.map((day, idx) => {
            if (day === null) return <View key={`e${idx}`} className="w-[14.28%] h-9" />;
            const dateStr = `${calendarDays.year}-${String(calendarDays.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const selected = dateStr === selectedDate;
            const today = dateStr === toLocalDateString(new Date());
            const hasTask = hasTaskOn(day);
            return (
              <Pressable
                key={dateStr}
                onPress={() => setSelectedDate(dateStr)}
                className="w-[14.28%] h-9 items-center justify-center"
              >
                <View
                  className={`w-8 h-8 rounded-full items-center justify-center ${selected ? 'bg-primary' : ''}`}
                >
                  <Text className={`text-xs ${selected ? 'text-primary-foreground font-semibold' : today ? 'text-primary font-semibold' : 'text-foreground'}`}>
                    {day}
                  </Text>
                </View>
                {hasTask && !selected && <View className="w-1 h-1 rounded-full bg-accent mt-0.5" />}
              </Pressable>
            );
          })}
        </View>
      </Animated.View>

      {/* 状态筛选 */}
      <Animated.View entering={FadeInDown.delay(140).duration(400)} className="px-5 mb-2">
        <FlatList
          data={STATUS_FILTERS}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.key}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => setFilter(item.key)}
              className={`px-3.5 py-1.5 rounded-full mr-2 ${filter === item.key ? 'bg-primary' : 'bg-card border border-border'}`}
            >
              <Text className={`text-xs ${filter === item.key ? 'text-primary-foreground' : 'text-muted-foreground'}`}>{item.label}</Text>
            </Pressable>
          )}
        />
      </Animated.View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="hsl(342 42% 52%)" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View className="items-center py-16 gap-2">
              <Compass size={36} color="hsl(340 12% 62%)" />
              <Text className="text-sm text-muted-foreground">这一天还没有任务</Text>
            </View>
          }
          renderItem={({ item }) => {
            const timeStr = item.start_time ? `${new Date(item.start_time).getHours().toString().padStart(2, '0')}:${new Date(item.start_time).getMinutes().toString().padStart(2, '0')}` : '待安排';
            return (
              <Pressable
                onPress={() => router.push(`/(app)/tasks/${item.id}`)}
                className="flex-row items-center bg-card rounded-2xl p-4 mb-2.5 active:opacity-80"
                android_ripple={{ color: 'rgba(0,0,0,0.05)' }}
                style={{ borderCurve: 'continuous' }}
              >
                <View className="flex-1" style={{ minWidth: 0 }}>
                  <Text className={`text-sm font-medium ${item.status === 'done' ? 'text-muted-foreground line-through' : 'text-foreground'}`} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <View className="flex-row items-center gap-2 mt-1.5">
                    <Text className="text-xs text-muted-foreground">{timeStr}</Text>
                    <View className="px-1.5 py-0.5 rounded bg-muted">
                      <Text className="text-[10px] text-muted-foreground">{LOAD_TYPE_LABEL[item.load_type] || item.load_type}</Text>
                    </View>
                    <Text className="text-[10px] text-muted-foreground">{item.priority}</Text>
                  </View>
                </View>
                <View className="px-2 py-0.5 rounded-full bg-muted ml-2">
                  <Text className="text-[10px] text-muted-foreground">{STATUS_LABEL[item.status]}</Text>
                </View>
                <ChevronRight size={18} color="hsl(340 12% 62%)" />
              </Pressable>
            );
          }}
        />
      )}

      {/* 添加任务 FAB */}
      <Pressable
        onPress={() => router.push('/(app)/tasks/create')}
        className="absolute right-5 bg-primary rounded-full w-14 h-14 items-center justify-center active:opacity-80 shadow-lg shadow-black/20"
        style={{ bottom: insets.bottom + 20, borderCurve: 'continuous' }}
        android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
      >
        <CalendarPlus size={26} color="#ffffff" />
      </Pressable>
    </View>
  );
}