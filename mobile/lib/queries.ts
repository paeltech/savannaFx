import { useEffect } from 'react';
import { queryOptions, useQuery, type QueryKey } from '@tanstack/react-query';
import type { Signal, SignalUpdate } from '../../shared/types/signal';
import type { TradeAnalysis } from '../../shared/types/analysis';
import type { TradingTipRow } from '../../shared/utils/trading-tips';
import { fetchSignalAccessDetails } from '../../shared/utils/signal-payment';
import { getUser, MINUTE, queryClient, SECOND, useUser, type LiveTopic } from './cache';
import { supabase } from './supabase';

export interface EventItem {
  id: string;
  title: string;
  organizer: string;
  description: string;
  category: string;
  type: 'Physical' | 'Virtual' | 'Hybrid';
  location: string | null;
  capacity: number;
  cover_image_url: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
  registration_count?: number;
}

export interface EventDetail extends EventItem {
  registration_start_date: string | null;
  registration_end_date: string | null;
}

export type AnalysisRow = TradeAnalysis & { chart_image_url?: string | null };

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  notification_type: string;
  read: boolean;
  created_at: string;
  metadata?: { signal_id?: string; event_id?: string; analysis_id?: string } | null;
}

export interface Profile {
  full_name: string | null;
  phone_number: string | null;
}

type DbError = { code?: string; message?: string } | null;

const NOT_FOUND = 'PGRST116';

function fail(what: string, error: unknown): never {
  console.error(`Error fetching ${what}:`, error);
  throw error;
}

function rows<T>(what: string, res: { data: unknown; error: DbError }): T[] {
  if (res.error) fail(what, res.error);
  return (res.data ?? []) as T[];
}

/** A single row, or null when it does not exist. */
function row<T>(what: string, res: { data: unknown; error: DbError }): T | null {
  if (res.error?.code === NOT_FOUND) return null;
  if (res.error) fail(what, res.error);
  return (res.data ?? null) as T | null;
}

const invalidate = (queryKey: QueryKey) => queryClient.invalidateQueries({ queryKey });

/* ---------- Signal access ---------- */

type Access = { active: boolean; endDate: string | null };
const NO_ACCESS: Access = { active: false, endDate: null };
const accessKey = ['signal-access'];

const isLive = (a: Access | undefined): a is Access => Boolean(a?.active && a.endDate && new Date(a.endDate).getTime() > Date.now());

/** Paid content together with the moment the pass behind it ends. */
export type Gated<T> = { access: true; endDate: string; data: T } | { access: false };

async function checkAccess(userId: string, force: boolean): Promise<Access> {
  const cached = queryClient.getQueryState<Access>(accessKey);
  const fresh = cached?.data && !cached.isInvalidated && Date.now() - cached.dataUpdatedAt < 30 * SECOND;
  // A denial is always rechecked, so a new pass unlocks at once.
  if (!force && fresh && isLive(cached.data)) return cached.data;
  return queryClient.fetchQuery({
    queryKey: accessKey,
    staleTime: 0,
    queryFn: async () => {
      try {
        const before = queryClient.getQueryData<Access>(accessKey)?.active;
        const wasDenied = before === false;
        const access = await fetchSignalAccessDetails(supabase, userId);
        if (!access.active) revokeSignals();
        // A new pass opens every screen that was showing the lock.
        else if (wasDenied) setTimeout(() => invalidate(['paid']), 0);
        // The database shows signal notifications only while access lasts.
        if (before !== undefined && before !== access.active) invalidate(['notifications']);
        return access;
      } catch (error) {
        console.error('Error checking signal access:', error);
        revokeSignals();
        return NO_ACCESS;
      }
    },
  });
}

/** Hides paid content everywhere as soon as access is gone. */
function revokeSignals() {
  queryClient.setQueriesData<Gated<unknown>>({ queryKey: ['paid'] }, (old) => (old?.access ? { access: false } : old));
}

/**
 * Loads paid content alongside the access check and keeps it only when
 * access is confirmed. The database enforces the same rule.
 */
async function gated<T>(userId: string, load: () => Promise<T>, force = false): Promise<Gated<T>> {
  const known = queryClient.getQueryData<Access>(accessKey);
  const early = known && !isLive(known) ? null : load();
  early?.catch(() => {});
  const access = await checkAccess(userId, force);
  if (!access.active || !access.endDate) return { access: false };
  return { access: true, endDate: access.endDate, data: await (early ?? load()) };
}

const forced = new Set<string>();

function paidQuery<T>(key: readonly unknown[], userId: string | undefined, load: () => Promise<T>, seed?: () => Gated<T> | undefined) {
  const queryKey = ['paid', ...key];
  const id = JSON.stringify(queryKey);
  return queryOptions({
    queryKey,
    enabled: Boolean(userId),
    staleTime: (q) => (q.state.data?.access ? 30 * SECOND : 0),
    queryFn: () => gated(userId!, load, forced.delete(id)),
    initialData: seed,
    // Seeded content shows at once and is refreshed behind it.
    initialDataUpdatedAt: 0,
  });
}

/** Refetches a paid query with a fresh access check. */
export function refreshPaid(queryKey: QueryKey) {
  forced.add(JSON.stringify(queryKey));
  return queryClient.refetchQueries({ queryKey, exact: true }, { cancelRefetch: true });
}

/** Reads a paid query, treating an expired pass as no access. */
export function usePaidQuery<T>(options: ReturnType<typeof paidQuery<T>>) {
  const query = useQuery(options);
  const value = query.data as Gated<T> | undefined;
  const endDate = value?.access ? value.endDate : null;
  const expired = endDate !== null && new Date(endDate).getTime() <= Date.now();
  const { queryKey } = options;
  useEffect(() => {
    if (!endDate) return;
    const left = new Date(endDate).getTime() - Date.now();
    // Longer waits overflow timers; the next visit or refresh covers them.
    if (left > 24 * 60 * MINUTE) return;
    const timer = setTimeout(() => refreshPaid(queryKey), Math.max(0, left) + 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endDate]);
  const access: boolean | null = value ? value.access && !expired : query.isError ? false : null;
  return {
    access,
    data: value?.access && !expired ? value.data : undefined,
    isFetching: query.isFetching,
    refresh: () => refreshPaid(queryKey),
  };
}

/* ---------- Signals ---------- */

type SignalWithUpdates = Signal & { signal_updates?: { id: string }[] };
export type SignalFeed = { signals: Signal[]; updates: Record<string, number> };

let canEmbed = true;

/** Signals and their update counts in one request. */
async function loadSignals(latestOnly: boolean): Promise<SignalFeed> {
  const select = (columns: string) => {
    let q = supabase.from('signals').select(columns);
    if (latestOnly) q = q.eq('status', 'active');
    return q.order('created_at', { ascending: false }).limit(latestOnly ? 1 : 20);
  };
  const updates: Record<string, number> = {};

  if (canEmbed) {
    const res = await select('*, signal_updates(id)').eq('signal_updates.revision_type', 'update');
    if (!res.error) {
      const signals = ((res.data ?? []) as unknown as SignalWithUpdates[]).map(({ signal_updates, ...signal }) => {
        updates[signal.id] = signal_updates?.length ?? 0;
        return signal as Signal;
      });
      return { signals, updates };
    }
    // PGRST200/201: the relationship cannot be embedded. Fall back to two requests.
    if (res.error.code !== 'PGRST200' && res.error.code !== 'PGRST201') fail('signals', res.error);
    canEmbed = false;
  }

  const signals = rows<Signal>('signals', await select('*'));
  if (signals.length > 0) {
    const { data } = await supabase
      .from('signal_updates')
      .select('signal_id')
      .in('signal_id', signals.map((s) => s.id))
      .eq('revision_type', 'update');
    for (const u of (data ?? []) as { signal_id: string }[]) updates[u.signal_id] = (updates[u.signal_id] ?? 0) + 1;
  }
  return { signals, updates };
}

export const signalsQuery = (userId?: string) => paidQuery(['signals'], userId, () => loadSignals(false));
export const latestSignalQuery = (userId?: string) => paidQuery(['latest-signal'], userId, () => loadSignals(true));

export type SignalWithHistory = { signal: Signal | null; updates: SignalUpdate[] | null };

export const signalQuery = (userId: string | undefined, id: string) =>
  paidQuery<SignalWithHistory>(
    ['signal', id],
    userId,
    async () => {
      const [signalRes, updatesRes] = await Promise.all([
        supabase.from('signals').select('*').eq('id', id).single(),
        supabase.from('signal_updates').select('*').eq('signal_id', id).order('created_at', { ascending: true }),
      ]);
      if (updatesRes.error) console.error('Error fetching signal updates:', updatesRes.error);
      return { signal: row<Signal>('signal', signalRes), updates: (updatesRes.data ?? []) as SignalUpdate[] };
    },
    () => {
      for (const name of ['signals', 'latest-signal']) {
        const feed = queryClient.getQueryData<Gated<SignalFeed>>(['paid', name]);
        const signal = feed?.access ? feed.data.signals.find((s) => s.id === id) : undefined;
        // `updates: null` marks history that is still loading.
        if (feed?.access && signal) return { access: true, endDate: feed.endDate, data: { signal, updates: null } };
      }
      return undefined;
    },
  );

export const membershipQuery = (userId?: string) => paidQuery(['membership'], userId, async () => true);

export const signalsLive: LiveTopic = {
  name: 'signals-changes',
  tables: ['signals', 'signal_updates'],
  onChange: () => {
    invalidate(accessKey);
    invalidate(['paid']);
  },
};

/* ---------- Analysis ---------- */

export const analysesQuery = queryOptions({
  queryKey: ['analyses'],
  staleTime: MINUTE,
  queryFn: async () =>
    rows<AnalysisRow>('analyses', await supabase.from('trade_analyses').select('*').order('analysis_date', { ascending: false }).limit(20)),
});

export const latestAnalysisQuery = queryOptions({
  queryKey: ['latest-analysis'],
  staleTime: MINUTE,
  queryFn: async () =>
    rows<Pick<TradeAnalysis, 'id' | 'title' | 'trading_pair' | 'analysis_date'>>(
      'analysis',
      await supabase.from('trade_analyses').select('id, title, trading_pair, analysis_date').order('analysis_date', { ascending: false }).limit(1),
    )[0] ?? null,
});

export const analysisQuery = (id: string) =>
  queryOptions({
    queryKey: ['analysis', id],
    staleTime: MINUTE,
    queryFn: async () => row<AnalysisRow>('analysis', await supabase.from('trade_analyses').select('*').eq('id', id).single()),
    initialData: () => queryClient.getQueryData(analysesQuery.queryKey)?.find((a) => a.id === id),
    initialDataUpdatedAt: 0,
  });

export const analysesLive: LiveTopic = {
  name: 'analyses-changes',
  tables: ['trade_analyses'],
  onChange: () => {
    invalidate(['analyses']);
    invalidate(['latest-analysis']);
    invalidate(['analysis']);
  },
};

/* ---------- Events ---------- */

const EVENT_COLUMNS =
  'id, title, organizer, description, category, type, location, capacity, cover_image_url, start_date, end_date, status, registration_start_date, registration_end_date';

export const eventsQuery = queryOptions({
  queryKey: ['events'],
  staleTime: 2 * MINUTE,
  queryFn: async () =>
    rows<EventDetail>('events', await supabase.from('events').select(EVENT_COLUMNS).eq('status', 'published').order('start_date', { ascending: true })),
});

export const upcomingEventsQuery = queryOptions({
  queryKey: ['upcoming-events'],
  staleTime: 2 * MINUTE,
  queryFn: async () =>
    rows<EventDetail>(
      'events',
      await supabase
        .from('events')
        .select(EVENT_COLUMNS)
        .eq('status', 'published')
        .gte('start_date', new Date().toISOString())
        .order('start_date', { ascending: true })
        .limit(6),
    ),
});

export const eventQuery = (id: string) =>
  queryOptions({
    queryKey: ['event', id],
    staleTime: MINUTE,
    queryFn: async () =>
      row<EventDetail>('event', await supabase.from('events').select(EVENT_COLUMNS).eq('id', id).eq('status', 'published').single()),
    initialData: () =>
      queryClient.getQueryData(eventsQuery.queryKey)?.find((e) => e.id === id) ??
      queryClient.getQueryData(upcomingEventsQuery.queryKey)?.find((e) => e.id === id),
    initialDataUpdatedAt: 0,
  });

export type EventRegistration = { count: number | null; status: string | null };

export const registrationQuery = (userId: string | undefined, id: string) =>
  queryOptions({
    queryKey: ['event-registration', id, userId ?? null],
    queryFn: async (): Promise<EventRegistration> => {
      const [count, reg] = await Promise.all([
        supabase.rpc('get_event_registration_count', { event_uuid: id }),
        userId
          ? supabase.from('event_registrations').select('registration_status').eq('event_id', id).eq('user_id', userId).maybeSingle()
          : null,
      ]);
      return {
        count: !count.error && typeof count.data === 'number' ? count.data : null,
        status: reg?.data?.registration_status ?? null,
      };
    },
  });

/* ---------- Tips ---------- */

export const tipsQuery = queryOptions({
  queryKey: ['tips'],
  staleTime: 10 * MINUTE,
  queryFn: async () =>
    rows<TradingTipRow>(
      'tips',
      await supabase
        .from('trading_tips')
        .select('id, title, body, content_kind, sort_order, active')
        .eq('active', true)
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true }),
    ),
});

/* ---------- Account ---------- */

export const profileQuery = (userId?: string) =>
  queryOptions({
    queryKey: ['profile'],
    enabled: Boolean(userId),
    staleTime: 5 * MINUTE,
    queryFn: async () => row<Profile>('profile', await supabase.from('user_profiles').select('*').eq('id', userId!).single()),
  });

export const unreadQuery = (userId?: string) =>
  queryOptions({
    queryKey: ['notifications', 'unread'],
    enabled: Boolean(userId),
    staleTime: 15 * SECOND,
    queryFn: async () => {
      const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId!)
        .eq('read', false)
        .eq('deleted', false);
      if (error) fail('unread notifications count', error);
      return count || 0;
    },
  });

export const notificationsQuery = (userId?: string) =>
  queryOptions({
    queryKey: ['notifications', 'list'],
    enabled: Boolean(userId),
    staleTime: 15 * SECOND,
    queryFn: async () =>
      rows<NotificationItem>(
        'notifications',
        await supabase.from('notifications').select('*').eq('user_id', userId!).order('created_at', { ascending: false }).limit(50),
      ),
  });

export const refreshNotifications = () => invalidate(['notifications']);

export const notificationsLive: LiveTopic = { name: 'notifications-updates', tables: ['notifications'], onChange: refreshNotifications };

/** The signed-in user's id, for building queries in components. */
export const useUserId = () => useUser()?.id;

/* ---------- Prefetching ---------- */

/** Starts loading Home before its screen mounts. */
export function prefetchHome() {
  const id = getUser()?.id;
  if (!id) return;
  queryClient.prefetchQuery(latestSignalQuery(id));
  queryClient.prefetchQuery(upcomingEventsQuery);
  queryClient.prefetchQuery(latestAnalysisQuery);
  queryClient.prefetchQuery(unreadQuery(id));
}

/** Warms the other tabs so the first visit opens with content. */
export function prefetchTabs() {
  const id = getUser()?.id;
  if (!id) return;
  queryClient.prefetchQuery(signalsQuery(id));
  queryClient.prefetchQuery(analysesQuery);
  queryClient.prefetchQuery(profileQuery(id));
  queryClient.prefetchQuery(membershipQuery(id));
  queryClient.prefetchQuery(notificationsQuery(id));
}
