// 登录页：品牌插画 + 柔和过渡动效 + 登录后同步本地游客数据
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, ChevronLeft, Phone, ShieldCheck, Waves } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';

import { supabase } from '@/client/supabase';
import { AnimatedBackground } from '@/components/AnimatedBackground';
import { hasLocalData } from '@/db/local';
import { syncLocalToCloud } from '@/db/sync';
import { useAppData } from '@/lib/app-context';

const AnimatedView = Animated.View;

export default function SignIn() {
  const router = useRouter();
  const { refresh } = useAppData();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const otpRef = useRef<TextInput>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const fullPhone = `+86${phone}`;

  const sendOtp = useCallback(async () => {
    setError('');
    if (!/^1\d{10}$/.test(phone)) {
      setError('请输入正确的 11 位手机号');
      return;
    }
    if (!agreed) {
      setError('请先阅读并同意用户协议与隐私政策');
      return;
    }
    setLoading(true);
    const { data, error: otpError } = await supabase.auth.signInWithOtp({ phone: fullPhone });
    setLoading(false);
    if (otpError) {
      const msg = otpError.message.toLowerCase();
      if (msg.includes('rate') || msg.includes('frequent') || msg.includes('too many')) {
        setError('发送过于频繁，请 1 分钟后再试');
      } else if (msg.includes('provider') || msg.includes('sms') || msg.includes('not enabled')) {
        setError(`短信服务暂未就绪（${otpError.message}）`);
      } else {
        setError(`验证码发送失败（${otpError.message}）`);
      }
      return;
    }
    if (data?.session) {
      router.replace('/');
      return;
    }
    setStep('otp');
    setCountdown(60);
    setTimeout(() => otpRef.current?.focus(), 200);
  }, [phone, agreed, fullPhone, router]);

  const verifyOtp = useCallback(async () => {
    setError('');
    if (otp.length < 4) {
      setError('请输入完整的验证码');
      return;
    }
    setLoading(true);
    const { data, error: verifyError } = await supabase.auth.verifyOtp({ phone: fullPhone, token: otp, type: 'sms' });
    if (verifyError) {
      setLoading(false);
      setError('验证码错误或已过期，请重新获取');
      return;
    }
    // 登录成功：若有本地游客数据，同步至云端账号
    if (data.session && hasLocalData()) {
      setLoading(false);
      setSyncing(true);
      try {
        await syncLocalToCloud(data.session.user.id);
      } catch (e) {
        console.error('同步失败', e);
      }
      setSyncing(false);
    } else {
      setLoading(false);
    }
    await refresh();
    router.replace('/');
  }, [otp, fullPhone, router]);

  if (syncing) {
    return (
      <View className="flex-1 bg-background items-center justify-center px-8">
        <AnimatedView entering={FadeIn.duration(400)}>
          <Waves size={40} color="#ffffff" />
        </AnimatedView>
        <Text className="text-base text-white/90 mt-6">正在同步本地数据至云端…</Text>
        <Text className="text-sm text-white/60 mt-2">请稍候，不要关闭应用</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <AnimatedBackground />
      <KeyboardAvoidingView behavior={process.env.EXPO_OS === 'ios' ? 'padding' : 'height'} className="flex-1">
        <ScrollView
          contentContainerClassName="flex-grow justify-center px-6 py-12"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AnimatedView entering={FadeInDown.duration(500)}>
            <Pressable
              onPress={() => (step === 'otp' ? (setStep('phone'), setOtp(''), setError('')) : router.back())}
              className="mb-8 flex-row items-center gap-1 self-start"
            >
              <ChevronLeft size={20} color="#ffffff" />
              <Text className="text-sm text-white/90">返回</Text>
            </Pressable>
          </AnimatedView>

          {/* 品牌头部 */}
          <AnimatedView entering={FadeInDown.delay(100).duration(700)} className="items-center mb-10">
            <View
              className="w-16 h-16 rounded-2xl bg-white/10 items-center justify-center mb-5 border border-white/20"
              style={{ borderCurve: 'continuous' }}
            >
              <Waves size={30} color="#ffffff" />
            </View>
            <Text className="text-4xl font-bold text-white tracking-wide">澜序</Text>
            <Text className="text-xs text-white/60 tracking-[4px] mt-2">L · A · N · X · U</Text>
            <Text className="text-sm text-white/80 text-center mt-5">让计划随状态而变</Text>
          </AnimatedView>

          {/* 表单卡片：实心白卡 + 柔和投影，清晰且高级 */}
          <AnimatedView
            entering={FadeInUp.delay(260).duration(700)}
            className="rounded-3xl p-6"
            style={{
              backgroundColor: '#ffffff',
              borderCurve: 'continuous',
              boxShadow: [{ offsetX: 0, offsetY: 16, blurRadius: 40, color: 'rgba(74,40,50,0.22)' }],
            }}
          >
            <Text className="text-lg font-bold text-foreground mb-1">
              {step === 'phone' ? '手机号登录' : '输入验证码'}
            </Text>
            <Text className="text-xs text-muted-foreground mb-5">
              {step === 'phone' ? '登录后数据将永久保存到云端' : `验证码已发送至 +86 ${phone}`}
            </Text>

            {step === 'phone' ? (
              <View>
                <Text className="text-xs text-muted-foreground mb-2 ml-1">手机号</Text>
                <View
                  className="flex-row items-center border border-input rounded-2xl px-4 h-[52px]"
                  style={{ backgroundColor: '#f5f3f1', borderCurve: 'continuous' }}
                >
                  <Phone size={18} color="hsl(340 12% 50%)" />
                  <Text className="text-base text-foreground mx-3 font-medium">+86</Text>
                  <TextInput
                    className="flex-1 text-base text-foreground"
                    placeholder="请输入手机号"
                    placeholderTextColor="hsl(340 10% 60%)"
                    value={phone}
                    onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, 11))}
                    keyboardType="phone-pad"
                  />
                </View>
                <Pressable onPress={() => setAgreed(!agreed)} className="flex-row items-start gap-2 mt-5">
                  <View
                    className={`w-5 h-5 rounded-md items-center justify-center mt-[1px] ${agreed ? 'bg-primary' : 'border border-border bg-card'}`}
                  >
                    {agreed && <Check size={13} color="#ffffff" />}
                  </View>
                  <Text className="flex-1 text-xs text-muted-foreground leading-5">
                    我已阅读并同意
                    <Text className="text-primary">《用户协议》</Text>
                    与
                    <Text className="text-primary">《隐私政策》</Text>
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View>
                <Text className="text-xs text-muted-foreground mb-2 ml-1">验证码</Text>
                <View
                  className="flex-row items-center border border-input rounded-2xl px-4 h-[52px]"
                  style={{ backgroundColor: '#f5f3f1', borderCurve: 'continuous' }}
                >
                  <ShieldCheck size={18} color="hsl(340 12% 50%)" />
                  <TextInput
                    ref={otpRef}
                    className="flex-1 text-base text-foreground tracking-[6px]"
                    placeholder="请输入验证码"
                    placeholderTextColor="hsl(340 10% 60%)"
                    value={otp}
                    onChangeText={(t) => setOtp(t.replace(/\D/g, '').slice(0, 6))}
                    keyboardType="number-pad"
                    autoFocus
                  />
                </View>
                <Pressable onPress={() => countdown === 0 && sendOtp()} disabled={countdown > 0} className="self-end mt-3">
                  <Text className={`text-sm ${countdown > 0 ? 'text-muted-foreground' : 'text-primary'}`}>
                    {countdown > 0 ? `${countdown}s 后重发` : '重新获取验证码'}
                  </Text>
                </Pressable>
              </View>
            )}

            {error ? <Text className="text-destructive text-sm mt-3 ml-1">{error}</Text> : null}

            <Pressable
              onPress={step === 'phone' ? sendOtp : verifyOtp}
              disabled={loading}
              className="bg-primary rounded-2xl items-center justify-center active:opacity-90 h-[52px] mt-6"
              android_ripple={{ color: 'rgba(255,255,255,0.15)' }}
              style={{
                borderCurve: 'continuous',
                boxShadow: [{ offsetX: 0, offsetY: 8, blurRadius: 20, color: 'rgba(201,108,124,0.45)' }],
              }}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text className="text-base font-semibold text-primary-foreground">
                  {step === 'phone' ? '获取验证码' : '验证并登录'}
                </Text>
              )}
            </Pressable>
          </AnimatedView>

          <Text className="text-xs text-white/50 text-center mt-6">登录即表示同意澜序为你提供智能精力规划服务</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}