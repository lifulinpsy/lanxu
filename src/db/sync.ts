// 游客数据同步：登录后把本地数据上传至云端，保留同一账号归属。
import { supabase } from '@/client/supabase';
import { clearAllLocalData, getAllLocalData, GUEST_ID } from '@/db/local';

function stripId<T extends { id?: string }>(row: T): Omit<T, 'id'> {
  const { id: _id, ...rest } = row;
  return rest;
}

export interface SyncResult {
  ok: boolean;
  message: string;
}

// 将本地游客数据同步到云端账号（cloudUserId）。成功后清空本地数据。
export async function syncLocalToCloud(cloudUserId: string): Promise<SyncResult> {
  const data = getAllLocalData();

  try {
    // profiles
    await supabase.from('profiles').upsert(
      { ...stripId(data.profile), id: cloudUserId },
      { onConflict: 'id' },
    );

    if (data.emaRecords.length) {
      await supabase.from('ema_records').insert(data.emaRecords.map((r) => ({ ...stripId(r), user_id: cloudUserId })));
    }
    if (data.tasks.length) {
      await supabase.from('tasks').insert(data.tasks.map((t) => ({ ...stripId(t), user_id: cloudUserId })));
    }
    if (data.activities.length) {
      await supabase.from('activities').insert(data.activities.map((a) => ({ ...stripId(a), user_id: cloudUserId })));
    }
    if (data.activityImpacts.length) {
      await supabase
        .from('activity_impacts')
        .insert(data.activityImpacts.map((i) => ({ ...stripId(i), user_id: cloudUserId, activity_id: null })));
    }
    if (data.bodyRecords.length) {
      await supabase.from('body_records').insert(data.bodyRecords.map((b) => ({ ...stripId(b), user_id: cloudUserId })));
    }
    if (data.focusSessions.length) {
      await supabase.from('focus_sessions').insert(data.focusSessions.map((f) => ({ ...stripId(f), user_id: cloudUserId })));
    }
    if (data.restSessions.length) {
      await supabase.from('rest_sessions').insert(data.restSessions.map((r) => ({ ...stripId(r), user_id: cloudUserId })));
    }

    // travel_plans + nodes（重映射 plan id）
    for (const plan of data.travelPlans) {
      const { data: created } = await supabase
        .from('travel_plans')
        .insert({ ...stripId(plan), user_id: cloudUserId })
        .select()
        .maybeSingle();
      if (created) {
        const nodes = data.travelNodes.filter((n) => n.travel_plan_id === plan.id);
        if (nodes.length) {
          await supabase.from('travel_nodes').insert(nodes.map((n) => ({ ...stripId(n), travel_plan_id: created.id })));
        }
      }
    }

    if (data.modelState) {
      await supabase.from('model_state').upsert(
        { ...stripId(data.modelState), user_id: cloudUserId, updated_at: new Date().toISOString() },
        { onConflict: 'user_id' },
      );
    }

    clearAllLocalData();
    return { ok: true, message: '数据已同步至云端' };
  } catch (e) {
    console.error('同步失败', e);
    return { ok: false, message: '同步失败，请检查网络后重试' };
  }
}

export { GUEST_ID };