import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { BarChart3, ChevronRight, Compass } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { getEmaHistory } from '@/db/api';
import { useAppData } from '@/lib/app-context';
import { energyLevelColor, energyLevelLabel } from '@/lib/pem';
import { formatDateCN, moodLabel, relativeTime } from '@/lib/date-utils';
import type { EmaRecord } from '@/types/types';

export default function JourneyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAppData();
  const [records, setRecords] = useState<EmaRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    if (!profile) {
      setLoading(false);
      return;
    }
    try {
      const data = await getEmaHistory(profile.id, 14);
      setRecords(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  const grouped = groupByDay(records);

  return (
    <View className="flex-1 bg-background">
      <Animated.View entering={FadeInDown.duration(400)} style={{ paddingTop: insets.top + 16 }} className="px-6 pb-4">
        <Text className="text-2xl font-bold text-foreground">旅程</Text>
        <Text className="text-xs text-muted-foreground tracking-wide mt-1">回顾你的状态变化与个人规律</Text>
      </Animated.View>

      {/* 周报入口 */}
      <Animated.View entering={FadeInDown.delay(80).duration(400)} className="px-6 mb-3">
        <Pressable
          onPress={() => router.push('/(app)/weekly-report')}
          className="flex-row items-center bg-card rounded-2xl p-4 active:opacity-80"
          android_ripple={{ color: 'rgba(0,0,0,0.05)' }}
          style={{ borderCurve: 'continuous' }}
        >
          <View className="w-10 h-10 rounded-xl bg-primary items-center justify-center mr-3">
            <BarChart3 size={20} color="#ffffff" />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-semibold text-foreground">本周状态报告</Text>
            <Text className="text-xs text-muted-foreground mt-0.5">状态曲线、高匹配窗口与活动影响</Text>
          </View>
          <ChevronRight size={18} color="hsl(340 12% 62%)" />
        </Pressable>
      </Animated.View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="hsl(342 42% 52%)" />
        </View>
      ) : (
        <FlatList
          data={grouped}
          keyExtractor={(item) => item.date}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View className="items-center py-16 gap-2">
              <Compass size={36} color="hsl(340 12% 62%)" />
              <Text className="text-sm text-muted-foreground">还没有状态记录</Text>
              <Text className="text-xs text-muted-foreground">记录第一次状态，开启个人规律学习</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View className="mb-4">
              <Text className="text-xs font-medium text-muted-foreground mb-2">{formatDateCN(new Date(item.date + 'T00:00:00'))}</Text>
              {item.records.map((r) => {
                const color = energyLevelColor(r.energy);
                return (
                  <View key={r.id} className="flex-row items-center bg-card rounded-2xl p-3.5 mb-2" style={{ borderCurve: 'continuous' }}>
                    <View className="items-center mr-3" style={{ width: 44 }}>
                      <Text className="text-lg font-bold" style={{ color }}>{r.energy}</Text>
                    </View>
                    <View className="flex-1" style={{ minWidth: 0 }}>
                      <Text className="text-sm font-medium text-foreground">{energyLevelLabel(r.energy)}</Text>
                      <Text className="text-xs text-muted-foreground mt-0.5">{relativeTime(r.created_at)} · {moodLabel(r.mood)}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        />
      )}
    </View>
  );
}

function groupByDay(records: EmaRecord[]): { date: string; records: EmaRecord[] }[] {
  const map = new Map<string, EmaRecord[]>();
  for (const r of records) {
    const d = new Date(r.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(r);
  }
  return Array.from(map.entries()).map(([date, recs]) => ({ date, records: recs })).reverse();
}