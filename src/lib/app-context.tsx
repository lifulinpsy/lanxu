import { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { supabase } from '@/client/supabase';
import {
  getBodyRecords,
  getEmaHistory,
  getLatestEma,
  getModelState,
  getProfile,
  getTasks,
} from '@/db/api';
import { GUEST_ID } from '@/db/local';
import { calibratePhaseAdjustments, computeCycleStatus } from '@/lib/cycle';
import { computeForecast } from '@/lib/pem';
import type { BodyRecord, EmaRecord, EnergyForecast, ModelState, Profile, Task } from '@/types/types';

interface AppData {
  profile: Profile | null;
  tasks: Task[];
  latestEma: EmaRecord | null;
  modelState: ModelState | null;
  bodyRecords: BodyRecord[];
  emaHistory: EmaRecord[];
  forecast: EnergyForecast | null;
  loading: boolean;
  isGuest: boolean;
  refresh: () => Promise<void>;
}

const AppDataContext = createContext<AppData>({
  profile: null,
  tasks: [],
  latestEma: null,
  modelState: null,
  bodyRecords: [],
  emaHistory: [],
  forecast: null,
  loading: true,
  isGuest: false,
  refresh: async () => {},
});

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [latestEma, setLatestEma] = useState<EmaRecord | null>(null);
  const [modelState, setModelState] = useState<ModelState | null>(null);
  const [bodyRecords, setBodyRecords] = useState<BodyRecord[]>([]);
  const [emaHistory, setEmaHistory] = useState<EmaRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const session = data.session;
    const guest = !session;
    setIsGuest(guest);
    const userId = session ? session.user.id : GUEST_ID;
    try {
      const [p, t, e, m, b, h] = await Promise.all([
        getProfile(userId),
        getTasks(userId),
        getLatestEma(userId),
        getModelState(userId),
        getBodyRecords(userId),
        getEmaHistory(userId, 200),
      ]);
      setProfile(p);
      setTasks(t);
      setLatestEma(e);
      setModelState(m);
      setBodyRecords(b);
      setEmaHistory(h);
    } catch (err) {
      console.error('加载应用数据失败', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // 经期阶段修正：仅在用户显式授权（body_context_enabled）且有经期数据时生效
  // 修正值优先使用基于历史 EMA 的个人化自校准结果，样本不足时回退默认值
  const cycleStatus = profile?.body_context_enabled
    ? computeCycleStatus(bodyRecords, undefined, calibratePhaseAdjustments(emaHistory, bodyRecords, profile))
    : null;
  const forecast = profile ? computeForecast({ latestEma, profile, modelState, tasks, cycleStatus }) : null;

  return (
    <AppDataContext.Provider value={{ profile, tasks, latestEma, modelState, bodyRecords, emaHistory, forecast, loading, isGuest, refresh }}>
      {children}
    </AppDataContext.Provider>
  );
}

export const useAppData = () => useContext(AppDataContext);