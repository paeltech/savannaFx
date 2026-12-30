import { useEffect, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { focusManager, QueryClient, type QueryKey } from '@tanstack/react-query';
import type { RealtimeChannel, User } from '@supabase/supabase-js';
import { supabase } from './supabase';

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;

/** In-memory cache shared by every screen. Belongs to one signed-in user at a time. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * SECOND,
      gcTime: 30 * MINUTE,
      retry: false,
      // Screens show their own error states when offline.
      networkMode: 'always',
    },
  },
});

if (Platform.OS !== 'web') {
  focusManager.setEventListener((setFocused) => {
    const sub = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
    return () => sub.remove();
  });
}

/* ---------- Signed-in user ---------- */

let user: User | null = null;
const userListeners = new Set<() => void>();

function setUser(next: User | null) {
  const changedOwner = (user?.id ?? null) !== (next?.id ?? null);
  if (changedOwner && user) clearCache();
  user = next;
  userListeners.forEach((l) => l());
}

const subscribeUser = (l: () => void) => {
  userListeners.add(l);
  return () => {
    userListeners.delete(l);
  };
};

export const getUser = () => user;

/** The signed-in user, available on the first render. */
export function useUser(): User | null {
  return useSyncExternalStore(subscribeUser, getUser, getUser);
}

/* ---------- Storage between launches ---------- */

const STORE_KEY = 'savannafx.cache.v1';
const STORE_MAX_AGE = 24 * 60 * MINUTE;
/** Only shared editorial content is written to disk. Paid signals and personal data stay in memory. */
const PERSISTED = new Set(['analyses', 'latest-analysis', 'events', 'upcoming-events', 'tips']);

type Stored = { userId: string; entries: [QueryKey, unknown, number][] };

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function save() {
  saveTimer = null;
  if (!user) return;
  const entries: Stored['entries'] = queryClient
    .getQueryCache()
    .getAll()
    .filter((q) => PERSISTED.has(String(q.queryKey[0])) && q.state.data !== undefined)
    .map((q) => [q.queryKey, q.state.data, q.state.dataUpdatedAt]);
  AsyncStorage.setItem(STORE_KEY, JSON.stringify({ userId: user.id, entries } satisfies Stored)).catch(() => {});
}

async function restore(userId: string) {
  try {
    const raw = await AsyncStorage.getItem(STORE_KEY);
    if (!raw) return;
    const stored = JSON.parse(raw) as Stored;
    if (stored.userId !== userId || user?.id !== userId) return;
    for (const [key, data, at] of stored.entries) {
      if (!PERSISTED.has(String(key[0])) || Date.now() - at > STORE_MAX_AGE) continue;
      if (queryClient.getQueryData(key) !== undefined) continue;
      queryClient.setQueryData(key, data, { updatedAt: at });
      // Restored content shows at once and is always refreshed.
      queryClient.invalidateQueries({ queryKey: key, exact: true });
    }
  } catch {
    AsyncStorage.removeItem(STORE_KEY).catch(() => {});
  }
}

queryClient.getQueryCache().subscribe((event) => {
  if (event.type !== 'updated' || event.action.type !== 'success' || event.action.manual) return;
  if (!saveTimer && PERSISTED.has(String(event.query.queryKey[0]))) saveTimer = setTimeout(save, SECOND);
});

/* ---------- Live updates ---------- */

type Live = { channel: RealtimeChannel; users: number; timer: ReturnType<typeof setTimeout> | null };
const live = new Map<string, Live>();
let liveSeq = 0;

function closeLive(name: string) {
  const entry = live.get(name);
  if (!entry) return;
  if (entry.timer) clearTimeout(entry.timer);
  live.delete(name);
  supabase.removeChannel(entry.channel).catch(() => {});
}

/**
 * Keeps one realtime channel per topic however many screens listen, and
 * merges bursts of changes into a single refresh.
 */
function watch(name: string, tables: readonly string[], onChange: () => void) {
  let entry = live.get(name);
  if (!entry) {
    // A fresh topic avoids reusing a channel that is still closing.
    let channel = supabase.channel(`${name}-${++liveSeq}`);
    const created: Live = { channel, users: 0, timer: null };
    for (const table of tables) {
      channel = channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        if (created.timer) return;
        created.timer = setTimeout(() => {
          created.timer = null;
          onChange();
        }, 300);
      });
    }
    created.channel = channel.subscribe();
    live.set(name, created);
    entry = created;
  }
  const held = entry;
  held.users++;
  return () => {
    if (--held.users === 0 && live.get(name) === held) closeLive(name);
  };
}

export interface LiveTopic {
  name: string;
  tables: readonly string[];
  onChange: () => void;
}

export function useLive(topic: LiveTopic, enabled = true) {
  const userId = useUser()?.id;
  useEffect(() => {
    if (!enabled || !userId) return;
    return watch(topic.name, topic.tables, topic.onChange);
  }, [topic, enabled, userId]);
}

/* ---------- Lifecycle ---------- */

export function clearCache() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = null;
  [...live.keys()].forEach(closeLive);
  queryClient.clear();
  AsyncStorage.removeItem(STORE_KEY).catch(() => {});
}

let started = false;

/** Call once after the stored session has been validated. */
export async function startCache(onUser: () => void) {
  const { data } = await supabase.auth.getSession();
  setUser(data.session?.user ?? null);
  if (!started) {
    started = true;
    supabase.auth.onAuthStateChange((event, session) => {
      const before = user?.id;
      setUser(session?.user ?? null);
      if (event === 'SIGNED_OUT') clearCache();
      // Supabase asks listeners not to call it synchronously.
      if (user && user.id !== before) setTimeout(onUser, 0);
    });
  }
  if (user) {
    onUser();
    await restore(user.id);
  }
}
