// 专注背景音定义与播放控制
import { useAudioPlayer } from 'expo-audio';
import { Bird, CloudRain, Coffee, Droplets, Flame, Volume2, Waves, Wind, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef } from 'react';

import whiteNoise from '../../assets/audio/white_noise.wav';
import rain from '../../assets/audio/rain.wav';
import ocean from '../../assets/audio/ocean.wav';
import campfire from '../../assets/audio/campfire.wav';
import wind from '../../assets/audio/wind.wav';
import stream from '../../assets/audio/stream.wav';
import birds from '../../assets/audio/birds.wav';
import cafe from '../../assets/audio/cafe.wav';

export type AmbientSoundKey = 'white_noise' | 'rain' | 'ocean' | 'campfire' | 'wind' | 'stream' | 'birds' | 'cafe';

export interface AmbientSound {
  key: AmbientSoundKey;
  name: string;
  icon: LucideIcon;
  source: string;
}

export const AMBIENT_SOUNDS: AmbientSound[] = [
  { key: 'white_noise', name: '白噪音', icon: Volume2, source: whiteNoise },
  { key: 'rain', name: '雨声', icon: CloudRain, source: rain },
  { key: 'ocean', name: '海浪', icon: Waves, source: ocean },
  { key: 'stream', name: '溪流', icon: Droplets, source: stream },
  { key: 'campfire', name: '篝火', icon: Flame, source: campfire },
  { key: 'wind', name: '风声', icon: Wind, source: wind },
  { key: 'birds', name: '鸟鸣', icon: Bird, source: birds },
  { key: 'cafe', name: '咖啡馆', icon: Coffee, source: cafe },
];

export const AMBIENT_SOUND_MAP: Record<AmbientSoundKey, AmbientSound> = AMBIENT_SOUNDS.reduce(
  (acc, s) => {
    acc[s.key] = s;
    return acc;
  },
  {} as Record<AmbientSoundKey, AmbientSound>,
);

// 管理一个循环播放的背景音播放器，支持切换音源、音量、播放/暂停/停止。
export function useAmbientSound() {
  const player = useAudioPlayer(whiteNoise);
  const currentRef = useRef<AmbientSoundKey | null>(null);

  useEffect(() => {
    player.loop = true;
    return () => {
      try {
        player.pause();
      } catch {
        // ignore
      }
    };
  }, [player]);

  const select = (key: AmbientSoundKey | null) => {
    if (!key) {
      player.pause();
      currentRef.current = null;
      return;
    }
    if (currentRef.current !== key) {
      player.replace(AMBIENT_SOUND_MAP[key].source);
      currentRef.current = key;
    }
  };

  const play = () => {
    try {
      player.play();
    } catch {
      // ignore
    }
  };

  const pause = () => {
    try {
      player.pause();
    } catch {
      // ignore
    }
  };

  const setVolume = (v: number) => {
    player.volume = Math.max(0, Math.min(1, v));
  };

  return { select, play, pause, setVolume };
}