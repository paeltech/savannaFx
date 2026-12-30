import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import type { User } from '@supabase/supabase-js';
import { ArrowRight, Calculator, CalendarDays, ChartCandlestick, Gauge, LifeBuoy, Lightbulb, Lock, UserRound, Users } from 'lucide-react-native';
import { router, type Href } from 'expo-router';
import { supabase } from '../lib/supabase';
import { capitalize } from '../lib/format';
import type { Signal } from '../../shared/types/signal';
import type { TradeAnalysis } from '../../shared/types/analysis';
import { fetchPaidSignalAccess } from '../../shared/utils/signal-payment';
import { getLogoLayout } from '../../shared/brand/logo';
import { Colors } from '../constants/Colors';
import { Images } from '../images';
import { LESSONS, type Lesson } from '../content/learning';
import BrandLogo from '../components/brand/BrandLogo';
import ShieldContour from '../components/brand/ShieldContour';
import NotificationBell from '../components/app/NotificationBell';
import SignalCard from '../components/app/SignalCard';
import EventCard, { type EventItem } from '../components/app/EventCard';
import { LessonCard, LessonSheet } from '../components/app/Learning';
import { PressableScale, Reveal } from '../components/motion';
import { BrandPanel, Card, Carousel, EmptyState, Fade, IconTile, Layout, ListGroup, ListItem, Radius, RiskNote, Row, Screen, Section, Skeleton, SkeletonCard, Space, Spacing, Text, type IconType } from '../components/ui';

const LOGO_WIDTH = 132;
const logoClear = getLogoLayout('horizontal', 'dark', LOGO_WIDTH).clearSpace;

const TOOLS: { label: string; icon: IconType; href: Href }[] = [
  { label: 'Calculator', icon: Calculator, href: '/calculator' },
  { label: 'Calendar', icon: CalendarDays, href: '/calendar' },
  { label: 'Sentiment', icon: Gauge, href: '/sentiment' },
  { label: 'Help', icon: LifeBuoy, href: '/help' },
];

export default function HomeScreen() {
  const [latestSignal, setLatestSignal] = useState<Signal | null>(null);
  const [latestSignalUpdateCount, setLatestSignalUpdateCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [latestAnalysis, setLatestAnalysis] = useState<Pick<TradeAnalysis, 'id' | 'title' | 'trading_pair'> | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.replace('/auth/login');
    } else {
      setUser(session.user);
    }
  };

  const fetchLatestSignal = async (isRefreshing = false) => {
    try {
      if (!isRefreshing) {
        setIsLoading(true);
      }
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        setHasAccess(false);
        setLatestSignal(null);
        return;
      }
      const paid = await fetchPaidSignalAccess(supabase, session.user.id);
      setHasAccess(paid);
      if (!paid) {
        setLatestSignal(null);
        setLatestSignalUpdateCount(0);
        return;
      }

      const { data, error } = await supabase
        .from('signals')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching signal:', error);
        setLatestSignal(null);
        setLatestSignalUpdateCount(0);
        return;
      }

      setLatestSignal(data);

      if (data?.id) {
        const { count, error: countError } = await supabase
          .from('signal_updates')
          .select('*', { count: 'exact', head: true })
          .eq('signal_id', data.id)
          .eq('revision_type', 'update');
        if (!countError && count != null) {
          setLatestSignalUpdateCount(count);
        } else {
          setLatestSignalUpdateCount(0);
        }
      } else {
        setLatestSignalUpdateCount(0);
      }
    } catch (error) {
      console.error('Error fetching signal:', error);
      setHasAccess(false);
      setLatestSignal(null);
      setLatestSignalUpdateCount(0);
    } finally {
      if (!isRefreshing) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    checkAuth();
    fetchLatestSignal();
  }, []);

  useEffect(() => {
    if (hasAccess !== true) return;

    const signalsChannel = supabase
      .channel('signals-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'signals' },
        () => { fetchLatestSignal(true); }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'signal_updates' },
        () => { fetchLatestSignal(true); }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(signalsChannel);
    };
  }, [hasAccess]);

  const fetchHighlights = useCallback(async () => {
    const [eventsRes, analysisRes] = await Promise.all([
      supabase.from('events').select('*').eq('status', 'published').gte('start_date', new Date().toISOString()).order('start_date', { ascending: true }).limit(6),
      supabase.from('trade_analyses').select('id, title, trading_pair').order('analysis_date', { ascending: false }).limit(1),
    ]);
    setEvents(eventsRes.error ? [] : eventsRes.data || []);
    setLatestAnalysis(analysisRes.data?.[0] ?? null);
  }, []);

  useEffect(() => {
    fetchHighlights();
  }, [fetchHighlights]);

  const onRefresh = () => Promise.all([fetchLatestSignal(true), fetchHighlights()]);
  const firstName = capitalize(String(user?.user_metadata?.full_name || '').trim().split(/\s+/)[0]);

  return (
    <Screen
      tab
      back={false}
      header="large"
      title="Home"
      headerLeft={
        <View style={{ flex: 1 }}>
          <BrandLogo width={LOGO_WIDTH} style={{ alignSelf: 'flex-start', marginLeft: -logoClear }} />
        </View>
      }
      headerRight={<NotificationBell />}
      onRefresh={onRefresh}
      contentStyle={{ paddingTop: 0 }}
      hero={
      <View style={styles.hero}>
        <View style={styles.heroArt} pointerEvents="none">
          <ShieldContour centerX={0.92} centerY={0.5} innerSize={60} spacing={34} strokeWidth={1.1} maxRings={7} opacityRange={[0.6, 0.04]} reveal />
          <Fade direction="right" start={0.88} />
          <Fade start={0.55} />
          <Fade direction="up" start={0.8} />
        </View>
        <Reveal style={{ gap: Spacing.tight }}>
          <Text variant="overline" tone="brand">
            {firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
          </Text>
          <Text variant="h1" style={{ maxWidth: 280 }}>
            Clarity before action.
          </Text>
        </Reveal>
      </View>
      }
    >
      <Reveal index={1}>
        {hasAccess === false ? (
          <Card onPress={() => router.navigate('/signals')} accessibilityLabel="Signals are locked. Choose a pass" gap={Spacing.item}>
            <Row gap={Spacing.item}>
              <IconTile icon={Lock} />
              <View style={{ flex: 1 }}>
                <Text variant="overline" tone="brand">
                  Signals locked
                </Text>
                <Text variant="h3">Access trade signals</Text>
              </View>
            </Row>
            <Text variant="bodySmall" tone="muted">
              {Platform.OS === 'android'
                ? 'Unlock live entries, stop loss and take profit with a daily, weekly or monthly pass. Google Play handles the payment.'
                : 'Unlock live entries, stop loss and take profit with a daily, weekly or monthly pass. Pay with mobile money.'}
            </Text>
            <View style={styles.cta}>
              <Text variant="label" tone="onBrand">
                Choose a pass
              </Text>
              <ArrowRight size={18} color={Colors.primaryForeground} />
            </View>
          </Card>
        ) : isLoading ? (
          <SkeletonCard lines={4} />
        ) : latestSignal ? (
          <SignalCard signal={latestSignal} updates={latestSignalUpdateCount} featured />
        ) : (
          <EmptyState compact icon={ChartCandlestick} title="No active signals right now" description="New signals appear here when they are published." action={{ label: 'See past signals', onPress: () => router.navigate('/signals') }} />
        )}
      </Reveal>

      <Reveal index={2}>
        <Section title="Learning" action={{ label: 'Academy', onPress: () => router.navigate('/academy') }}>
          <Carousel label="Short lessons" data={LESSONS} keyExtractor={(l) => l.id} renderItem={(l, i) => <LessonCard lesson={l} index={i} onPress={() => setLesson(l)} />} />
          <ListGroup>
            <ListItem icon={Users} tone="brand" title="Mentorship" subtitle="Learn alongside a group and a mentor" onPress={() => router.push('/mentorship')} />
            <ListItem icon={UserRound} tone="brand" title="One-on-one coaching" subtitle="Personal guidance on your process" onPress={() => router.push('/one-on-one')} />
            <ListItem icon={Lightbulb} tone="brand" title="Tips and quotes" subtitle="Daily trading wisdom and inspiration" onPress={() => router.push('/tips')} />
          </ListGroup>
        </Section>
      </Reveal>

      <Reveal index={3}>
        <Section title="Upcoming events" action={{ label: 'See all', onPress: () => router.push('/events') }}>
          {events === null ? (
            <Skeleton height={200} radius={16} />
          ) : events.length === 0 ? (
            <ListGroup>
              <ListItem icon={CalendarDays} title="No upcoming events" subtitle="Browse past and unscheduled events" onPress={() => router.push('/events')} />
            </ListGroup>
          ) : (
            <Carousel label="Upcoming events" data={events} keyExtractor={(e) => e.id} renderItem={(e, i) => <EventCard event={e} index={i} compact />} />
          )}
        </Section>
      </Reveal>

      <Reveal index={4}>
        <Section title="Markets">
          <BrandPanel image={Images.landscape} onPress={() => router.navigate('/analysis')} accessibilityLabel="Open market analysis" style={styles.markets}>
            <Text variant="overline" tone="brand">
              {latestAnalysis ? `Daily analysis · ${latestAnalysis.trading_pair}` : 'Daily trade pair analysis'}
            </Text>
            <Text variant="h3" numberOfLines={2}>
              {latestAnalysis?.title ?? 'Read the terrain before you trade.'}
            </Text>
            <Row gap={Spacing.tight}>
              <Text variant="label">Open analysis</Text>
              <ArrowRight size={16} color={Colors.foreground} />
            </Row>
          </BrandPanel>
          <ListGroup>
            <ListItem icon={ChartCandlestick} title="All signals" subtitle="Real-time trade signals" onPress={() => router.navigate('/signals')} />
          </ListGroup>
        </Section>
      </Reveal>

      <Reveal index={5}>
        <Section title="Tools">
          <Row gap={Spacing.related} align="stretch">
            {TOOLS.map(({ label, icon: Icon, href }) => (
              <PressableScale key={label} onPress={() => router.push(href)} accessibilityLabel={label} scaleTo={0.94} style={styles.tool}>
                <Icon size={22} color={Colors.primary} strokeWidth={1.8} />
                <Text variant="caption" weight="bold" numberOfLines={1} adjustsFontSizeToFit>
                  {label}
                </Text>
              </PressableScale>
            ))}
          </Row>
        </Section>
      </Reveal>

      <RiskNote variant="inline" />
      <LessonSheet lesson={lesson} onClose={() => setLesson(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { paddingTop: Space.lg },
  heroArt: { position: 'absolute', top: 0, bottom: -Spacing.section, left: -Layout.gutter, right: -Layout.gutter },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.related, minHeight: 44, borderRadius: Radius.md, backgroundColor: Colors.primary },
  markets: { minHeight: 190, justifyContent: 'flex-end', gap: Spacing.related },
  tool: { flex: 1, alignItems: 'center', gap: Spacing.related, paddingVertical: Spacing.card, paddingHorizontal: Space.xxs, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card },
});
