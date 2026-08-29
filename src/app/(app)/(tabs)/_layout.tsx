import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { CalendarDays, Compass, Timer, User, Waves } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppData } from '@/lib/app-context';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { profile, loading } = useAppData();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color="hsl(342 42% 52%)" />
      </View>
    );
  }

  if (profile && !profile.onboarded) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <Tabs
      initialRouteName="today"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: 'hsl(342 42% 52%)',
        tabBarInactiveTintColor: 'hsl(340 10% 44%)',
        tabBarStyle: {
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom + 6,
          paddingTop: 6,
          backgroundColor: 'hsl(0 0% 100%)',
          borderTopColor: 'hsl(340 16% 90%)',
        },
        tabBarLabelStyle: { fontSize: 11 },
        sceneStyle: { backgroundColor: 'hsl(30 33% 97%)' },
      }}
    >
      <Tabs.Screen
        name="today"
        options={{
          title: '今天',
          tabBarIcon: ({ color, size }) => <Waves size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="plan"
        options={{
          title: '计划',
          tabBarIcon: ({ color, size }) => <CalendarDays size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="focus"
        options={{
          title: '专注',
          tabBarIcon: ({ color, size }) => <Timer size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="journey"
        options={{
          title: '旅程',
          tabBarIcon: ({ color, size }) => <Compass size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: '我的',
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}