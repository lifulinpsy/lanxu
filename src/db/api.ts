// 数据访问层：已登录走 Supabase，未登录（游客）走本地存储。
import { supabase } from '@/client/supabase';
import * as local from '@/db/local';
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

const safeArray = <T>(data: T[] | null): T[] => (Array.isArray(data) ? data : []);

async function isGuest(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  return !data.session;
}

// ============ Profile ============
export async function getProfile(userId: string): Promise<Profile | null> {
  if (await isGuest()) return local.getProfile(userId);
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Profile | null;
}

export async function updateProfile(userId: string, patch: Partial<Profile>): Promise<void> {
  if (await isGuest()) {
    local.updateProfile(userId, patch);
    return;
  }
  const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
  if (error) throw new Error(error.message);
}

// ============ EMA Records ============
export async function getLatestEma(userId: string): Promise<EmaRecord | null> {
  if (await isGuest()) return local.getLatestEma(userId);
  const { data, error } = await supabase
    .from('ema_records')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as EmaRecord | null;
}

export async function getEmaHistory(userId: string, days = 7): Promise<EmaRecord[]> {
  if (await isGuest()) return local.getEmaHistory(userId, days);
  const since = new Date();
  since.setDate(since.getDate() - days);
  const { data, error } = await supabase
    .from('ema_records')
    .select('*')
    .eq('user_id', userId)
    .gte('created_at', since.toISOString())
    .order('created_at', { ascending: true })
    .limit(200);
  if (error) throw new Error(error.message);
  return safeArray(data as EmaRecord[]);
}

export async function insertEma(record: {
  user_id: string;
  energy: number;
  mood?: string | null;
  ema_type: EmaType;
  note?: string | null;
}): Promise<void> {
  if (await isGuest()) {
    local.insertEma(record);
    return;
  }
  const { error } = await supabase.from('ema_records').insert({
    user_id: record.user_id,
    energy: record.energy,
    mood: record.mood || null,
    ema_type: record.ema_type,
    note: record.note || null,
  });
  if (error) throw new Error(error.message);
}

// ============ Tasks ============
export async function getTasks(userId: string, filters?: { status?: string; date?: string }): Promise<Task[]> {
  if (await isGuest()) return local.getTasks(userId, filters);
  let query = supabase.from('tasks').select('*').eq('user_id', userId);
  if (filters?.status) query = query.eq('status', filters.status);
  if (filters?.date) {
    const dayStart = new Date(`${filters.date}T00:00:00`);
    const dayEnd = new Date(`${filters.date}T23:59:59`);
    query = query.or(`start_time.gte.${dayStart.toISOString()},start_time.is.null`).lte('start_time', dayEnd.toISOString());
  }
  const { data, error } = await query.order('start_time', { ascending: true }).limit(200);
  if (error) throw new Error(error.message);
  return safeArray(data as Task[]);
}

export async function getAllTasks(userId: string): Promise<Task[]> {
  if (await isGuest()) return local.getAllTasks(userId);
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(300);
  if (error) throw new Error(error.message);
  return safeArray(data as Task[]);
}

export async function getTask(taskId: string): Promise<Task | null> {
  if (await isGuest()) return local.getTask(taskId);
  const { data, error } = await supabase.from('tasks').select('*').eq('id', taskId).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Task | null;
}

export async function insertTask(task: Partial<Task> & { user_id: string }): Promise<Task | null> {
  if (await isGuest()) return local.insertTask(task);
  const { data, error } = await supabase.from('tasks').insert(task).select().maybeSingle();
  if (error) throw new Error(error.message);
  return data as Task | null;
}

export async function updateTask(taskId: string, patch: Partial<Task>): Promise<void> {
  if (await isGuest()) {
    local.updateTask(taskId, patch);
    return;
  }
  const { error } = await supabase.from('tasks').update(patch).eq('id', taskId);
  if (error) throw new Error(error.message);
}

export async function deleteTask(taskId: string): Promise<void> {
  if (await isGuest()) {
    local.deleteTask(taskId);
    return;
  }
  const { error } = await supabase.from('tasks').delete().eq('id', taskId);
  if (error) throw new Error(error.message);
}

// ============ Activities ============
export async function getActivities(userId: string): Promise<Activity[]> {
  if (await isGuest()) return local.getActivities(userId);
  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return safeArray(data as Activity[]);
}

export async function insertActivity(activity: Partial<Activity> & { user_id: string }): Promise<void> {
  if (await isGuest()) {
    local.insertActivity(activity);
    return;
  }
  const { error } = await supabase.from('activities').insert(activity);
  if (error) throw new Error(error.message);
}

// ============ Activity Impacts ============
export async function getActivityImpacts(userId: string): Promise<ActivityImpact[]> {
  if (await isGuest()) return local.getActivityImpacts(userId);
  const { data, error } = await supabase
    .from('activity_impacts')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return safeArray(data as ActivityImpact[]);
}

export async function insertActivityImpact(record: Partial<ActivityImpact> & { user_id: string }): Promise<void> {
  if (await isGuest()) {
    local.insertActivityImpact(record);
    return;
  }
  const { error } = await supabase.from('activity_impacts').insert(record);
  if (error) throw new Error(error.message);
}

// ============ Travel Plans ============
export async function getTravelPlans(userId: string): Promise<TravelPlan[]> {
  if (await isGuest()) return local.getTravelPlans(userId);
  const { data, error } = await supabase
    .from('travel_plans')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return safeArray(data as TravelPlan[]);
}

export async function getTravelPlan(planId: string): Promise<TravelPlan | null> {
  if (await isGuest()) return local.getTravelPlan(planId);
  const { data, error } = await supabase.from('travel_plans').select('*').eq('id', planId).maybeSingle();
  if (error) throw new Error(error.message);
  return data as TravelPlan | null;
}

export async function insertTravelPlan(plan: Partial<TravelPlan> & { user_id: string }): Promise<TravelPlan | null> {
  if (await isGuest()) return local.insertTravelPlan(plan);
  const { data, error } = await supabase.from('travel_plans').insert(plan).select().maybeSingle();
  if (error) throw new Error(error.message);
  return data as TravelPlan | null;
}

export async function getTravelNodes(planId: string): Promise<TravelNode[]> {
  if (await isGuest()) return local.getTravelNodes(planId);
  const { data, error } = await supabase
    .from('travel_nodes')
    .select('*')
    .eq('travel_plan_id', planId)
    .order('sort_order', { ascending: true })
    .limit(50);
  if (error) throw new Error(error.message);
  return safeArray(data as TravelNode[]);
}

export async function insertTravelNodes(nodes: Partial<TravelNode>[]): Promise<void> {
  if (await isGuest()) {
    local.insertTravelNodes(nodes);
    return;
  }
  const { error } = await supabase.from('travel_nodes').insert(nodes);
  if (error) throw new Error(error.message);
}

// ============ Body Records ============
export async function getBodyRecords(userId: string): Promise<BodyRecord[]> {
  if (await isGuest()) return local.getBodyRecords(userId);
  const { data, error } = await supabase
    .from('body_records')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return safeArray(data as BodyRecord[]);
}

export async function insertBodyRecord(record: Partial<BodyRecord> & { user_id: string }): Promise<void> {
  if (await isGuest()) {
    local.insertBodyRecord(record);
    return;
  }
  const { error } = await supabase.from('body_records').insert(record);
  if (error) throw new Error(error.message);
}

export async function deleteBodyRecords(userId: string): Promise<void> {
  if (await isGuest()) {
    local.deleteBodyRecords(userId);
    return;
  }
  const { error } = await supabase.from('body_records').delete().eq('user_id', userId);
  if (error) throw new Error(error.message);
}

// ============ Focus / Rest 会话 ============
export async function getFocusSessions(userId: string): Promise<FocusSession[]> {
  if (await isGuest()) return local.getFocusSessions(userId);
  const { data, error } = await supabase
    .from('focus_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return safeArray<FocusSession>(data);
}

export async function insertFocusSession(record: Partial<FocusSession> & { user_id: string }): Promise<void> {
  if (await isGuest()) {
    local.insertFocusSession(record);
    return;
  }
  const { error } = await supabase.from('focus_sessions').insert(record);
  if (error) throw new Error(error.message);
}

export async function getRestSessions(userId: string): Promise<RestSession[]> {
  if (await isGuest()) return local.getRestSessions(userId);
  const { data, error } = await supabase
    .from('rest_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return safeArray<RestSession>(data);
}

export async function insertRestSession(record: Partial<RestSession> & { user_id: string }): Promise<void> {
  if (await isGuest()) {
    local.insertRestSession(record);
    return;
  }
  const { error } = await supabase.from('rest_sessions').insert(record);
  if (error) throw new Error(error.message);
}

// ============ Model State ============
export async function getModelState(userId: string): Promise<ModelState | null> {
  if (await isGuest()) return local.getModelState(userId);
  const { data, error } = await supabase.from('model_state').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw new Error(error.message);
  return data as ModelState | null;
}

export async function upsertModelState(userId: string, patch: Partial<ModelState>): Promise<void> {
  if (await isGuest()) {
    local.upsertModelState(userId, patch);
    return;
  }
  const { error } = await supabase
    .from('model_state')
    .upsert({ user_id: userId, ...patch, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw new Error(error.message);
}

export async function resetModelState(userId: string): Promise<void> {
  if (await isGuest()) {
    local.resetModelState(userId);
    return;
  }
  const { error } = await supabase
    .from('model_state')
    .update({ baseline: 60, sample_count: 0, last_calibrated: null, updated_at: new Date().toISOString() })
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function updateTravelNode(nodeId: string, patch: Partial<TravelNode>): Promise<void> {
  if (await isGuest()) {
    local.updateTravelNode(nodeId, patch);
    return;
  }
  const { error } = await supabase.from('travel_nodes').update(patch).eq('id', nodeId);
  if (error) throw new Error(error.message);
}

export async function deleteBodyRecord(recordId: string): Promise<void> {
  if (await isGuest()) {
    local.deleteBodyRecord(recordId);
    return;
  }
  const { error } = await supabase.from('body_records').delete().eq('id', recordId);
  if (error) throw new Error(error.message);
}

// 删除用户全部数据（注销）
export async function deleteAllUserData(userId: string): Promise<void> {
  if (await isGuest()) {
    local.clearAllLocalData();
    return;
  }
  const tables = ['ema_records', 'tasks', 'activities', 'activity_impacts', 'travel_plans', 'body_records', 'focus_sessions', 'rest_sessions', 'model_state'];
  for (const table of tables) {
    const { error } = await supabase.from(table).delete().eq('user_id', userId);
    if (error) throw new Error(error.message);
  }
}