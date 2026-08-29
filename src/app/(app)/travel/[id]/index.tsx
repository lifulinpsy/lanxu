import { useCallback, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { ChevronLeft, Clock, Compass, MapPin, Sparkles } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getTravelNodes, getTravelPlan, updateTravelNode } from '@/db/api';
import { useAppData } from '@/lib/app-context';
import { INTENSITY_LABEL } from '@/lib/date-utils';
import type { TravelNode, TravelPlan } from '@/types/types';

export default function TravelDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { forecast, refresh } = useAppData();
  const [plan, setPlan] = useState<TravelPlan | null>(null);
  const [nodes, setNodes] = useState<TravelNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [lightMode, setLightMode] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [p, n] = await Promise.all([getTravelPlan(id), getTravelNodes(id)]);
      setPlan(p);
      setNodes(n);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  const currentEnergy = forecast?.currentEnergy ?? 60;
  const suggestLight = plan && plan.status !== 'completed' && currentEnergy < 45;

  const applyLightMode = async () => {
    setLightMode(true);
    try {
      // 保留前一半节点（含锁定节点），其余标记为 skipped
      const keepCount = Math.max(1, Math.ceil(nodes.length / 2));
      for (let i = 0; i < nodes.length; i++) {
        if (i >= keepCount && !nodes[i].locked) {
          await updateTravelNode(nodes[i].id, { status: 'skipped' });
        }
      }
      await load();
      await refresh();
    } catch (e) {
      console.error(e);
    }
  };

  const visibleNodes = lightMode ? nodes.filter((n) => n.status !== 'skipped') : nodes;
  const totalMinutes = visibleNodes.reduce((s, n) => s + n.estimated_minutes, 0);
  const totalDistance = visibleNodes.reduce((s, n) => s + n.walk_distance, 0);

  if (loading) {
    return <View className="flex-1 items-center justify-center bg-background"><ActivityIndicator color="hsl(342 42% 52%)" /></View>;
  }
  if (!plan) {
    return <View className="flex-1 items-center justify-center bg-background"><Text className="text-sm text-muted-foreground">计划不存在</Text></View>;
  }

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top + 8 }} className="px-5 flex-row items-center gap-2">
        <Pressable onPress={() => router.back()} className="w-8 h-8 rounded-full bg-muted items-center justify-center">
          <ChevronLeft size={18} color="hsl(340 10% 44%)" />
        </Pressable>
        <Text className="text-lg font-bold text-foreground">City Walk</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center gap-2 mt-4 mb-1">
          <Compass size={20} color="hsl(342 42% 52%)" />
          <Text className="text-2xl font-bold text-foreground">{plan.destination}</Text>
        </View>
        <View className="flex-row items-center gap-3 mb-4">
          <View className="flex-row items-center gap-1">
            <Clock size={13} color="hsl(340 10% 44%)" />
            <Text className="text-xs text-muted-foreground">{Math.round(totalMinutes / 60 * 10) / 10} 小时</Text>
          </View>
          <View className="flex-row items-center gap-1">
            <MapPin size={13} color="hsl(340 10% 44%)" />
            <Text className="text-xs text-muted-foreground">约 {totalDistance} 米</Text>
          </View>
          <View className="px-2 py-0.5 rounded-full bg-muted">
            <Text className="text-[10px] text-muted-foreground">{INTENSITY_LABEL[plan.intensity]}</Text>
          </View>
        </View>

        {/* 轻量模式提示 */}
        {suggestLight && !lightMode && (
          <Pressable
            onPress={applyLightMode}
            className="rounded-2xl p-4 mb-4 active:opacity-80"
            style={{ backgroundColor: 'hsl(18 72% 62% / 0.14)', borderCurve: 'continuous' }}
          >
            <View className="flex-row items-center gap-1.5 mb-1">
              <Sparkles size={14} color="hsl(18 72% 62%)" />
              <Text className="text-xs font-semibold" style={{ color: 'hsl(18 72% 62%)' }}>当前精力偏低，建议轻量模式</Text>
            </View>
            <Text className="text-xs text-muted-foreground leading-5">点击后将减少节点数量、降低连续步行强度，并增加缓冲时间。</Text>
          </Pressable>
        )}
        {lightMode && (
          <View className="rounded-2xl p-4 mb-4" style={{ backgroundColor: 'hsl(342 42% 52% / 0.12)', borderCurve: 'continuous' }}>
            <Text className="text-xs font-semibold" style={{ color: 'hsl(342 42% 52%)' }}>已切换到轻量模式</Text>
            <Text className="text-xs text-muted-foreground mt-1">已为你精简路线，优先保留重要节点。</Text>
          </View>
        )}

        {/* 路线节点 */}
        <View className="gap-2.5">
          {visibleNodes.map((node, idx) => (
            <View key={node.id} className="flex-row bg-card rounded-2xl p-4" style={{ borderCurve: 'continuous' }}>
              <View className="items-center mr-3">
                <View className="w-7 h-7 rounded-full bg-primary items-center justify-center">
                  <Text className="text-xs font-bold text-primary-foreground">{idx + 1}</Text>
                </View>
                {idx < visibleNodes.length - 1 && <View className="w-0.5 flex-1 bg-border mt-1" />}
              </View>
              <View className="flex-1" style={{ minWidth: 0 }}>
                <View className="flex-row items-center gap-2">
                  <Text className="text-sm font-medium text-foreground flex-1">{node.name}</Text>
                  {node.locked && <Text className="text-[10px] text-muted-foreground">锁定</Text>}
                </View>
                <View className="flex-row items-center gap-3 mt-1">
                  <Text className="text-xs text-muted-foreground">{node.estimated_minutes} 分钟</Text>
                  <Text className="text-xs text-muted-foreground">{node.walk_distance} 米</Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}