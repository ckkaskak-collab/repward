import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, Session, SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
const configuredAuthRedirectUrl = process.env.EXPO_PUBLIC_SUPABASE_AUTH_REDIRECT_URL ?? '';
const canPersistAuthSession = Platform.OS !== 'web' || typeof window !== 'undefined';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        storage: canPersistAuthSession ? AsyncStorage : undefined,
        autoRefreshToken: true,
        persistSession: canPersistAuthSession,
        detectSessionInUrl: Platform.OS === 'web' && typeof window !== 'undefined',
      },
    })
  : null;

export function getSupabaseAuthRedirectUrl() {
  if (configuredAuthRedirectUrl) {
    return configuredAuthRedirectUrl;
  }

  if (typeof window !== 'undefined') {
    return `${window.location.origin}/settings`;
  }

  return undefined;
}

export async function testSupabaseConnection(): Promise<
  { ok: true; session: Session | null } | { ok: false; error: string }
> {
  if (!supabase) {
    const error = 'Supabase 环境变量未配置。';
    console.error('❌ Supabase 连接失败', error);
    return { ok: false, error };
  }

  try {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      console.error('❌ Supabase 连接失败', error.message);
      return { ok: false, error: error.message };
    }

    console.log('✅ Supabase 连接成功');
    return { ok: true, session: data.session ?? null };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('❌ Supabase 连接失败', message);
    return { ok: false, error: message };
  }
}
