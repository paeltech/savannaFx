import { createClient } from '@supabase/supabase-js';
import type { AuthError } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../../shared/constants/supabase';
import { isNetworkError } from './auth-errors';

// Supabase reads the session before every request, so native reads are served
// from memory after the first. Only this adapter writes these keys.
const memory = new Map<string, Promise<string | null>>();

// SecureStore is native-only. Expo web needs browser storage for the auth session.
const AuthStorageAdapter = {
  getItem: async (key: string) => {
    if (Platform.OS === 'web') {
      return globalThis.localStorage?.getItem(key) ?? null;
    }
    let value = memory.get(key);
    if (!value) {
      value = SecureStore.getItemAsync(key);
      memory.set(key, value);
      value.catch(() => {
        if (memory.get(key) === value) memory.delete(key);
      });
    }
    return value;
  },
  setItem: async (key: string, value: string) => {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(key, value);
      return;
    }
    memory.set(key, Promise.resolve(value));
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (error) {
      memory.delete(key);
      throw error;
    }
  },
  removeItem: async (key: string) => {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.removeItem(key);
      return;
    }
    memory.set(key, Promise.resolve(null));
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      memory.delete(key);
      throw error;
    }
  },
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: AuthStorageAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/** Detect stale SecureStore session (revoked user, rotated keys, simulator reinstall, etc.). */
export function isInvalidRefreshTokenError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as AuthError & { code?: string; name?: string; status?: number };
  const msg = (e.message || '').toLowerCase();
  const code = (e.code || '').toLowerCase();
  const name = String(e.name || '').toLowerCase();
  if ((name === 'authapierror' || name.includes('authapi')) && msg.includes('refresh')) return true;
  return (
    msg.includes('refresh token') ||
    msg.includes('invalid grant') ||
    code === 'refresh_token_not_found' ||
    code === 'invalid_refresh_token'
  );
}

/**
 * Clears local session when refresh fails so the app stops retrying and the user can sign in again.
 * Call once early in startup (e.g. root layout, alongside font loading).
 */
export async function recoverFromInvalidRefreshToken(): Promise<void> {
  try {
    const { error } = await supabase.auth.getSession();
    if (error && (isInvalidRefreshTokenError(error) || isNetworkError(error))) {
      await supabase.auth.signOut({ scope: 'local' });
    }
  } catch (e) {
    if (isInvalidRefreshTokenError(e) || isNetworkError(e)) {
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch {
        /* ignore */
      }
    }
  }
}

/** Quick connectivity check before auth actions (optional). */
export async function canReachSupabase(): Promise<boolean> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/health`, {
      method: 'GET',
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
    });
    return res.ok || res.status === 401;
  } catch {
    return false;
  }
}
