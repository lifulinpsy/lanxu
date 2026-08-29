import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ChevronLeft, Compass } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { insertTravelNodes, insertTravelPlan } from '@/db/api';
import { buildTravelNodes } from '@/lib/planner';
import { useAppData } from '@/lib/app-context';
import { INTENSITY_LABEL } from '@/lib/date-utils';
import type { TravelIntensity } from '@/types/types';

const PREFERENCES = ['拍照', '咖啡', '展览', '自然', '购物', '美食'];
const INTENSITIES: { key: TravelIntensity; label: string }[] = [
  { key: 'relaxed', label: '轻松' },
  { key: 'moderate', label: '适中' },
  { key: 'full', label: '充实' },
];

export default function CreateTravel() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, refresh } = useAppData();
  const [destination, setDestination] = useState('');
  const [hours, setHours] = useState('3');
  const [prefs, setPrefs] = useState<string[]>([]);
  const [intensity, setIntensity] = useState<TravelIntensity>('moderate');
  const [energy, setEnergy] = useState(60);
  const [saving, setSaving] = useState(false);

  const togglePref = (p: string) => setPrefs((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));

  const create = async () => {
    if (!profile || !destination.trim()) return;
    setSaving(true);
    try {
      const totalMinutes = Math.max(60, parseInt(hours, 10) || 180) * 60;
      const nodes = buildTravelNodes(prefs, intensity, totalMinutes);
      const plan = await insertTravelPlan({
        user_id: profile.id,
        destination: destination.trim(),
        available_minutes: totalMinutes,
        preferences: prefs,
        intensity,
        planned_energy: energy,
        status: 'planned',
      });
      if (!plan) return;
      await insertTravelNodes(nodes.map((n) => ({ ...n, travel_plan_id: plan.id })));
      await refresh();
      router.replace(`/(app)/travel/${plan.id}`);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={process.env.EXPO_OS === 'ios' ? 'padding' : 'height'} className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top + 8 }} className="px-5 flex-row items-center gap-2">
        <Pressable onPress={() => router.back()} className="w-8 h-8 rounded-full bg-muted items-center justify-center">
          <ChevronLeft size={18} color="hsl(340 10% 44%)" />
        </Pressable>
        <Text className="text-lg font-bold text-foreground">City Walk 计划</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View className="w-12 h-12 rounded-2xl bg-primary items-center justify-center mt-4 mb-3" style={{ borderCurve: 'continuous' }}>
          <Compass size={24} color="#ffffff" />
        </View>
        <Text className="text-xl font-bold text-foreground">规划一次出行</Text>
        <Text className="text-sm text-muted-foreground mt-1 mb-5">根据当前状态智能安排路线与强度</Text>

        <Text className="text-sm text-muted-foreground mb-2">目的地</Text>
        <TextInput
          className="border border-input rounded-xl px-4 py-3 text-base text-foreground bg-card mb-4"
          placeholder="城市或区域，如：西湖"
          placeholderTextColor="hsl(340 12% 62%)"
          value={destination}
          onChangeText={setDestination}
        />

        <Text className="text-sm text-muted-foreground mb-2">可用时间（小时）</Text>
        <TextInput
          className="border border-input rounded-xl px-4 py-3 text-base text-foreground bg-card mb-4"
          value={hours}
          onChangeText={(t) => setHours(t.replace(/\D/g, '').slice(0, 2))}
          keyboardType="number-pad"
        />

        <Text className="text-sm text-muted-foreground mb-2">偏好</Text>
        <View className="flex-row flex-wrap gap-2 mb-4">
          {PREFERENCES.map((p) => {
            const active = prefs.includes(p);
            return (
              <Pressable key={p} onPress={() => togglePref(p)} className={`px-3.5 py-2 rounded-full border ${active ? 'border-primary bg-primary' : 'border-border bg-card'}`}>
                <Text className={`text-xs ${active ? 'text-primary-foreground' : 'text-foreground'}`}>{p}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text className="text-sm text-muted-foreground mb-2">强度</Text>
        <View className="flex-row gap-2 mb-4">
          {INTENSITIES.map((it) => (
            <Pressable key={it.key} onPress={() => setIntensity(it.key)} className={`flex-1 py-2.5 rounded-xl border ${intensity === it.key ? 'border-primary bg-primary' : 'border-border bg-card'}`}>
              <Text className={`text-xs text-center ${intensity === it.key ? 'text-primary-foreground' : 'text-foreground'}`}>{it.label}</Text>
            </Pressable>
          ))}
        </View>

        <Text className="text-sm text-muted-foreground mb-2">当前/预计精力</Text>
        <View className="bg-card rounded-xl px-4 py-3 mb-2">
          <Text className="text-base font-semibold text-foreground">{energy} <Text className="text-xs text-muted-foreground">/ 100 · {INTENSITY_LABEL[intensity]}</Text></Text>
        </View>
        <View className="h-2 bg-muted rounded-full overflow-hidden mb-6">
          <Pressable
            onPress={(e) => {
              const w = e.nativeEvent.locationX;
              const parentWidth = 312;
              setEnergy(Math.max(0, Math.min(100, Math.round((w / parentWidth) * 100))));
            }}
            className="h-full"
            style={{ width: `${energy}%`, backgroundColor: 'hsl(342 42% 52%)' }}
          />
        </View>
      </ScrollView>

      <View style={{ paddingBottom: insets.bottom + 16 }} className="px-5 pt-2">
        <Pressable
          onPress={create}
          disabled={!destination.trim() || saving}
          className={`py-3.5 rounded-2xl items-center justify-center ${destination.trim() ? 'bg-primary active:opacity-80' : 'bg-muted'}`}
          style={{ borderCurve: 'continuous' }}
        >
          {saving ? <ActivityIndicator color="#ffffff" /> : <Text className={`text-sm font-semibold ${destination.trim() ? 'text-primary-foreground' : 'text-muted-foreground'}`}>生成路线</Text>}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}