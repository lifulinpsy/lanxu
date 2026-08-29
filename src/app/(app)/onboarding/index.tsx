import { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, ChevronRight, Plus, Waves, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';

import { EnergySlider } from '@/components/EnergySlider';
import { insertEma, insertTask, updateProfile, upsertModelState } from '@/db/api';
import { useAppData } from '@/lib/app-context';
import { MOOD_OPTIONS } from '@/lib/date-utils';

const GOALS = [
  { key: 'work', label: '工作 / 学习' },
  { key: 'balance', label: '生活平衡' },
  { key: 'travel', label: '旅行' },
  { key: 'insight', label: '了解状态' },
];

const TASK_PRESETS = ['写报告', '开会', '健身', '阅读', '散步', '整理待办'];

const STEPS = ['欢迎', '目标', '状态', '节律', '情境', '计划'];

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, refresh } = useAppData();
  const [step, setStep] = useState(0);
  const [goals, setGoals] = useState<string[]>([]);
  const [energy, setEnergy] = useState(60);
  const [mood, setMood] = useState<string | null>(null);
  const [wakeTime, setWakeTime] = useState('07:30');
  const [sleepTime, setSleepTime] = useState('23:00');
  const [busyPeriod, setBusyPeriod] = useState('afternoon');
  const [bodyEnabled, setBodyEnabled] = useState(false);
  const [tasks, setTasks] = useState<string[]>([]);
  const [taskInput, setTaskInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleGoal = (key: string) => {
    setGoals((prev) => (prev.includes(key) ? prev.filter((g) => g !== key) : [...prev, key]));
  };

  const addTask = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setTasks((prev) => [...prev, trimmed]);
    setTaskInput('');
  };

  const finish = async () => {
    if (!profile) return;
    const safeEnergy = Number.isFinite(energy) && !Number.isNaN(energy) ? Math.max(0, Math.min(100, Math.round(energy))) : 60;
    setSaving(true);
    try {
      await updateProfile(profile.id, {
        goals,
        wake_time: wakeTime,
        sleep_time: sleepTime,
        busy_period: busyPeriod,
        body_context_enabled: bodyEnabled,
        onboarded: true,
      });
      await insertEma({ user_id: profile.id, energy: safeEnergy, mood, ema_type: 'morning', note: '首次状态记录' });
      await upsertModelState(profile.id, { baseline: safeEnergy, sample_count: 1, last_calibrated: new Date().toISOString() });
      for (const title of tasks) {
        await insertTask({ user_id: profile.id, title, est_duration: 30, priority: 'P2', flexibility: 'flexible', load_type: 'mental', load_level: 3, status: 'todo', source: 'manual' });
      }
      await refresh();
      router.replace('/(app)/(tabs)/today');
    } catch (e) {
      console.error('完成引导失败', e);
      setSaving(false);
      setError('生成失败，请检查网络后重试');
    }
  };

  const canNext = step === 1 ? goals.length > 0 : true;

  return (
    <KeyboardAvoidingView behavior={process.env.EXPO_OS === 'ios' ? 'padding' : 'height'} className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top + 12 }} className="px-5 flex-row items-center justify-between">
        <Text className="text-sm text-muted-foreground">引导设置 · {step + 1}/{STEPS.length}</Text>
        <Pressable onPress={() => router.replace('/(app)/(tabs)/today')}>
          <Text className="text-sm text-muted-foreground">跳过</Text>
        </Pressable>
      </View>

      {/* 进度条 */}
      <View className="px-5 mt-3 mb-2">
        <View className="h-1.5 bg-muted rounded-full overflow-hidden">
          <View className="h-full bg-primary rounded-full" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingBottom: 24 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {step === 0 && (
          <StepContainer title="你好，欢迎来到澜序" subtitle="让计划随状态而变">
            <View className="bg-card rounded-2xl p-5 mt-8" style={{ borderCurve: 'continuous' }}>
              <Text className="text-sm text-muted-foreground leading-7">
                澜序会先了解「今天的我」——{'\n'}你的精力、心情与节律，{'\n'}再帮你安排「今天怎么过」。
                {'\n\n'}接下来用 5 步完成首次设置，{'\n'}约 1 分钟，随时可跳过。
              </Text>
            </View>
          </StepContainer>
        )}

        {step === 1 && (
          <StepContainer title="选择你的主要目标" subtitle="我们会据此优化功能与界面">
            <View className="gap-3 mt-4">
              {GOALS.map((g) => {
                const active = goals.includes(g.key);
                return (
                  <Pressable
                    key={g.key}
                    onPress={() => toggleGoal(g.key)}
                    className={`flex-row items-center justify-between p-4 rounded-2xl border ${active ? 'border-primary bg-primary/5' : 'border-border bg-card'}`}
                    android_ripple={{ color: 'rgba(0,0,0,0.05)' }}
                    style={{ borderCurve: 'continuous' }}
                  >
                    <Text className={`text-sm font-medium ${active ? 'text-primary' : 'text-foreground'}`}>{g.label}</Text>
                    {active && <View className="w-6 h-6 rounded-full bg-primary items-center justify-center"><Check size={14} color="#ffffff" /></View>}
                  </Pressable>
                );
              })}
            </View>
          </StepContainer>
        )}

        {step === 2 && (
          <StepContainer title="记录你现在的状态" subtitle="这是个人精力模型的第一个锚点">
            <View className="mt-6">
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
          </StepContainer>
        )}

        {step === 3 && (
          <StepContainer title="你的日常节律" subtitle="帮助我们建立冷启动基线">
            <View className="gap-4 mt-4">
              <TimeField label="通常起床时间" value={wakeTime} onChange={setWakeTime} />
              <TimeField label="通常睡觉时间" value={sleepTime} onChange={setSleepTime} />
              <View>
                <Text className="text-sm text-muted-foreground mb-2">最忙的时段</Text>
                <View className="flex-row gap-2">
                  {[{ k: 'morning', l: '上午' }, { k: 'afternoon', l: '下午' }, { k: 'evening', l: '晚上' }].map((b) => (
                    <Pressable
                      key={b.k}
                      onPress={() => setBusyPeriod(b.k)}
                      className={`flex-1 py-2.5 rounded-xl border ${busyPeriod === b.k ? 'border-primary bg-primary' : 'border-border bg-card'}`}
                    >
                      <Text className={`text-xs text-center ${busyPeriod === b.k ? 'text-primary-foreground' : 'text-foreground'}`}>{b.l}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          </StepContainer>
        )}

        {step === 4 && (
          <StepContainer title="身体情境记录" subtitle="可选功能，默认不开启">
            <View className="bg-card rounded-2xl p-4 mt-4" style={{ borderCurve: 'continuous' }}>
              <Text className="text-sm text-foreground leading-6">
                开启后可记录月经等身体状态，并授权其进入个人精力模型。{'\n'}你可以随时关闭，关闭后新预测立即停止使用相关变量。
              </Text>
              <View className="flex-row gap-3 mt-4">
                <Pressable
                  onPress={() => setBodyEnabled(false)}
                  className={`flex-1 py-2.5 rounded-xl border ${!bodyEnabled ? 'border-primary bg-primary/5' : 'border-border bg-card'}`}
                >
                  <Text className={`text-xs text-center ${!bodyEnabled ? 'text-primary' : 'text-muted-foreground'}`}>暂不开启</Text>
                </Pressable>
                <Pressable
                  onPress={() => setBodyEnabled(true)}
                  className={`flex-1 py-2.5 rounded-xl border ${bodyEnabled ? 'border-primary bg-primary' : 'border-border bg-card'}`}
                >
                  <Text className={`text-xs text-center ${bodyEnabled ? 'text-primary-foreground' : 'text-muted-foreground'}`}>开启</Text>
                </Pressable>
              </View>
            </View>
          </StepContainer>
        )}

        {step === 5 && (
          <StepContainer title="导入今天的计划" subtitle="至少添加 1 个任务，即可体验智能重排">
            <View className="flex-row gap-2 mt-4">
              <TextInput
                className="flex-1 border border-input rounded-xl px-3 py-3 text-sm text-foreground bg-card"
                placeholder="输入任务，如：写季度报告"
                placeholderTextColor="hsl(340 12% 62%)"
                value={taskInput}
                onChangeText={setTaskInput}
                onSubmitEditing={() => addTask(taskInput)}
                returnKeyType="done"
              />
              <Pressable onPress={() => addTask(taskInput)} className="w-12 h-12 rounded-xl bg-primary items-center justify-center active:opacity-80">
                <Plus size={20} color="#ffffff" />
              </Pressable>
            </View>
            <View className="flex-row flex-wrap gap-2 mt-3">
              {TASK_PRESETS.map((p) => (
                <Pressable key={p} onPress={() => addTask(p)} className="px-3 py-1.5 rounded-full bg-muted">
                  <Text className="text-xs text-muted-foreground">+ {p}</Text>
                </Pressable>
              ))}
            </View>
            <View className="gap-2 mt-4">
              {tasks.map((t, i) => (
                <View key={`${t}-${i}`} className="flex-row items-center justify-between bg-card rounded-xl px-3 py-3">
                  <Text className="text-sm text-foreground flex-1">{t}</Text>
                  <Pressable onPress={() => setTasks((prev) => prev.filter((_, idx) => idx !== i))}>
                    <X size={16} color="hsl(340 12% 62%)" />
                  </Pressable>
                </View>
              ))}
            </View>
          </StepContainer>
        )}
      </ScrollView>

      <View style={{ paddingBottom: insets.bottom + 16 }} className="px-5 pt-2">
        {error ? <Text className="text-destructive text-sm mb-2 text-center">{error}</Text> : null}
        <View className="flex-row gap-3">
          {step > 0 && (
            <Pressable onPress={() => setStep((s) => s - 1)} className="flex-1 py-3.5 rounded-2xl bg-card active:opacity-80" style={{ borderCurve: 'continuous' }}>
              <Text className="text-sm font-medium text-foreground text-center">上一步</Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => {
              setError('');
              if (step < STEPS.length - 1) setStep((s) => s + 1);
              else finish();
            }}
            disabled={!canNext || saving}
            className="flex-[2] py-3.5 rounded-2xl bg-primary items-center justify-center active:opacity-80"
            android_ripple={{ color: 'rgba(255,255,255,0.15)' }}
            style={{ borderCurve: 'continuous' }}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <View className="flex-row items-center gap-1">
                <Text className="text-sm font-semibold text-primary-foreground">{step < STEPS.length - 1 ? '下一步' : '生成我的计划'}</Text>
                <ChevronRight size={16} color="#ffffff" />
              </View>
            )}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function StepContainer({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <Animated.View className="mt-6" entering={FadeIn.duration(450)}>
      <View className="w-12 h-12 rounded-2xl bg-primary items-center justify-center mb-4" style={{ borderCurve: 'continuous' }}>
        <Waves size={24} color="#ffffff" />
      </View>
      <Text className="text-2xl font-bold text-foreground">{title}</Text>
      <Text className="text-sm text-muted-foreground mt-1">{subtitle}</Text>
      {children}
    </Animated.View>
  );
}

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <View>
      <Text className="text-sm text-muted-foreground mb-2">{label}</Text>
      <TextInput
        className="border border-input rounded-xl px-4 py-3 text-base text-foreground bg-card"
        value={value}
        onChangeText={(t) => onChange(t.replace(/[^\d:]/g, '').slice(0, 5))}
        keyboardType="numbers-and-punctuation"
        placeholder="HH:MM"
        placeholderTextColor="hsl(340 12% 62%)"
      />
    </View>
  );
}