// 澜序 LANXU 类型定义，与数据库 schema 对应

export type UserRole = 'user' | 'admin';
export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'skipped';
export type TaskPriority = 'P1' | 'P2' | 'P3';
export type TaskFlexibility = 'fixed' | 'flexible';
export type LoadType = 'mental' | 'physical' | 'social' | 'mixed';
export type ActivityCategory = 'sport' | 'social' | 'leisure' | 'rest' | 'creative' | 'other';
export type EmaType = 'morning' | 'micro' | 'task_impact' | 'evening' | 'event';
export type TravelIntensity = 'relaxed' | 'moderate' | 'full';
export type TravelPlanStatus = 'planned' | 'completed' | 'cancelled';
export type TravelNodeStatus = 'planned' | 'visited' | 'skipped';
export type FlowLevel = 'light' | 'medium' | 'heavy';

export interface Profile {
  id: string;
  phone: string | null;
  display_name: string;
  role: UserRole;
  goals: string[];
  wake_time: string;
  sleep_time: string;
  busy_period: string;
  body_context_enabled: boolean;
  onboarded: boolean;
  work_start: string;
  work_end: string;
  dnd_start: string;
  dnd_end: string;
  travel_intensity_pref: TravelIntensity;
  default_task_duration: number;
  created_at: string;
}

export interface EmaRecord {
  id: string;
  user_id: string;
  energy: number;
  mood: string | null;
  ema_type: EmaType;
  note: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  start_time: string | null;
  end_time: string | null;
  deadline: string | null;
  est_duration: number;
  priority: TaskPriority;
  flexibility: TaskFlexibility;
  load_type: LoadType;
  load_level: number;
  status: TaskStatus;
  source: string;
  locked: boolean;
  actual_duration: number | null;
  created_at: string;
}

export interface Activity {
  id: string;
  user_id: string;
  name: string;
  category: ActivityCategory;
  default_duration: number;
  context_tags: string[];
  want_try: boolean;
  created_at: string;
}

export interface ActivityImpact {
  id: string;
  user_id: string;
  activity_id: string | null;
  activity_name: string;
  energy_before: number;
  energy_after: number;
  mood: string | null;
  created_at: string;
}

export interface TravelPlan {
  id: string;
  user_id: string;
  destination: string;
  available_minutes: number;
  preferences: string[];
  intensity: TravelIntensity;
  planned_energy: number;
  status: TravelPlanStatus;
  created_at: string;
}

export interface TravelNode {
  id: string;
  travel_plan_id: string;
  name: string;
  node_time: string | null;
  walk_distance: number;
  locked: boolean;
  must_visit: boolean;
  estimated_minutes: number;
  status: TravelNodeStatus;
  sort_order: number;
  created_at: string;
}

export interface BodyRecord {
  id: string;
  user_id: string;
  period_start: string | null;
  period_end: string | null;
  flow: FlowLevel | null;
  pain: number | null;
  symptoms: string[];
  cycle_length: number | null;
  period_days: number | null;
  created_at: string;
}

// 经期阶段（自动推算）
export type CyclePhase = 'menstrual' | 'follicular' | 'ovulatory' | 'luteal' | 'premenstrual';

export interface CycleStatus {
  phase: CyclePhase;
  cycleDay: number; // 周期第几天（1-based）
  cycleLength: number;
  periodDays: number;
  energyAdjustment: number; // 精力修正（百分点，负为折扣）
  nextPeriodDate: string; // 下周期开始日期 YYYY-MM-DD
  lastPeriodStart: string;
  isPredicted: boolean; // 是否基于跨周期推算
  isCalibrated: boolean; // 修正值是否来自个人历史校准（否则为默认值）
  sampleCount: number; // 当前阶段历史样本数
}

export interface ModelState {
  id: string;
  user_id: string;
  baseline: number;
  sample_count: number;
  last_calibrated: string | null;
  model_version: string;
  updated_at: string;
}

// 精力曲线点
export interface EnergyPoint {
  time: Date;
  energy: number;
}

// 精力预测结果
export interface EnergyForecast {
  currentEnergy: number;
  confidence: number;
  source: '预测' | '刚刚由你更新';
  curve: EnergyPoint[];
  highWindows: { start: Date; end: Date }[];
  lowWindows: { start: Date; end: Date }[];
  cycle: CycleStatus | null; // 经期阶段（需授权且已录入经期数据）
}

// 重排改动项
export interface ReplanChange {
  taskId: string;
  title: string;
  oldTime: string | null;
  newTime: string | null;
  reason: string;
}

// AI 建议
export interface AISuggestion {
  main: string;
  alternative?: string;
}

// 专注会话记录
export interface FocusSession {
  id: string;
  user_id: string;
  task_id: string | null;
  task_title: string | null;
  duration_minutes: number;
  started_at: string;
  ended_at: string;
  energy_start: number;
  energy_end: number | null;
  created_at: string;
}

// 休息会话记录
export interface RestSession {
  id: string;
  user_id: string;
  rest_type: 'breathing' | 'relaxation';
  duration_seconds: number;
  started_at: string;
  ended_at: string;
  created_at: string;
}