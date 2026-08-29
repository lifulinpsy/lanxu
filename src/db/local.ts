// 游客模式本地存储：基于 expo-sqlite 的 JSON 键值存储，镜像 Supabase 数据表结构。
// 未登录时所有数据读写走本地；登录后由 sync.ts 上传至云端。
import * as SQLite from 'expo-sqlite';
import type {
  Activity,
  ActivityImpact,
  BodyRecord,
  EmaRecord,
  EmaType,
  FocusSession,
  ModelState,
  Profile,
  RestSession,
  Task,
  TravelNode,
  TravelPlan,
} from '@/types/types';

export const GUEST_ID = 'guest-local-user';

const isWeb = process.env.EXPO_OS === 'web';

let dbInstance: SQLite.SQLiteDatabase | null = null;

function getDb(): SQLite.SQLiteDatabase {
  if (!dbInstance) {
    dbInstance = SQLite.openDatabaseSync('lanxu_guest.db');
    dbInstance.execSync(`CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);`);
  }
  return dbInstance;
}

// 跨平台 kv 读写：Web 用浏览器同步 localStorage，原生用 expo-sqlite。
// （expo-sqlite 在 Web 为 stub，读写均失效，会导致引导状态无法持久化而无限循环。）
function kvGet(key: string): string | null {
  if (isWeb) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  const row = getDb().getFirstSync<{ v: string }>('SELECT v FROM kv WHERE k = ?', key);
  return row ? row.v : null;
}

function kvSet(key: string, value: string): void {
  if (isWeb) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // ignore
    }
    return;
  }
  try {
    getDb().runSync('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', key, value);
  } catch {
    // ignore
  }
}

function kvDelete(key: string): void {
  if (isWeb) {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
    return;
  }
  try {
    getDb().runSync('DELETE FROM kv WHERE k = ?', key);
  } catch {
    // ignore
  }
}

function readObj<T>(key: string): T | null {
  const raw = kvGet(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeObj<T>(key: string, value: T): void {
  kvSet(key, JSON.stringify(value));
}

function readArr<T>(key: string): T[] {
  const raw = kvGet(key);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeArr<T>(key: string, arr: T[]): void {
  kvSet(key, JSON.stringify(arr));
}

function uid(): string {
  return 'l_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

function nowIso(): string {
  return new Date().toISOString();
}

function defaultProfile(): Profile {
  return {
    id: GUEST_ID,
    phone: null,
    display_name: '澜序用户',
    role: 'user',
    goals: [],
    wake_time: '07:30',
    sleep_time: '23:00',
    busy_period: 'afternoon',
    body_context_enabled: false,
    onboarded: false,
    work_start: '09:00',
    work_end: '18:00',
    dnd_start: '22:00',
    dnd_end: '07:00',
    travel_intensity_pref: 'moderate',
    default_task_duration: 30,
    created_at: nowIso(),
  };
}

// ============ Profile ============
export function getProfile(_userId: string): Profile {
  let p = readObj<Profile>('profiles');
  if (!p) {
    p = defaultProfile();
    writeObj('profiles', p);
  }
  return p;
}

export function updateProfile(_userId: string, patch: Partial<Profile>): void {
  const p = getProfile(GUEST_ID);
  writeObj('profiles', { ...p, ...patch });
}

// ============ EMA ============
export function getLatestEma(_userId: string): EmaRecord | null {
  const arr = readArr<EmaRecord>('ema_records');
  if (!arr.length) return null;
  return [...arr].sort((a, b) => (a.created_at < b.created_at ? 1 : -1))[0];
}

export function getEmaHistory(_userId: string, days = 7): EmaRecord[] {
  const since = Date.now() - days * 86400000;
  return readArr<EmaRecord>('ema_records')
    .filter((e) => new Date(e.created_at).getTime() >= since)
    .sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
}

export function insertEma(record: {
  user_id: string;
  energy: number;
  mood?: string | null;
  ema_type: EmaType;
  note?: string | null;
}): void {
  const arr = readArr<EmaRecord>('ema_records');
  arr.push({
    id: uid(),
    user_id: GUEST_ID,
    energy: record.energy,
    mood: record.mood || null,
    ema_type: record.ema_type,
    note: record.note || null,
    created_at: nowIso(),
  });
  writeArr('ema_records', arr);
}

// ============ Tasks ============
export function getTasks(_userId: string, filters?: { status?: string; date?: string }): Task[] {
  let arr = readArr<Task>('tasks');
  if (filters?.status) arr = arr.filter((t) => t.status === filters.status);
  if (filters?.date) {
    const dayStart = new Date(`${filters.date}T00:00:00`).getTime();
    const dayEnd = new Date(`${filters.date}T23:59:59`).getTime();
    arr = arr.filter((t) => !t.start_time || (() => {
      const ts = new Date(t.start_time as string).getTime();
      return ts >= dayStart && ts <= dayEnd;
    })());
  }
  return [...arr].sort((a, b) => {
    const at = a.start_time ? new Date(a.start_time).getTime() : Number.POSITIVE_INFINITY;
    const bt = b.start_time ? new Date(b.start_time).getTime() : Number.POSITIVE_INFINITY;
    return at - bt;
  });
}

export function getAllTasks(_userId: string): Task[] {
  return [...readArr<Task>('tasks')].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export function getTask(taskId: string): Task | null {
  return readArr<Task>('tasks').find((t) => t.id === taskId) ?? null;
}

export function insertTask(task: Partial<Task> & { user_id: string }): Task {
  const arr = readArr<Task>('tasks');
  const created: Task = {
    id: uid(),
    title: task.title ?? '',
    start_time: task.start_time ?? null,
    end_time: task.end_time ?? null,
    deadline: task.deadline ?? null,
    est_duration: task.est_duration ?? 30,
    priority: task.priority ?? 'P2',
    flexibility: task.flexibility ?? 'flexible',
    load_type: task.load_type ?? 'mental',
    load_level: task.load_level ?? 3,
    status: task.status ?? 'todo',
    source: task.source ?? 'manual',
    locked: task.locked ?? false,
    actual_duration: task.actual_duration ?? null,
    created_at: nowIso(),
    ...task,
  };
  arr.push(created);
  writeArr('tasks', arr);
  return created;
}

export function updateTask(taskId: string, patch: Partial<Task>): void {
  const arr = readArr<Task>('tasks').map((t) => (t.id === taskId ? { ...t, ...patch } : t));
  writeArr('tasks', arr);
}

export function deleteTask(taskId: string): void {
  writeArr('tasks', readArr<Task>('tasks').filter((t) => t.id !== taskId));
}

// ============ Activities ============
export function getActivities(_userId: string): Activity[] {
  return [...readArr<Activity>('activities')].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export function insertActivity(activity: Partial<Activity> & { user_id: string }): void {
  const arr = readArr<Activity>('activities');
  arr.push({
    id: uid(),
    user_id: GUEST_ID,
    name: activity.name ?? '',
    category: activity.category ?? 'other',
    default_duration: activity.default_duration ?? 30,
    context_tags: activity.context_tags ?? [],
    want_try: activity.want_try ?? false,
    created_at: nowIso(),
  });
  writeArr('activities', arr);
}

// ============ Activity Impacts ============
export function getActivityImpacts(_userId: string): ActivityImpact[] {
  return [...readArr<ActivityImpact>('activity_impacts')].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export function insertActivityImpact(record: Partial<ActivityImpact> & { user_id: string }): void {
  const arr = readArr<ActivityImpact>('activity_impacts');
  arr.push({
    id: uid(),
    user_id: GUEST_ID,
    activity_id: record.activity_id ?? null,
    activity_name: record.activity_name ?? '',
    energy_before: record.energy_before ?? 50,
    energy_after: record.energy_after ?? 50,
    mood: record.mood ?? null,
    created_at: nowIso(),
  });
  writeArr('activity_impacts', arr);
}

// ============ Travel ============
export function getTravelPlans(_userId: string): TravelPlan[] {
  return [...readArr<TravelPlan>('travel_plans')].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export function getTravelPlan(planId: string): TravelPlan | null {
  return readArr<TravelPlan>('travel_plans').find((p) => p.id === planId) ?? null;
}

export function insertTravelPlan(plan: Partial<TravelPlan> & { user_id: string }): TravelPlan {
  const arr = readArr<TravelPlan>('travel_plans');
  const created: TravelPlan = {
    id: uid(),
    user_id: GUEST_ID,
    destination: plan.destination ?? '',
    available_minutes: plan.available_minutes ?? 120,
    preferences: plan.preferences ?? [],
    intensity: plan.intensity ?? 'moderate',
    planned_energy: plan.planned_energy ?? 60,
    status: plan.status ?? 'planned',
    created_at: nowIso(),
  };
  arr.push(created);
  writeArr('travel_plans', arr);
  return created;
}

export function getTravelNodes(planId: string): TravelNode[] {
  return readArr<TravelNode>('travel_nodes')
    .filter((n) => n.travel_plan_id === planId)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export function insertTravelNodes(nodes: Partial<TravelNode>[]): void {
  const arr = readArr<TravelNode>('travel_nodes');
  for (const n of nodes) {
    arr.push({
      id: uid(),
      travel_plan_id: n.travel_plan_id ?? '',
      name: n.name ?? '',
      node_time: n.node_time ?? null,
      walk_distance: n.walk_distance ?? 0,
      locked: n.locked ?? false,
      must_visit: n.must_visit ?? false,
      estimated_minutes: n.estimated_minutes ?? 30,
      status: n.status ?? 'planned',
      sort_order: n.sort_order ?? 0,
      created_at: nowIso(),
    });
  }
  writeArr('travel_nodes', arr);
}

export function updateTravelNode(nodeId: string, patch: Partial<TravelNode>): void {
  const arr = readArr<TravelNode>('travel_nodes').map((n) => (n.id === nodeId ? { ...n, ...patch } : n));
  writeArr('travel_nodes', arr);
}

// ============ Body Records ============
export function getBodyRecords(_userId: string): BodyRecord[] {
  return [...readArr<BodyRecord>('body_records')].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export function insertBodyRecord(record: Partial<BodyRecord> & { user_id: string }): void {
  const arr = readArr<BodyRecord>('body_records');
  arr.push({
    id: uid(),
    user_id: GUEST_ID,
    period_start: record.period_start ?? null,
    period_end: record.period_end ?? null,
    flow: record.flow ?? null,
    pain: record.pain ?? null,
    symptoms: record.symptoms ?? [],
    cycle_length: record.cycle_length ?? null,
    period_days: record.period_days ?? null,
    created_at: nowIso(),
  });
  writeArr('body_records', arr);
}

export function deleteBodyRecords(_userId: string): void {
  writeArr('body_records', []);
}

export function deleteBodyRecord(recordId: string): void {
  writeArr('body_records', readArr<BodyRecord>('body_records').filter((r) => r.id !== recordId));
}

// ============ Focus / Rest ============
export function getFocusSessions(_userId: string): FocusSession[] {
  return [...readArr<FocusSession>('focus_sessions')].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export function insertFocusSession(record: Partial<FocusSession> & { user_id: string }): void {
  const arr = readArr<FocusSession>('focus_sessions');
  arr.push({
    id: uid(),
    user_id: GUEST_ID,
    task_id: record.task_id ?? null,
    task_title: record.task_title ?? null,
    duration_minutes: record.duration_minutes ?? 0,
    started_at: record.started_at ?? nowIso(),
    ended_at: record.ended_at ?? nowIso(),
    energy_start: record.energy_start ?? 50,
    energy_end: record.energy_end ?? null,
    created_at: nowIso(),
  });
  writeArr('focus_sessions', arr);
}

export function getRestSessions(_userId: string): RestSession[] {
  return [...readArr<RestSession>('rest_sessions')].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export function insertRestSession(record: Partial<RestSession> & { user_id: string }): void {
  const arr = readArr<RestSession>('rest_sessions');
  arr.push({
    id: uid(),
    user_id: GUEST_ID,
    rest_type: record.rest_type ?? 'breathing',
    duration_seconds: record.duration_seconds ?? 0,
    started_at: record.started_at ?? nowIso(),
    ended_at: record.ended_at ?? nowIso(),
    created_at: nowIso(),
  });
  writeArr('rest_sessions', arr);
}

// ============ Model State ============
export function getModelState(_userId: string): ModelState | null {
  return readObj<ModelState>('model_state');
}

export function upsertModelState(_userId: string, patch: Partial<ModelState>): void {
  const existing = readObj<ModelState>('model_state');
  writeObj('model_state', {
    id: existing?.id ?? uid(),
    user_id: GUEST_ID,
    baseline: patch.baseline ?? existing?.baseline ?? 60,
    sample_count: patch.sample_count ?? existing?.sample_count ?? 0,
    last_calibrated: patch.last_calibrated ?? existing?.last_calibrated ?? null,
    model_version: existing?.model_version ?? 'v2.1.0',
    updated_at: nowIso(),
  });
}

export function resetModelState(_userId: string): void {
  writeObj('model_state', {
    id: uid(),
    user_id: GUEST_ID,
    baseline: 60,
    sample_count: 0,
    last_calibrated: null,
    model_version: 'v2.1.0',
    updated_at: nowIso(),
  });
}

// ============ 全量数据（同步用） ============
export function getAllLocalData() {
  return {
    profile: getProfile(GUEST_ID),
    emaRecords: readArr<EmaRecord>('ema_records'),
    tasks: readArr<Task>('tasks'),
    activities: readArr<Activity>('activities'),
    activityImpacts: readArr<ActivityImpact>('activity_impacts'),
    travelPlans: readArr<TravelPlan>('travel_plans'),
    travelNodes: readArr<TravelNode>('travel_nodes'),
    bodyRecords: readArr<BodyRecord>('body_records'),
    focusSessions: readArr<FocusSession>('focus_sessions'),
    restSessions: readArr<RestSession>('rest_sessions'),
    modelState: readObj<ModelState>('model_state'),
  };
}

export function clearAllLocalData(): void {
  for (const key of [
    'profiles',
    'ema_records',
    'tasks',
    'activities',
    'activity_impacts',
    'travel_plans',
    'travel_nodes',
    'body_records',
    'focus_sessions',
    'rest_sessions',
    'model_state',
  ]) {
    kvDelete(key);
  }
}

export function hasLocalData(): boolean {
  const d = getAllLocalData();
  return (
    d.emaRecords.length > 0 ||
    d.tasks.length > 0 ||
    d.activities.length > 0 ||
    d.bodyRecords.length > 0 ||
    d.focusSessions.length > 0 ||
    d.restSessions.length > 0 ||
    d.travelPlans.length > 0
  );
}