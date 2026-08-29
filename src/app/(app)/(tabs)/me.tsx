import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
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
import {
  Brain,
  ChevronRight,
  CloudOff,
  HeartPulse,
  Info,
  LogIn,
  LogOut,
  Shield,
  Sparkles,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { supabase } from '@/client/supabase';
import { getModelState } from '@/db/api';
import { useAppData } from '@/lib/app-context';
import { relativeTime } from '@/lib/date-utils';
import { APP_VERSION } from '@/lib/version';
import type { ModelState } from '@/types/types';

export default function MeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, modelState: ctxModel, refresh, isGuest } = useAppData();
  const [model, setModel] = useState<ModelState | null>(ctxModel);
  const [showLogout, setShowLogout] = useState(false);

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
    refresh();
  }, [load, refresh]));

  const handleLogout = async () => {
    setShowLogout(false);
    await supabase.auth.signOut();
  };

  if (!profile) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color="hsl(342 42% 52%)" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* 用户信息 */}
        <Animated.View entering={FadeInDown.duration(400)} className="px-5 mb-5 flex-row items-center">
          <View className="w-16 h-16 rounded-full bg-primary items-center justify-center mr-4">
            <Text className="text-2xl font-bold text-primary-foreground">{profile.display_name.slice(0, 1)}</Text>
          </View>
          <View className="flex-1">
            <Text className="text-xl font-bold text-foreground">{profile.display_name}</Text>
            <Text className="text-sm text-muted-foreground mt-0.5">
              {isGuest ? '游客模式 · 数据仅保存在本设备' : profile.phone ? `+86 ${profile.phone.slice(-4)}` : '澜序用户'}
            </Text>
          </View>
        </Animated.View>

        {/* 游客模式：登录以永久保存数据 */}
        {isGuest && (
          <Animated.View entering={FadeInDown.delay(60).duration(400)} className="px-5 mb-5">
            <Pressable
              onPress={() => router.push('/(auth)/sign-in')}
              className="rounded-2xl p-4 flex-row items-center active:opacity-80"
              style={{ backgroundColor: 'hsl(342 42% 52% / 0.1)', borderCurve: 'continuous' }}
            >
              <View className="w-10 h-10 rounded-full items-center justify-center mr-3" style={{ backgroundColor: 'hsl(342 42% 52% / 0.15)' }}>
                <CloudOff size={20} color="hsl(342 42% 52%)" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-semibold text-foreground">登录以永久保存数据</Text>
                <Text className="text-xs text-muted-foreground mt-0.5">绑定手机号后，数据将同步至云端</Text>
              </View>
              <ChevronRight size={18} color="hsl(342 42% 52%)" />
            </Pressable>
          </Animated.View>
        )}

        {/* 个人模型 */}
        <Animated.View entering={FadeInDown.delay(80).duration(400)} className="px-5 mb-5">
          <Pressable
            onPress={() => router.push('/(app)/model')}
            className="bg-card rounded-2xl p-4 active:opacity-80"
            android_ripple={{ color: 'rgba(0,0,0,0.05)' }}
            style={{ borderCurve: 'continuous' }}
          >
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2">
                <Brain size={18} color="hsl(342 42% 52%)" />
                <Text className="text-sm font-semibold text-foreground">我的个人模型</Text>
              </View>
              <ChevronRight size={18} color="hsl(340 12% 62%)" />
            </View>
            <View className="flex-row gap-4">
              <ModelStat label="基线精力" value={`${model?.baseline ?? 60}`} />
              <ModelStat label="样本数" value={`${model?.sample_count ?? 0}`} />
              <ModelStat label="最近校准" value={model?.last_calibrated ? relativeTime(model.last_calibrated) : '—'} />
            </View>
          </Pressable>
        </Animated.View>

        {/* 功能列表 */}
        <Animated.View entering={FadeInDown.delay(140).duration(400)} className="px-5 gap-2.5">
          <MenuRow icon={<HeartPulse size={18} color="hsl(18 72% 62%)" />} label="身体情境" desc={profile.body_context_enabled ? '已开启' : '默认关闭'} onPress={() => router.push('/(app)/body-context')} />
          <MenuRow icon={<Shield size={18} color="hsl(342 42% 52%)" />} label="隐私中心" desc="导出、删除数据与授权记录" onPress={() => router.push('/(app)/privacy')} />
          <MenuRow icon={<Sparkles size={18} color="hsl(18 72% 62%)" />} label="偏好设置" desc="工作时段、勿扰、旅行强度" onPress={() => router.push('/(app)/settings')} />
          <MenuRow icon={<Info size={18} color="hsl(265 40% 62%)" />} label="关于产品" desc={`v${APP_VERSION} · 算法与更新记录`} onPress={() => router.push('/(app)/about')} />
        </Animated.View>

        {/* 退出登录 */}
        <View className="px-5 mt-8">
          {isGuest ? (
            <Pressable
              onPress={() => router.push('/(auth)/sign-in')}
              className="flex-row items-center justify-center gap-2 py-3.5 rounded-2xl active:opacity-80"
              style={{ backgroundColor: 'hsl(342 42% 52%)', borderCurve: 'continuous' }}
            >
              <LogIn size={18} color="#ffffff" />
              <Text className="text-sm font-semibold text-white">登录账号</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => setShowLogout(true)}
              className="flex-row items-center justify-center gap-2 py-3.5 rounded-2xl bg-card active:opacity-80"
              android_ripple={{ color: 'rgba(0,0,0,0.05)' }}
              style={{ borderCurve: 'continuous' }}
            >
              <LogOut size={18} color="hsl(350 62% 55%)" />
              <Text className="text-sm font-medium" style={{ color: 'hsl(350 62% 55%)' }}>退出登录</Text>
            </Pressable>
          )}
        </View>

        <Text className="text-center text-xs text-muted-foreground mt-6">澜序 LANXU · 让计划随状态而变</Text>
      </ScrollView>

      <AlertDialog open={showLogout} onOpenChange={setShowLogout}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认退出登录？</AlertDialogTitle>
            <AlertDialogDescription>退出后需要重新使用手机号验证码登录。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              <Text>取消</Text>
            </AlertDialogCancel>
            <AlertDialogAction onPress={handleLogout}>
              <Text>退出</Text>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </View>
  );
}

function ModelStat({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1">
      <Text className="text-lg font-bold text-foreground">{value}</Text>
      <Text className="text-xs text-muted-foreground mt-0.5">{label}</Text>
    </View>
  );
}

function MenuRow({ icon, label, desc, onPress }: { icon: React.ReactNode; label: string; desc: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center bg-card rounded-2xl p-4 active:opacity-80"
      android_ripple={{ color: 'rgba(0,0,0,0.05)' }}
      style={{ borderCurve: 'continuous' }}
    >
      <View className="w-9 h-9 rounded-lg bg-muted items-center justify-center mr-3">{icon}</View>
      <View className="flex-1">
        <Text className="text-sm font-medium text-foreground">{label}</Text>
        <Text className="text-xs text-muted-foreground mt-0.5">{desc}</Text>
      </View>
      <ChevronRight size={18} color="hsl(340 12% 62%)" />
    </Pressable>
  );
}