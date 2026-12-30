import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../../shared/constants/colors';
import { ChevronLeft, Bell, History, Edit3 } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';
import type { Signal, SignalUpdate } from '../../../shared/types/signal';
import { fetchPaidSignalAccess } from '../../../shared/utils/signal-payment';
import SignalPaywall from '../../components/SignalPaywall';
import { useUnreadNotificationsCount } from '../../hooks/use-unread-notifications';
import { Fonts, tabularNums } from '../../constants/Typography';

const FIELD_LABELS: Record<string, string> = {
  trading_pair: 'Trading pair',
  signal_type: 'Type',
  entry_price: 'Entry',
  stop_loss: 'Stop loss',
  take_profit_1: 'TP1',
  take_profit_2: 'TP2',
  take_profit_3: 'TP3',
  title: 'Title',
  analysis: 'Analysis',
  confidence_level: 'Confidence',
  status: 'Status',
};

export default function SignalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [signal, setSignal] = useState<Signal | null>(null);
  const [updates, setUpdates] = useState<SignalUpdate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const { unreadCount } = useUnreadNotificationsCount();

  const fetchSignalAndUpdates = useCallback(async (isRefreshing = false) => {
    if (!id) return;
    try {
      if (!isRefreshing) setIsLoading(true);
      const [signalRes, updatesRes] = await Promise.all([
        supabase.from('signals').select('*').eq('id', id).single(),
        supabase
          .from('signal_updates')
          .select('*')
          .eq('signal_id', id)
          .order('created_at', { ascending: true }),
      ]);
      if (signalRes.error) {
        console.error('Error fetching signal:', signalRes.error);
        setSignal(null);
      } else {
        setSignal(signalRes.data);
      }
      if (updatesRes.error) {
        console.error('Error fetching signal updates:', updatesRes.error);
        setUpdates([]);
      } else {
        setUpdates(updatesRes.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      if (!isRefreshing) setIsLoading(false);
    }
  }, [id]);

  const refreshAccess = useCallback(async () => {
    const deny = () => {
      setHasAccess(false);
      setSignal(null);
      setUpdates([]);
      setIsLoading(false);
      return false;
    };
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return deny();
    try {
      const paid = await fetchPaidSignalAccess(supabase, session.user.id);
      setHasAccess(paid);
      if (!paid) {
        setSignal(null);
        setUpdates([]);
        setIsLoading(false);
      }
      return paid;
    } catch (error) {
      console.error('Error checking signal access:', error);
      return deny();
    }
  }, []);

  useEffect(() => {
    refreshAccess();
  }, [refreshAccess]);

  useEffect(() => {
    if (id && hasAccess) fetchSignalAndUpdates();
  }, [id, hasAccess, fetchSignalAndUpdates]);

  const onRefresh = async () => {
    setRefreshing(true);
    const paid = await refreshAccess();
    if (paid) await fetchSignalAndUpdates(true);
    setRefreshing(false);
  };

  const initialSnapshot = updates.find((u) => u.revision_type === 'initial');
  const updateRevisions = updates.filter((u) => u.revision_type === 'update');

  // Fields that differ from initial snapshot → highlight in copper on Current card
  const currentChangedFields = (() => {
    const base = initialSnapshot?.snapshot;
    if (!signal || !base || typeof base !== 'object') return new Set<string>();
    const changed = new Set<string>();
    const keys: (keyof Signal)[] = [
      'trading_pair', 'signal_type', 'entry_price', 'stop_loss',
      'take_profit_1', 'take_profit_2', 'take_profit_3',
      'confidence_level', 'status',
    ];
    for (const key of keys) {
      const a = signal[key];
      const b = (base as Record<string, unknown>)[key];
      const norm = (v: unknown) => (v == null ? null : typeof v === 'number' ? v : String(v));
      if (norm(a) !== norm(b)) changed.add(key);
    }
    return changed;
  })();

  const formatTime = (dateString: string) => {
    const d = new Date(dateString);
    return d.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const renderValue = (v: number | string | null) =>
    v == null ? '—' : String(v);

  if (hasAccess === null || (isLoading && !signal)) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ChevronLeft size={28} color={Colors.primary} strokeWidth={2.5} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Signal details</Text>
          <TouchableOpacity
            style={styles.notificationIcon}
            onPress={() => router.push('/notifications')}
          >
            <Bell size={20} color={Colors.primary} strokeWidth={2} />
            {unreadCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (hasAccess === false) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ChevronLeft size={28} color={Colors.primary} strokeWidth={2.5} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Signal details</Text>
          <View style={styles.headerPlaceholder} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <SignalPaywall onPaid={refreshAccess} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!signal) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ChevronLeft size={28} color={Colors.primary} strokeWidth={2.5} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Signal details</Text>
          <View style={styles.headerPlaceholder} />
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Signal not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ChevronLeft size={28} color={Colors.primary} strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Signal details</Text>
        <TouchableOpacity
          style={styles.notificationIcon}
          onPress={() => router.push('/notifications')}
        >
          <Bell size={20} color={Colors.primary} strokeWidth={2} />
          {unreadCount > 0 && (
            <View style={styles.notificationBadge}>
              <Text style={styles.notificationBadgeText}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      >
        {/* Current state (from signals row) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Current</Text>
          <View style={styles.card}>
            <View style={styles.signalHeader}>
              <Text style={[
                styles.signalPair,
                currentChangedFields.has('trading_pair') && styles.valueChanged,
              ]}>
                {signal.trading_pair}
              </Text>
              <View
                style={[
                  styles.typeBadge,
                  signal.signal_type === 'buy' ? styles.buyBadge : styles.sellBadge,
                  currentChangedFields.has('signal_type') && styles.typeBadgeChanged,
                ]}
              >
                <Text style={styles.typeBadgeText}>{signal.signal_type.toUpperCase()}</Text>
              </View>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Entry</Text>
              <Text style={[
                styles.value,
                currentChangedFields.has('entry_price') && styles.valueChanged,
              ]}>
                {renderValue(signal.entry_price)}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Stop loss</Text>
              <Text style={[
                styles.value,
                currentChangedFields.has('stop_loss') && styles.valueChanged,
              ]}>
                {renderValue(signal.stop_loss)}
              </Text>
            </View>
            {signal.take_profit_1 != null && (
              <View style={styles.row}>
                <Text style={styles.label}>TP1</Text>
                <Text style={[
                  styles.value,
                  currentChangedFields.has('take_profit_1') && styles.valueChanged,
                ]}>
                  {renderValue(signal.take_profit_1)}
                </Text>
              </View>
            )}
            {signal.take_profit_2 != null && (
              <View style={styles.row}>
                <Text style={styles.label}>TP2</Text>
                <Text style={[
                  styles.value,
                  currentChangedFields.has('take_profit_2') && styles.valueChanged,
                ]}>
                  {renderValue(signal.take_profit_2)}
                </Text>
              </View>
            )}
            {signal.take_profit_3 != null && (
              <View style={styles.row}>
                <Text style={styles.label}>TP3</Text>
                <Text style={[
                  styles.value,
                  currentChangedFields.has('take_profit_3') && styles.valueChanged,
                ]}>
                  {renderValue(signal.take_profit_3)}
                </Text>
              </View>
            )}
            {signal.confidence_level && (
              <View style={styles.row}>
                <Text style={styles.label}>Confidence</Text>
                <Text style={[
                  styles.value,
                  currentChangedFields.has('confidence_level') && styles.valueChanged,
                ]}>
                  {signal.confidence_level}
                </Text>
              </View>
            )}
            <View style={styles.row}>
              <Text style={styles.label}>Status</Text>
              <Text style={[
                styles.value,
                currentChangedFields.has('status') && styles.valueChanged,
              ]}>
                {signal.status}
              </Text>
            </View>
            <Text style={styles.meta}>Updated {formatTime(signal.updated_at)}</Text>
          </View>
        </View>

        {/* Initial state (from first snapshot if any) */}
        {initialSnapshot?.snapshot && typeof initialSnapshot.snapshot === 'object' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Initial (at first update)</Text>
            <View style={styles.card}>
              <Text style={styles.updateTime}>
                {formatTime(initialSnapshot.created_at)}
              </Text>
              {Object.entries(initialSnapshot.snapshot).map(([key, val]) => (
                <View key={key} style={styles.row}>
                  <Text style={styles.label}>{FIELD_LABELS[key] || key}</Text>
                  <Text style={styles.value}>{renderValue(val as number | string | null)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Update history */}
        {updateRevisions.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <History size={18} color={Colors.primary} strokeWidth={2} />
              <Text style={styles.sectionTitle}>Updates ({updateRevisions.length})</Text>
            </View>
            {updateRevisions.map((rev, idx) => (
              <View key={rev.id} style={styles.updateCard}>
                <View style={styles.updateHeader}>
                  <Edit3 size={16} color={Colors.primary} strokeWidth={2} />
                  <Text style={styles.updateTime}>{formatTime(rev.created_at)}</Text>
                </View>
                {rev.changes &&
                  typeof rev.changes === 'object' &&
                  Object.entries(rev.changes).map(([field, change]) => {
                    const c = change as { old?: number | string | null; new?: number | string | null };
                    return (
                      <View key={field} style={styles.changeRow}>
                        <Text style={styles.label}>{FIELD_LABELS[field] || field}</Text>
                        <Text style={styles.changeText}>
                          {renderValue(c.old ?? null)} → {renderValue(c.new ?? null)}
                        </Text>
                      </View>
                    );
                  })}
              </View>
            ))}
          </View>
        )}

        {updates.length === 0 && (
          <Text style={styles.noUpdates}>No updates for this signal</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 8,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: Colors.foreground,
    fontSize: 20,
    fontFamily: Fonts.bold,
  },
  headerPlaceholder: { width: 44, height: 44 },
  notificationIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.card,
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.loss,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    color: Colors.statusForeground,
    fontSize: 10,
    fontFamily: Fonts.bold,
    lineHeight: 12,
  },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  loadingContainer: { paddingVertical: 60, alignItems: 'center' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  emptyText: { color: Colors.mutedForeground, fontSize: 16, fontFamily: Fonts.regular },
  section: { marginBottom: 24 },
  sectionTitle: {
    color: Colors.primary,
    fontSize: 13,
    fontFamily: Fonts.regular,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  updateCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  updateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  updateTime: {
    color: Colors.mutedForeground,
    fontSize: 12,
    fontFamily: Fonts.regular,
    marginBottom: 8,
  },
  signalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  signalPair: {
    color: Colors.foreground,
    fontSize: 22,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
  },
  typeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  buyBadge: { backgroundColor: Colors.gain },
  sellBadge: { backgroundColor: Colors.loss },
  typeBadgeText: {
    color: Colors.statusForeground,
    fontSize: 12,
    fontFamily: Fonts.bold,
    letterSpacing: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  changeRow: { paddingVertical: 4 },
  label: {
    color: Colors.mutedForeground,
    fontSize: 14,
    fontFamily: Fonts.regular,
  },
  value: {
    ...tabularNums,
    color: Colors.foreground,
    fontSize: 14,
    fontFamily: Fonts.regular,
  },
  valueChanged: {
    color: Colors.primary,
    fontFamily: Fonts.bold,
  },
  typeBadgeChanged: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  changeText: {
    color: Colors.primary,
    fontSize: 13,
    fontFamily: Fonts.regular,
    marginLeft: 4,
  },
  meta: {
    color: Colors.foregroundSubtle,
    fontSize: 11,
    fontFamily: Fonts.regular,
    marginTop: 12,
  },
  noUpdates: {
    color: Colors.foregroundSubtle,
    fontSize: 14,
    fontFamily: Fonts.regular,
    textAlign: 'center',
    marginTop: 16,
  },
});
