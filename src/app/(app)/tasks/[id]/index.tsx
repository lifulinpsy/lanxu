import { useCallback, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Check, ChevronLeft, Clock, Lock, Scissors, Sparkles, Trash2, Unlock, Zap } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { deleteTask, getTask, insertActivityImpact, insertEma, insertTask, updateTask, upsertModelState } from '@/db/api';
import { useAppData } from '@/lib/app-context';
import { LOAD_TYPE_LABEL } from '@/lib/date-utils';
import { splitTask } from '@/lib/planner';
import type { Task } from '@/types/types';

const LOAD_LEVEL_LABEL = ['', '极轻', '轻', '中', '高', '极高'];

export default function TaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { forecast, modelState, refresh } = useAppData();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [showImpact, setShowImpact] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showSplit, setShowSplit] = useState(false);
  const [splitParts, setSplitParts] = useState<{ title: string; est_duration: number }[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const t = await getTask(id);
      setTask(t);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  const patch = async (changes: Partial<Task>) => {
    if (!task) return;
    setBusy(true);
    try {
      await updateTask(task.id, changes);
      await load();
      await refresh();
    } catch (e) {
      console.error(e);
    } finally {
      setBusy(false);
    }
  };

  const complete = async () => {
    if (!task) return;
    await patch({ status: 'done' });
    if (task.load_level >= 4) {
      setShowImpact(true);
    }
  };

  const recordImpact = async (delta: 'more' | 'same' | 'less') => {
    if (!task) return;
    const before = forecast?.currentEnergy ?? 50;
    const after = delta === 'more' ? before - 8 : delta === 'less' ? before + 6 : before;
    try {
      await insertActivityImpact({
        user_id: task.user_id,
        activity_id: null,
        activity_name: task.title,
        energy_before: before,
        energy_after: after,
      });
      await insertEma({ user_id: task.user_id, energy: after, ema_type: 'task_impact' });
      await upsertModelState(task.user_id, { sample_count: (modelState?.sample_count ?? 0) + 1, last_calibrated: new Date().toISOString() });
      await refresh();
    } catch (e) {
      console.error(e);
    }
    setShowImpact(false);
  };

  const doSplit = async () => {
    if (!task) return;
    const parts = splitTask(task);
    setSplitParts(parts);
    setShowSplit(true);
  };

  const confirmSplit = async () => {
    if (!task) return;
    setBusy(true);
    try {
      for (const part of splitParts) {
        await insertTask({
          user_id: task.user_id,
          title: part.title,
          est_duration: part.est_duration,
          priority: task.priority,
          flexibility: 'flexible',
          load_type: task.load_type,
          load_level: task.load_level,
          status: 'todo',
          source: 'manual',
        });
      }
      await refresh();
      setShowSplit(false);
      router.back();
    } catch (e) {
      console.error(e);
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (!task) return;
    await deleteTask(task.id);
    await refresh();
    setShowDelete(false);
    router.back();
  };

  if (loading) {
    return <View className="flex-1 items-center justify-center bg-background"><ActivityIndicator color="hsl(342 42% 52%)" /></View>;
  }
  if (!task) {
    return <View className="flex-1 items-center justify-center bg-background"><Text className="text-sm text-muted-foreground">任务不存在</Text></View>;
  }

  const timeStr = task.start_time ? `${new Date(task.start_time).getHours().toString().padStart(2, '0')}:${new Date(task.start_time).getMinutes().toString().padStart(2, '0')}` : '待安排';
  const isDone = task.status === 'done';

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top + 8 }} className="px-5 flex-row items-center gap-2">
        <Pressable onPress={() => router.back()} className="w-8 h-8 rounded-full bg-muted items-center justify-center">
          <ChevronLeft size={18} color="hsl(340 10% 44%)" />
        </Pressable>
        <Text className="text-lg font-bold text-foreground">任务详情</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <Text className={`text-2xl font-bold mt-4 ${isDone ? 'text-muted-foreground line-through' : 'text-foreground'}`}>{task.title}</Text>

        <View className="bg-card rounded-2xl p-4 mt-4 gap-3" style={{ borderCurve: 'continuous' }}>
          <Row icon={<Clock size={16} color="hsl(340 10% 44%)" />} label="时间" value={timeStr} />
          <Row icon={<Clock size={16} color="hsl(340 10% 44%)" />} label="预计时长" value={`${task.est_duration} 分钟`} />
          <Row icon={<Zap size={16} color="hsl(340 10% 44%)" />} label="优先级" value={task.priority} />
          <Row icon={<Lock size={16} color="hsl(340 10% 44%)" />} label="灵活性" value={task.flexibility === 'fixed' || task.locked ? '固定' : '灵活'} />
          <Row icon={<Sparkles size={16} color="hsl(340 10% 44%)" />} label="负荷" value={`${LOAD_TYPE_LABEL[task.load_type]} · ${LOAD_LEVEL_LABEL[task.load_level]}`} />
        </View>

        {/* AI 负荷预测 */}
        <View className="rounded-2xl p-4 mt-3" style={{ backgroundColor: 'hsl(18 72% 62% / 0.12)', borderCurve: 'continuous' }}>
          <View className="flex-row items-center gap-1.5 mb-1">
            <Sparkles size={14} color="hsl(18 72% 62%)" />
            <Text className="text-xs font-semibold" style={{ color: 'hsl(18 72% 62%)' }}>AI 负荷预测</Text>
          </View>
          <Text className="text-xs text-muted-foreground leading-5">
            预计负荷为「{LOAD_LEVEL_LABEL[task.load_level]}」，{task.load_level >= 4 ? '建议安排在精力较高的时段，必要时拆分为更小部分。' : '负荷适中，可灵活安排。'}
          </Text>
        </View>

        {/* 操作 */}
        <View className="gap-2.5 mt-5">
          {!isDone && (
            <Pressable onPress={() => patch({ status: 'in_progress' })} className="flex-row items-center justify-center gap-2 py-3.5 rounded-2xl bg-primary active:opacity-80" style={{ borderCurve: 'continuous' }}>
              <Zap size={16} color="#ffffff" />
              <Text className="text-sm font-semibold text-primary-foreground">开始专注</Text>
            </Pressable>
          )}
          {!isDone && (
            <Pressable onPress={complete} className="flex-row items-center justify-center gap-2 py-3.5 rounded-2xl bg-card border border-primary active:opacity-80" style={{ borderCurve: 'continuous' }}>
              <Check size={16} color="hsl(342 42% 52%)" />
              <Text className="text-sm font-semibold text-primary">标记完成</Text>
            </Pressable>
          )}
          <View className="flex-row gap-2.5">
            <Pressable onPress={() => patch({ flexibility: task.flexibility === 'fixed' ? 'flexible' : 'fixed' })} className="flex-1 flex-row items-center justify-center gap-1.5 py-3 rounded-2xl bg-card active:opacity-80" style={{ borderCurve: 'continuous' }}>
              {task.flexibility === 'fixed' || task.locked ? <Unlock size={15} color="hsl(340 10% 44%)" /> : <Lock size={15} color="hsl(340 10% 44%)" />}
              <Text className="text-xs text-foreground">{task.flexibility === 'fixed' || task.locked ? '设为灵活' : '设为固定'}</Text>
            </Pressable>
            <Pressable onPress={doSplit} className="flex-1 flex-row items-center justify-center gap-1.5 py-3 rounded-2xl bg-card active:opacity-80" style={{ borderCurve: 'continuous' }}>
              <Scissors size={15} color="hsl(340 10% 44%)" />
              <Text className="text-xs text-foreground">拆分任务</Text>
            </Pressable>
            <Pressable onPress={() => patch({ status: 'skipped' })} className="flex-1 items-center justify-center py-3 rounded-2xl bg-card active:opacity-80" style={{ borderCurve: 'continuous' }}>
              <Text className="text-xs text-muted-foreground">跳过</Text>
            </Pressable>
          </View>
          <Pressable onPress={() => setShowDelete(true)} className="flex-row items-center justify-center gap-1.5 py-3 mt-1 active:opacity-80">
            <Trash2 size={15} color="hsl(350 62% 55%)" />
            <Text className="text-xs" style={{ color: 'hsl(350 62% 55%)' }}>删除任务</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Task Impact EMA */}
      <AlertDialog open={showImpact} onOpenChange={setShowImpact}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>完成「{task.title}」后感觉如何？</AlertDialogTitle>
            <AlertDialogDescription>你的反馈会帮助模型学习该类任务的精力影响。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onPress={() => recordImpact('more')}>
              <Text>比预计更累</Text>
            </AlertDialogCancel>
            <AlertDialogAction onPress={() => recordImpact('same')}>
              <Text>差不多</Text>
            </AlertDialogAction>
            <AlertDialogAction onPress={() => recordImpact('less')}>
              <Text>更轻松</Text>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 删除确认 */}
      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除任务？</AlertDialogTitle>
            <AlertDialogDescription>删除后无法恢复。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel><Text>取消</Text></AlertDialogCancel>
            <AlertDialogAction onPress={doDelete}><Text>删除</Text></AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 拆分预览 */}
      <AlertDialog open={showSplit} onOpenChange={setShowSplit}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>拆分预览</AlertDialogTitle>
            <AlertDialogDescription>将拆分为以下子任务，可确认后创建：</AlertDialogDescription>
          </AlertDialogHeader>
          <View className="gap-2 my-2">
            {splitParts.map((p, i) => (
              <View key={i} className="flex-row justify-between bg-muted rounded-xl px-3 py-2">
                <Text className="text-sm text-foreground flex-1">{p.title}</Text>
                <Text className="text-xs text-muted-foreground">{p.est_duration}分钟</Text>
              </View>
            ))}
          </View>
          <AlertDialogFooter>
            <AlertDialogCancel><Text>取消</Text></AlertDialogCancel>
            <AlertDialogAction onPress={confirmSplit}><Text>确认拆分</Text></AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </View>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between">
      <View className="flex-row items-center gap-2">
        {icon}
        <Text className="text-sm text-muted-foreground">{label}</Text>
      </View>
      <Text className="text-sm text-foreground">{value}</Text>
    </View>
  );
}