import { createClient } from '@supabase/supabase-js'

// Web 端：浏览器自带 localStorage，无需 expo-sqlite 的 polyfill。
// （expo-sqlite 在 Web 为 stub，其 localStorage/install 会破坏全局 localStorage，
//  导致 Supabase auth.getSession() 挂起，进而使首页/旅途页一直转圈。）
const supabaseUrl: string = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey: string = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'placeholder'

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: localStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})