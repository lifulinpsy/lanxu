import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ChevronLeft, Sparkles } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { insertTask } from '@/db/api';
import { useAppData } from '@/lib/app-context';
import { LOAD_TYPE_LABEL } from '@/lib/date-utils';
import type { LoadType, TaskPriority } from '@/types/types';

interface Parsed {
  title: string;
  est_duration: number;
  load_type: LoadType;
  load_level: number;
  priority: TaskPriority;
  startTime: Date | null;
}

function parseInput(raw: string): Parsed {
  const text = raw.trim();
  let est_duration = 30;
  let load_type: LoadType = 'mental';
  let load_level = 3;
  let priority: TaskPriority = 'P2';
  let startTime: Date | null = null;
  let title = text;

  // 时长
  const hourMatch = text.match(/(\d+)\s*(?:个)?\s*小时/);
  const minMatch = text.match(/(\d+)\s*分钟/);
  if (hourMatch) est_duration = Math.max(15, parseInt(hourMatch[1], 10) * 60);
  else if (minMatch) est_duration = Math.max(15, parseInt(minMatch[1], 10));

  // 时间
  const timeMatch = text.match(/(上午|下午|晚上|早上|中午)?\s*(\d{1,2})\s*[点时:：]\s*(\d{1,2})?/);
  if (timeMatch) {
    const period = timeMatch[1];
    let hour = parseInt(timeMatch[2], 10);
    const minute = timeMatch[3] ? parseInt(timeMatch[3], 10) : 0;
    if ((period === '下午' || period === '晚上') && hour < 12) hour += 12;
    if (!period && hour < 8) hour += 12;
    const d = new Date();
    d.setHours(hour, minute, 0, 0);
    startTime = d;
  }

  // 负荷推断
  if (/开会|沟通|电话|讨论/.test(text)) { load_type = 'social'; load_level = 2; }
  else if (/健身|跑步|运动|散步|打扫/.test(text)) { load_type = 'physical'; load_level = 3; }
  else if (/报告|方案|设计|写|编码|学习|复习/.test(text)) { load_type = 'mental'; load_level = 4; }
  else if (/休息|午休|冥想|放松/.test(text)) { load_type = 'mixed'; load_level = 1; }

  if (/紧急|重要|必须|马上|deadline|ddl/.test(text)) priority = 'P1';

  // 清理标题
  title = text.replace(/(\d+)\s*(?:个)?\s*小时/g, '').replace(/(\d+)\s*分钟/g, '').replace(/(上午|下午|晚上|早上|中午)?\s*\d{1,2}\s*[点时:：]\s*\d{1,2}?/g, '').trim();
  if (!title) title = text.trim();

  return { title, est_duration, load_type, load_level, priority, startTime };
}

const LOAD_LEVEL_LABEL = ['', '极轻', '轻', '中', '高', '极高'];

export default function CreateTask() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, refresh } = useAppData();
  const [input, setInput] = useState('');
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [saving, setSaving] = useState(false);

  const analyze = () => {
    if (!input.trim()) return;
    setParsed(parseInput(input));
  };

  const create = async () => {
    if (!profile || !parsed) return;
    setSaving(true);
    try {
      await insertTask({
        user_id: profile.id,
        title: parsed.title,
        est_duration: parsed.est_duration,
        priority: parsed.priority,
        flexibility: 'flexible',
        load_type: parsed.load_type,
        load_level: parsed.load_level,
        status: 'todo',
        source: 'manual',
        start_time: parsed.startTime?.toISOString() ?? null,
        end_time: parsed.startTime ? new Date(parsed.startTime.getTime() + parsed.est_duration * 60000).toISOString() : null,
      });
      await refresh();
      router.back();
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
        <Text className="text-lg font-bold text-foreground">添加任务</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text className="text-sm text-muted-foreground mt-4 mb-2">用自然语言描述任务</Text>
        <TextInput
          className="border border-input rounded-2xl px-4 py-4 text-base text-foreground bg-card"
          placeholder="如：明天下午3点开会一小时"
          placeholderTextColor="hsl(340 12% 62%)"
          value={input}
          onChangeText={setInput}
          multiline
          style={{ minHeight: 80, textAlignVertical: 'top' }}
        />

        <Pressable
          onPress={analyze}
          className="flex-row items-center justify-center gap-1.5 py-3 mt-3 rounded-2xl bg-primary active:opacity-80"
          android_ripple={{ color: 'rgba(255,255,255,0.15)' }}
          style={{ borderCurve: 'continuous' }}
        >
          <Sparkles size={16} color="#ffffff" />
          <Text className="text-sm font-semibold text-primary-foreground">智能解析</Text>
        </Pressable>

        {parsed && (
          <View className="bg-card rounded-2xl p-4 mt-4" style={{ borderCurve: 'continuous' }}>
            <Text className="text-xs text-muted-foreground mb-3">解析结果（可确认后创建）</Text>
            <View className="gap-2.5">
              <Field label="任务标题" value={parsed.title} />
              <Field label="预计时长" value={`${parsed.est_duration} 分钟`} />
              <Field label="负荷类型" value={`${LOAD_TYPE_LABEL[parsed.load_type]} · ${LOAD_LEVEL_LABEL[parsed.load_level]}`} />
              <Field label="优先级" value={parsed.priority} />
              <Field label="开始时间" value={parsed.startTime ? `${parsed.startTime.getHours().toString().padStart(2, '0')}:${parsed.startTime.getMinutes().toString().padStart(2, '0')}` : '待安排'} />
            </View>
          </View>
        )}
      </ScrollView>

      <View style={{ paddingBottom: insets.bottom + 16 }} className="px-5 pt-2">
        <Pressable
          onPress={create}
          disabled={!parsed || saving}
          className={`py-3.5 rounded-2xl items-center justify-center ${parsed ? 'bg-primary active:opacity-80' : 'bg-muted'}`}
          style={{ borderCurve: 'continuous' }}
        >
          {saving ? <ActivityIndicator color="#ffffff" /> : <Text className={`text-sm font-semibold ${parsed ? 'text-primary-foreground' : 'text-muted-foreground'}`}>创建任务</Text>}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text className="text-xs text-muted-foreground">{label}</Text>
      <Text className="text-sm text-foreground">{value}</Text>
    </View>
  );
}