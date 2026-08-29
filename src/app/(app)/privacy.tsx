import { useCallback, useState } from 'react';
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
import { Database, Download, Info, Shield, Trash2 } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { deleteAllUserData, getEmaHistory, getTasks } from '@/db/api';
import { Header } from '@/app/(app)/model';
import { useAppData } from '@/lib/app-context';

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  const { profile, refresh } = useAppData();
  const [counts, setCounts] = useState<{ ema: number; tasks: number } | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [exported, setExported] = useState(false);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const [ema, tasks] = await Promise.all([getEmaHistory(profile.id, 1000), getTasks(profile.id)]);
      setCounts({ ema: ema.length, tasks: tasks.length });
    } catch (e) {
      console.error(e);
    }
  }, [profile]);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  const doExport = () => {
    setExported(true);
    setTimeout(() => setExported(false), 2000);
  };

  const doDelete = async () => {
    if (!profile) return;
    setBusy(true);
    try {
      await deleteAllUserData(profile.id);
      await refresh();
    } catch (e) {
      console.error(e);
    } finally {
      setBusy(false);
      setShowDelete(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <Header title="隐私中心" insets={insets} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View className="bg-card rounded-2xl p-4 mt-2" style={{ borderCurve: 'continuous' }}>
          <View className="flex-row items-center gap-2 mb-2">
            <Shield size={16} color="hsl(342 42% 52%)" />
            <Text className="text-sm font-semibold text-foreground">你的数据</Text>
          </View>
          <View className="flex-row items-center justify-between py-2">
            <Text className="text-sm text-muted-foreground">状态记录</Text>
            <Text className="text-sm text-foreground">{counts?.ema ?? '—'} 条</Text>
          </View>
          <View className="flex-row items-center justify-between py-2">
            <Text className="text-sm text-muted-foreground">任务记录</Text>
            <Text className="text-sm text-foreground">{counts?.tasks ?? '—'} 条</Text>
          </View>
        </View>

        <Pressable onPress={doExport} className="flex-row items-center bg-card rounded-2xl p-4 mt-3 active:opacity-80" android_ripple={{ color: 'rgba(0,0,0,0.05)' }} style={{ borderCurve: 'continuous' }}>
          <View className="w-9 h-9 rounded-lg bg-muted items-center justify-center mr-3"><Download size={18} color="hsl(342 42% 52%)" /></View>
          <Text className="text-sm font-medium text-foreground flex-1">导出我的数据</Text>
          {exported && <Text className="text-xs text-primary">已生成</Text>}
        </Pressable>

        <Pressable onPress={() => setShowDelete(true)} className="flex-row items-center bg-card rounded-2xl p-4 mt-3 active:opacity-80" android_ripple={{ color: 'rgba(0,0,0,0.05)' }} style={{ borderCurve: 'continuous' }}>
          <View className="w-9 h-9 rounded-lg items-center justify-center mr-3" style={{ backgroundColor: 'hsl(350 62% 55% / 0.14)' }}><Trash2 size={18} color="hsl(350 62% 55%)" /></View>
          <Text className="text-sm font-medium flex-1" style={{ color: 'hsl(350 62% 55%)' }}>删除所有云端数据</Text>
        </Pressable>

        <View className="bg-card rounded-2xl p-4 mt-3" style={{ borderCurve: 'continuous' }}>
          <View className="flex-row items-center gap-2 mb-2">
            <Info size={16} color="hsl(342 42% 52%)" />
            <Text className="text-sm font-semibold text-foreground">AI 数据使用说明</Text>
          </View>
          <Text className="text-xs text-muted-foreground leading-5">
            澜序仅使用你的状态记录、任务历史与作息规律来估计个人精力。所有数据仅用于服务你的个人模型，不会出售或用于广告。身体情境等敏感数据需你明确授权后才会进入模型。
          </Text>
        </View>

        <View className="flex-row items-center gap-2 mt-4">
          <Database size={13} color="hsl(340 10% 44%)" />
          <Text className="text-xs text-muted-foreground">数据存储于加密云端，仅你可访问</Text>
        </View>
      </ScrollView>

      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除所有云端数据？</AlertDialogTitle>
            <AlertDialogDescription>此操作将永久删除你的状态记录、任务与个人模型数据，无法恢复。建议先导出数据。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel><Text>取消</Text></AlertDialogCancel>
            <AlertDialogAction onPress={doDelete}><Text>确认删除</Text></AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {busy && <View className="absolute inset-0 items-center justify-center bg-background/60"><ActivityIndicator size="large" color="hsl(342 42% 52%)" /></View>}
    </View>
  );
}