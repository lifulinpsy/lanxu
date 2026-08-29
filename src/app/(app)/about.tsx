import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ChevronDown, ChevronRight, Cpu, Heart, Sparkles, Waves, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ALGORITHMS } from '@/lib/algorithms';
import { APP_VERSION, CHANGELOG } from '@/lib/version';

type Tab = 'product' | 'algorithms' | 'changelog';

export default function AboutScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('product');

  const tabs: { key: Tab; label: string }[] = [
    { key: 'product', label: '产品介绍' },
    { key: 'algorithms', label: '算法说明' },
    { key: 'changelog', label: '更新记录' },
  ];

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top + 8 }} className="px-5 flex-row items-center justify-between">
        <Text className="text-lg font-bold text-foreground">关于澜序</Text>
        <Pressable onPress={() => router.back()} className="w-8 h-8 rounded-full bg-muted items-center justify-center">
          <X size={18} color="hsl(340 10% 44%)" />
        </Pressable>
      </View>

      {/* 版本号 */}
      <View className="px-5 mt-2">
        <View className="rounded-2xl p-4 flex-row items-center gap-3" style={{ backgroundColor: 'hsl(342 42% 52% / 0.12)', borderCurve: 'continuous' }}>
          <View className="w-10 h-10 rounded-full items-center justify-center" style={{ backgroundColor: 'hsl(342 42% 52%)' }}>
            <Waves size={20} color="#ffffff" />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-bold text-foreground">澜序 LANXU</Text>
            <Text className="text-xs text-muted-foreground">版本 {APP_VERSION}</Text>
          </View>
        </View>
      </View>

      {/* 分段切换 */}
      <View className="px-5 mt-4">
        <View className="flex-row bg-muted rounded-xl p-1">
          {tabs.map((t) => (
            <Pressable
              key={t.key}
              onPress={() => setTab(t.key)}
              className={`flex-1 py-2 rounded-lg items-center ${tab === t.key ? 'bg-card' : ''}`}
              style={tab === t.key ? { shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, elevation: 1 } : undefined}
            >
              <Text className={`text-xs ${tab === t.key ? 'text-primary font-semibold' : 'text-muted-foreground'}`}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
        {tab === 'product' && <ProductIntro />}
        {tab === 'algorithms' && <AlgorithmList />}
        {tab === 'changelog' && <ChangelogList />}
      </ScrollView>
    </View>
  );
}

function ProductIntro() {
  return (
    <Animated.View entering={FadeInDown.duration(400)} className="gap-4">
      <View className="bg-card rounded-2xl p-5" style={{ borderCurve: 'continuous' }}>
        <View className="flex-row items-center gap-2 mb-3">
          <Heart size={16} color="hsl(342 42% 52%)" />
          <Text className="text-sm font-bold text-foreground">让计划随状态而变</Text>
        </View>
        <Text className="text-xs text-muted-foreground leading-6">
          澜序是一款 AI 个人精力管理与生活规划应用。它通过 Personal Energy Model（PEM）持续感知你的状态，在你精力充沛时安排重要的事，在状态偏低时温柔地调整节奏。
        </Text>
        <Text className="text-xs text-muted-foreground leading-6 mt-3">
          产品命题：了解「今天的我」，再决定「今天怎么安排」。我们相信，比起把时间排满，顺应自己的状态去生活，才是更可持续的方式。
        </Text>
      </View>

      <View className="bg-card rounded-2xl p-5" style={{ borderCurve: 'continuous' }}>
        <View className="flex-row items-center gap-2 mb-3">
          <Sparkles size={16} color="hsl(18 72% 62%)" />
          <Text className="text-sm font-bold text-foreground">核心能力</Text>
        </View>
        {[
          { t: '状态感知', d: '5-15 秒快速记录精力与心情，模型持续校准' },
          { t: '精力预测', d: '基于昼夜节律与历史规律，预测未来精力曲线' },
          { t: '智能规划', d: '把高价值任务匹配到高精力窗口，减少挫败感' },
          { t: '个人化学习', d: '随记录积累，模型越来越懂你的独特节律' },
        ].map((item) => (
          <View key={item.t} className="flex-row items-start gap-3 py-2.5 border-b border-border">
            <View className="w-1.5 h-1.5 rounded-full mt-1.5" style={{ backgroundColor: 'hsl(342 42% 52%)' }} />
            <View className="flex-1">
              <Text className="text-xs font-semibold text-foreground">{item.t}</Text>
              <Text className="text-[11px] text-muted-foreground mt-0.5 leading-5">{item.d}</Text>
            </View>
          </View>
        ))}
      </View>

      <View className="bg-card rounded-2xl p-5" style={{ borderCurve: 'continuous' }}>
        <Text className="text-xs font-semibold text-foreground mb-2">设计理念</Text>
        <Text className="text-[11px] text-muted-foreground leading-6">
          我们采用柔和治愈的视觉语言，用呼吸感的卡片与舒缓的色调，让每一次打开都像一次温柔的提醒。所有个人规律都基于你自己的数据，只报告关联、不宣称因果。
        </Text>
      </View>
    </Animated.View>
  );
}

function AlgorithmList() {
  const [open, setOpen] = useState<number | null>(1);
  return (
    <Animated.View entering={FadeInDown.duration(400)} className="gap-3">
      <View className="flex-row items-center gap-2 mb-1">
        <Cpu size={15} color="hsl(265 40% 62%)" />
        <Text className="text-xs text-muted-foreground">共 {ALGORITHMS.length} 种核心精密算法</Text>
      </View>
      {ALGORITHMS.map((a) => {
        const isOpen = open === a.id;
        return (
          <View key={a.id} className="bg-card rounded-2xl overflow-hidden" style={{ borderCurve: 'continuous' }}>
            <Pressable onPress={() => setOpen(isOpen ? null : a.id)} className="flex-row items-center p-4">
              <View className="w-7 h-7 rounded-lg items-center justify-center mr-3" style={{ backgroundColor: 'hsl(342 42% 52% / 0.12)' }}>
                <Text className="text-[11px] font-bold" style={{ color: 'hsl(342 42% 52%)' }}>{a.id}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-sm font-semibold text-foreground">{a.name}</Text>
                <Text className="text-[10px] text-muted-foreground mt-0.5">{a.category}</Text>
              </View>
              <ChevronDown size={16} color="hsl(340 10% 44%)" style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }} />
            </Pressable>
            {isOpen && (
              <View className="px-4 pb-4">
                <Text className="text-[11px] text-muted-foreground leading-5 mb-2">
                  <Text className="text-foreground font-medium">用途：</Text>{a.purpose}
                </Text>
                <Text className="text-[11px] text-muted-foreground leading-5 mb-2">
                  <Text className="text-foreground font-medium">逻辑：</Text>{a.logic}
                </Text>
                <View className="rounded-xl p-3" style={{ backgroundColor: 'hsl(18 72% 62% / 0.1)' }}>
                  <Text className="text-[11px] leading-5" style={{ color: 'hsl(340 14% 28%)' }}>
                    <Text className="font-medium">示例：</Text>{a.example}
                  </Text>
                </View>
              </View>
            )}
          </View>
        );
      })}
    </Animated.View>
  );
}

function ChangelogList() {
  return (
    <Animated.View entering={FadeInDown.duration(400)} className="gap-3">
      {CHANGELOG.map((entry, idx) => (
        <View key={entry.version} className="bg-card rounded-2xl p-4" style={{ borderCurve: 'continuous' }}>
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              <Text className="text-sm font-bold text-foreground">v{entry.version}</Text>
              {idx === 0 && (
                <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: 'hsl(342 42% 52% / 0.14)' }}>
                  <Text className="text-[10px] font-medium" style={{ color: 'hsl(342 42% 52%)' }}>当前版本</Text>
                </View>
              )}
            </View>
            <Text className="text-[10px] text-muted-foreground">{entry.date}</Text>
          </View>
          {entry.highlights.map((h, i) => (
            <View key={i} className="flex-row items-start gap-2 py-1">
              <ChevronRight size={12} color="hsl(18 72% 62%)" style={{ marginTop: 3 }} />
              <Text className="flex-1 text-[11px] text-muted-foreground leading-5">{h}</Text>
            </View>
          ))}
        </View>
      ))}
    </Animated.View>
  );
}