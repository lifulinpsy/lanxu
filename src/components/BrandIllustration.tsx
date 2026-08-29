// 品牌插画组件：柔和插画 + 呼吸感动效
import { useEffect } from 'react';
import { Image } from 'expo-image';
import { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import Animated from 'react-native-reanimated';

import { BRAND_HERO } from '@/lib/assets';

export function BrandIllustration({ size = 220 }: { size?: number }) {
  const scale = useSharedValue(1);

  useEffect(() => {
    scale.value = withRepeat(withTiming(1.06, { duration: 3400, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [scale]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={[{ width: size, height: size }, style]}>
      <Image
        source={{ uri: BRAND_HERO }}
        style={{ width: '100%', height: '100%' }}
        contentFit="contain"
        transition={800}
      />
    </Animated.View>
  );
}