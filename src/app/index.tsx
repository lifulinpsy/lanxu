// 品牌落地页：品牌插画 + 柔和过渡动效 + 游客/登录双入口
import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { supabase } from '@/client/supabase';
import { AnimatedBackground } from '@/components/AnimatedBackground';

const AnimatedView = Animated.View;

export default function LandingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // 已登录用户直接进入应用，跳过落地页
  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (active && data.session) {
        router.replace('/(app)/(tabs)/today');
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <View className="flex-1 bg-background">
      <AnimatedBackground />
      <View
        className="flex-1 px-8 justify-between"
        style={{ paddingTop: insets.top + 48, paddingBottom: insets.bottom + 32 }}
      >
        {/* 品牌信息 */}
        <AnimatedView entering={FadeInDown.delay(220).duration(800)} style={{ alignItems: 'center', marginTop: 40 }}>
          <Text className="text-5xl font-bold text-white tracking-wide">澜序</Text>
          <Text className="text-xs text-white/70 tracking-[5px] mt-3">L · A · N · X · U</Text>
          <Text className="text-lg text-white/95 text-center leading-8 font-medium mt-6">让计划随状态而变</Text>
          <Text className="text-sm text-white/70 text-center leading-6 mt-3 px-2">
            了解「今天的我」{'\n'}再决定「今天怎么安排」
          </Text>
        </AnimatedView>

        {/* 操作区 */}
        <AnimatedView entering={FadeInUp.delay(420).duration(800)} className="gap-3">
          <Pressable
            onPress={() => router.replace('/(app)/(tabs)/today')}
            className="rounded-2xl py-4 flex-row items-center justify-center gap-2 active:opacity-90"
            android_ripple={{ color: 'rgba(255,255,255,0.18)' }}
            style={{ backgroundColor: '#ffffff', borderCurve: 'continuous' }}
          >
            <Text className="text-base font-semibold" style={{ color: 'hsl(342 45% 42%)' }}>
              开始体验
            </Text>
            <ChevronRight size={18} color="hsl(342 45% 42%)" />
          </Pressable>
          <Pressable
            onPress={() => router.push('/(auth)/sign-in')}
            className="rounded-2xl py-3.5 items-center active:opacity-80"
            style={{
              backgroundColor: 'rgba(255,255,255,0.12)',
              borderCurve: 'continuous',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.22)',
            }}
          >
            <Text className="text-sm font-medium text-white/90">手机号登录 · 永久保存数据</Text>
          </Pressable>
          <Text className="text-xs text-white/50 text-center mt-1">游客模式下数据仅保存在本设备</Text>
        </AnimatedView>
      </View>
    </View>
  );
}