import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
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
import { Brain, ChevronLeft, Clock, Database, RotateCcw } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getModelState, resetModelState } from '@/db/api';
import { useAppData } from '@/lib/app-context';
import { relativeTime } from '@/lib/date-utils';

export default function ModelScreen() {
  const insets = useSafeAreaInsets();
  const { profile, modelState: ctxModel, refresh } = useAppData();
  const [model, setModel] = useState(ctxModel);
  const [showReset, setShowReset] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const m = await getModelState(profile.id);
      setModel(m);
    } catch (e) {
      console.error(e);
    }
  }, [profile]);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  const reset = async () => {
    if (!profile) return;
    setBusy(true);
    try {
      await resetModelState(profile.id);
      await load();
      await refresh();
    } catch (e) {
      console.error(e);
    } finally {
      setBusy(false);
      setShowReset(false);
    }
  };

  const sampleCount = model?.sample_count ?? 0;
  const isColdStart = sampleCount < 5;

  return (
    <View className="flex-1 bg-background">
      <Header title="我的个人模型" insets={insets} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View className="bg-card rounded-2xl p-5 mt-2" style={{ borderCurve: 'continuous' }}>
          <View className="flex-row items-center gap-2 mb-4">
            <Brain size={18} color="hsl(342 42% 52%)" />
            <Text className="text-sm font-semibold text-foreground">模型概览</Text>
          </View>
          <View className="flex-row gap-4">
            <Stat label="基线精力" value={`${model?.baseline ?? 60}`} />
            <Stat label="样本数" value={`${sampleCount}`} />
          </View>
          <View className="flex-row items-center gap-1.5 mt-4">
            <Clock size={13} color="hsl(340 10% 44%)" />
            <Text className="text-xs text-muted-foreground">最近校准：{model?.last_calibrated ? relativeTime(model.last_calibrated) : '尚未校准'}</Text>
          </View>
          {isColdStart && (
            <View className="mt-3 px-3 py-2 rounded-xl" style={{ backgroundColor: 'hsl(18 72% 62% / 0.14)' }}>
              <Text className="text-xs" style={{ color: 'hsl(18 72% 62%)' }}>模型仍在初步学习阶段（样本不足 5 次），当前以时间规律与任务类型为主。</Text>
            </View>
          )}
        </View>

        <View className="bg-card rounded-2xl p-5 mt-3" style={{ borderCurve: 'continuous' }}>
          <View className="flex-row items-center gap-2 mb-3">
            <Database size={18} color="hsl(342 42% 52%)" />
            <Text className="text-sm font-semibold text-foreground">模型当前参考</Text>
          </View>
          <View className="gap-2">
            <RefItem text="最近的状态记录（EMA）" />
            <RefItem text="个人时间节律与作息规律" />
            <RefItem text="任务历史与完成反馈" />
            <RefItem text={profile?.body_context_enabled ? '已授权的身体情境数据' : '身体情境数据（未启用）'} muted={!profile?.body_context_enabled} />
          </View>
        </View>

        <Pressable
          onPress={() => setShowReset(true)}
          className="flex-row items-center justify-center gap-2 py-3.5 rounded-2xl bg-card mt-4 active:opacity-80"
          android_ripple={{ color: 'rgba(0,0,0,0.05)' }}
          style={{ borderCurve: 'continuous' }}
        >
          <RotateCcw size={16} color="hsl(350 62% 55%)" />
          <Text className="text-sm font-medium" style={{ color: 'hsl(350 62% 55%)' }}>重置个人模型</Text>
        </Pressable>
        <Text className="text-xs text-muted-foreground text-center mt-2">重置仅清除模型参数，不会删除你的原始记录</Text>
      </ScrollView>

      <AlertDialog open={showReset} onOpenChange={setShowReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>重置个人模型？</AlertDialogTitle>
            <AlertDialogDescription>模型参数将恢复为默认值，你的原始记录（状态、任务）不会被删除。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel><Text>取消</Text></AlertDialogCancel>
            <AlertDialogAction onPress={reset}><Text>确认重置</Text></AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </View>
  );
}

export function Header({ title, insets }: { title: string; insets: { top: number } }) {
  const router = useRouter();
  return (
    <View style={{ paddingTop: insets.top + 8 }} className="px-5 flex-row items-center gap-2">
      <Pressable onPress={() => router.back()} className="w-8 h-8 rounded-full bg-muted items-center justify-center">
        <ChevronLeft size={18} color="hsl(340 10% 44%)" />
      </Pressable>
      <Text className="text-lg font-bold text-foreground">{title}</Text>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1">
      <Text className="text-2xl font-bold text-foreground">{value}</Text>
      <Text className="text-xs text-muted-foreground mt-0.5">{label}</Text>
    </View>
  );
}

function RefItem({ text, muted }: { text: string; muted?: boolean }) {
  return (
    <View className="flex-row items-center gap-2">
      <View className={`w-1.5 h-1.5 rounded-full ${muted ? 'bg-muted-foreground/40' : 'bg-primary'}`} />
      <Text className={`text-xs ${muted ? 'text-muted-foreground/60' : 'text-foreground'}`}>{text}</Text>
    </View>
  );
}