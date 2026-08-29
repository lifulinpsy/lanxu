import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { updateProfile } from '@/db/api';
import { Header } from '@/app/(app)/model';
import { useAppData } from '@/lib/app-context';
import { INTENSITY_LABEL } from '@/lib/date-utils';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { TravelIntensity } from '@/types/types';

const INTENSITIES: { key: TravelIntensity; label: string }[] = [
  { key: 'relaxed', label: '轻松' },
  { key: 'moderate', label: '适中' },
  { key: 'full', label: '充实' },
];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { profile, refresh } = useAppData();
  const [workStart, setWorkStart] = useState(profile?.work_start ?? '09:00');
  const [workEnd, setWorkEnd] = useState(profile?.work_end ?? '18:00');
  const [dndStart, setDndStart] = useState(profile?.dnd_start ?? '22:00');
  const [dndEnd, setDndEnd] = useState(profile?.dnd_end ?? '07:00');
  const [travelPref, setTravelPref] = useState<TravelIntensity>(profile?.travel_intensity_pref ?? 'moderate');
  const [defaultDuration, setDefaultDuration] = useState(String(profile?.default_task_duration ?? 30));
  const [saved, setSaved] = useState(false);

  const save = async () => {
    if (!profile) return;
    try {
      await updateProfile(profile.id, {
        work_start: workStart,
        work_end: workEnd,
        dnd_start: dndStart,
        dnd_end: dndEnd,
        travel_intensity_pref: travelPref,
        default_task_duration: parseInt(defaultDuration, 10) || 30,
      });
      await refresh();
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <Header title="偏好设置" insets={insets} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <Section title="工作时段">
          <TimeRow label="开始" value={workStart} onChange={setWorkStart} />
          <TimeRow label="结束" value={workEnd} onChange={setWorkEnd} />
        </Section>
        <Section title="勿扰时段">
          <TimeRow label="开始" value={dndStart} onChange={setDndStart} />
          <TimeRow label="结束" value={dndEnd} onChange={setDndEnd} />
        </Section>
        <Section title="旅行强度偏好">
          <View className="flex-row gap-2">
            {INTENSITIES.map((it) => (
              <Pressable key={it.key} onPress={() => setTravelPref(it.key)} className={`flex-1 py-2.5 rounded-xl border ${travelPref === it.key ? 'border-primary bg-primary' : 'border-border bg-card'}`}>
                <Text className={`text-xs text-center ${travelPref === it.key ? 'text-primary-foreground' : 'text-foreground'}`}>{it.label}</Text>
              </Pressable>
            ))}
          </View>
        </Section>
        <Section title="默认任务时长（分钟）">
          <TextInput
            className="border border-input rounded-xl px-4 py-3 text-base text-foreground bg-card"
            value={defaultDuration}
            onChangeText={(t) => setDefaultDuration(t.replace(/\D/g, '').slice(0, 3))}
            keyboardType="number-pad"
          />
        </Section>

        <Pressable onPress={save} className="py-3.5 rounded-2xl bg-primary items-center mt-4 active:opacity-80" style={{ borderCurve: 'continuous' }}>
          <Text className="text-sm font-semibold text-primary-foreground">{saved ? '已保存' : '保存设置'}</Text>
        </Pressable>
        <Text className="text-xs text-muted-foreground text-center mt-2">当前旅行偏好：{INTENSITY_LABEL[travelPref]}</Text>
      </ScrollView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mt-4">
      <Text className="text-xs font-medium text-muted-foreground mb-2">{title}</Text>
      <View className="bg-card rounded-2xl p-4 gap-3" style={{ borderCurve: 'continuous' }}>
        {children}
      </View>
    </View>
  );
}

function TimeRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text className="text-sm text-foreground">{label}</Text>
      <TextInput
        className="border border-input rounded-lg px-3 py-2 text-sm text-foreground bg-background w-24 text-center"
        value={value}
        onChangeText={(t) => onChange(t.replace(/[^\d:]/g, '').slice(0, 5))}
        keyboardType="numbers-and-punctuation"
      />
    </View>
  );
}