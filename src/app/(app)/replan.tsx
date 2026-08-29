import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { ArrowRight, Check, Sparkles, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { updateTask } from '@/db/api';
import { useAppData } from '@/lib/app-context';
import { replan } from '@/lib/planner';
import { formatHHMM } from '@/lib/date-utils';
import type { ReplanChange } from '@/types/types';

export default function Replan() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { tasks, forecast, refresh } = useAppData();
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);

  const result = useMemo(() => {
    if (!forecast) return null;
    return replan({ tasks, forecast });
  }, [tasks, forecast]);

  const changes = result?.changes ?? [];

  const applyAll = async () => {
    if (!result) return;
    setApplying(true);
    try {
      for (const change of changes) {
        await updateTask(change.taskId, { start_time: change.newTime, end_time: change.newTime ? new Date(new Date(change.newTime).getTime() + 30 * 60000).toISOString() : null });
      }
      await refresh();
      setApplied(true);
      setTimeout(() => router.back(), 800);
    } catch (e) {
      console.error(e);
    } finally {
      setApplying(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top + 8 }} className="px-5 flex-row items-center justify-between">
        <Text className="text-lg font-bold text-foreground">重新规划</Text>
        <Pressable onPress={() => router.back()} className="w-8 h-8 rounded-full bg-muted items-center justify-center">
          <X size={18} color="hsl(340 10% 44%)" />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center gap-2 mt-4 mb-2">
          <Sparkles size={16} color="hsl(342 42% 52%)" />
          <Text className="text-sm font-semibold text-foreground">根据当前状态生成的建议</Text>
        </View>
        <Text className="text-xs text-muted-foreground mb-4">固定任务保持不变，灵活任务匹配到更合适的精力窗口</Text>

        {changes.length === 0 ? (
          <View className="bg-card rounded-2xl p-6 items-center gap-2 mt-4" style={{ borderCurve: 'continuous' }}>
            <Check size={28} color="hsl(342 42% 52%)" />
            <Text className="text-sm text-foreground">当前安排已经不错</Text>
            <Text className="text-xs text-muted-foreground">没有需要调整的任务，继续保持</Text>
          </View>
        ) : (
          <View className="gap-3">
            {changes.map((change) => (
              <ChangeCard key={change.taskId} change={change} />
            ))}
          </View>
        )}

        {applied && (
          <View className="flex-row items-center justify-center gap-2 mt-6 py-3 rounded-2xl bg-primary/10">
            <Check size={18} color="hsl(342 42% 52%)" />
            <Text className="text-sm font-medium" style={{ color: 'hsl(342 42% 52%)' }}>计划已更新</Text>
          </View>
        )}
      </ScrollView>

      <View style={{ paddingBottom: insets.bottom + 16 }} className="px-5 pt-2">
        <Pressable
          onPress={applyAll}
          disabled={applying || applied || changes.length === 0}
          className="py-3.5 rounded-2xl bg-primary items-center justify-center active:opacity-80"
          android_ripple={{ color: 'rgba(255,255,255,0.15)' }}
          style={{ borderCurve: 'continuous' }}
        >
          {applying ? <ActivityIndicator color="#ffffff" /> : <Text className="text-sm font-semibold text-primary-foreground">全部采用</Text>}
        </Pressable>
      </View>
    </View>
  );
}

function ChangeCard({ change }: { change: ReplanChange }) {
  const oldStr = change.oldTime ? formatHHMM(new Date(change.oldTime)) : '未安排';
  const newStr = change.newTime ? formatHHMM(new Date(change.newTime)) : '未安排';
  return (
    <View className="bg-card rounded-2xl p-4" style={{ borderCurve: 'continuous' }}>
      <Text className="text-sm font-medium text-foreground mb-3" numberOfLines={1}>{change.title}</Text>
      <View className="flex-row items-center gap-2 mb-3">
        <View className="flex-1 bg-muted rounded-xl py-2 items-center">
          <Text className="text-[10px] text-muted-foreground mb-0.5">原计划</Text>
          <Text className="text-sm text-foreground line-through">{oldStr}</Text>
        </View>
        <ArrowRight size={16} color="hsl(18 72% 62%)" />
        <View className="flex-1 rounded-xl py-2 items-center" style={{ backgroundColor: 'hsl(342 42% 52% / 0.12)' }}>
          <Text className="text-[10px] text-muted-foreground mb-0.5">建议</Text>
          <Text className="text-sm font-semibold" style={{ color: 'hsl(342 42% 52%)' }}>{newStr}</Text>
        </View>
      </View>
      <Text className="text-xs text-muted-foreground leading-5">原因：{change.reason}</Text>
    </View>
  );
}