import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EnergySlider } from '@/components/EnergySlider';
import { insertEma, upsertModelState } from '@/db/api';
import { useAppData } from '@/lib/app-context';
import { MOOD_OPTIONS } from '@/lib/date-utils';
import type { EmaType } from '@/types/types';

export default function CheckIn() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, latestEma, modelState, refresh } = useAppData();
  const [energy, setEnergy] = useState(latestEma?.energy ?? 60);
  const [mood, setMood] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const type: EmaType = 'micro';

  const save = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await insertEma({ user_id: profile.id, energy, mood, ema_type: type });
      await upsertModelState(profile.id, {
        baseline: energy,
        sample_count: (modelState?.sample_count ?? 0) + 1,
        last_calibrated: new Date().toISOString(),
      });
      await refresh();
      setSaved(true);
      setTimeout(() => router.back(), 900);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={process.env.EXPO_OS === 'ios' ? 'padding' : 'height'} className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top + 8 }} className="px-5 flex-row items-center justify-between">
        <Text className="text-lg font-bold text-foreground">记录状态</Text>
        <Pressable onPress={() => router.back()} className="w-8 h-8 rounded-full bg-muted items-center justify-center">
          <X size={18} color="hsl(340 10% 44%)" />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingBottom: 24 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text className="text-sm text-muted-foreground mt-4 mb-6">花几秒钟记录此刻的状态，模型会据此更新今天后续的预测</Text>

        <View className="bg-card rounded-2xl p-5" style={{ borderCurve: 'continuous' }}>
          <EnergySlider value={energy} onChange={setEnergy} />
        </View>

        <Text className="text-sm font-medium text-foreground mt-8 mb-3">你现在的心情</Text>
        <View className="flex-row flex-wrap gap-2">
          {MOOD_OPTIONS.map((m) => {
            const active = mood === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => setMood(mood === m.key ? null : m.key)}
                className={`px-3.5 py-2 rounded-full border ${active ? 'border-primary bg-primary' : 'border-border bg-card'}`}
              >
                <Text className={`text-xs ${active ? 'text-primary-foreground' : 'text-foreground'}`}>{m.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {saved && (
          <View className="flex-row items-center justify-center gap-2 mt-8 py-3 rounded-2xl bg-primary/10">
            <Check size={18} color="hsl(342 42% 52%)" />
            <Text className="text-sm font-medium" style={{ color: 'hsl(342 42% 52%)' }}>已更新今天后续预测</Text>
          </View>
        )}
      </ScrollView>

      <View style={{ paddingBottom: insets.bottom + 16 }} className="px-5 pt-2">
        <Pressable
          onPress={save}
          disabled={saving || saved}
          className="py-3.5 rounded-2xl bg-primary items-center justify-center active:opacity-80"
          android_ripple={{ color: 'rgba(255,255,255,0.15)' }}
          style={{ borderCurve: 'continuous' }}
        >
          {saving ? <ActivityIndicator color="#ffffff" /> : <Text className="text-sm font-semibold text-primary-foreground">提交记录</Text>}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}