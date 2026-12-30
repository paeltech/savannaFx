import React, { memo, useCallback, useEffect } from 'react';
import { View, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Calculator, CalendarDays, ChartCandlestick, Gauge, LifeBuoy, Lock } from 'lucide-react-native';
import { router, useFocusEffect, type Href } from 'expo-router';
import { supabase } from '../lib/supabase';
import { getUser, queryClient, useLive, useUser } from '../lib/cache';
import { latestAnalysisQuery, latestSignalQuery, prefetchHome, prefetchTabs, refreshPaid, signalsLive, upcomingEventsQuery, usePaidQuery, type EventItem } from '../lib/queries';
import { capitalize, formatDate } from '../lib/format';
import { getLogoLayout } from '../../shared/brand/logo';
import { Colors } from '../constants/Colors';
import { Images } from '../images';
import { BRAND, OFFERINGS } from '../content/brand';
import BrandLogo from '../components/brand/BrandLogo';
import ShieldContour from '../components/brand/ShieldContour';
import NotificationBell from '../components/app/NotificationBell';
import SignalCard from '../components/app/SignalCard';
import EventCard from '../components/app/EventCard';
import { GuidanceList, LessonCarousel } from '../components/app/Learning';
import { preloadImages } from '../lib/images';
import { PressableScale, Reveal } from '../components/motion';
import { BrandPanel, Card, Carousel, EmptyState, Fade, gutterFor, IconTile, ListGroup, ListItem, Radius, RiskNote, Row, Screen, Section, Skeleton, SkeletonCard, Space, Spacing, Text, type IconType } from '../components/ui';

const LOGO_WIDTH = 132;
const logoClear = getLogoLayout('horizontal', 'dark', LOGO_WIDTH).clearSpace;

const TOOLS: { label: string; icon: IconType; href: Href }[] = [
  { label: 'Calculator', icon: Calculator, href: '/calculator' },
  { label: 'Calendar', icon: CalendarDays, href: '/calendar' },
  { label: 'Sentiment', icon: Gauge, href: '/sentiment' },
  { label: 'Help', icon: LifeBuoy, href: '/help' },
];

const openSignals = () => router.navigate('/signals');
const openAnalysis = () => router.navigate('/analysis');
const openEvents = () => router.push('/events');
const eventKey = (e: EventItem) => e.id;
const renderEvent = (e: EventItem, i: number) => <EventCard event={e} index={i} compact />;

const LOGO = (
  <View style={{ flex: 1 }}>
    <BrandLogo width={LOGO_WIDTH} style={{ alignSelf: 'flex-start', marginLeft: -logoClear }} />
  </View>
);

const Hero = memo(function Hero({ firstName }: { firstName: string }) {
  const gutter = gutterFor(useWindowDimensions().width);
  return (
    <View style={styles.hero}>
      <View style={[styles.heroArt, { left: -gutter, right: -gutter }]} pointerEvents="none">
        <ShieldContour centerX={0.92} centerY={0.5} innerSize={60} spacing={34} strokeWidth={1.1} maxRings={7} opacityRange={[0.6, 0.04]} reveal />
        <Fade direction="right" start={0.88} />
        <Fade start={0.55} />
        <Fade direction="up" start={0.8} />
      </View>
      <Reveal style={{ gap: Spacing.related }}>
        <Text variant="overline" tone="brand">
          {firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
        </Text>
        <Text variant="h1" style={{ maxWidth: 280 }}>
          {BRAND.homeHeadline}
        </Text>
      </Reveal>
    </View>
  );
});

const LatestSignal = memo(function LatestSignal({ userId }: { userId?: string }) {
  const { access, data } = usePaidQuery(latestSignalQuery(userId));
  useLive(signalsLive, access === true);
  const signal = data?.signals[0];

  if (access === false) {
    return (
      <Card onPress={openSignals} accessibilityLabel="Signals are locked. View passes" gap={Spacing.item}>
        <Row gap={Spacing.item}>
          <IconTile icon={Lock} />
          <View style={{ flex: 1 }}>
            <Text variant="overline" tone="brand">
              Signals locked
            </Text>
            <Text variant="h3">{OFFERINGS.signals.title}</Text>
          </View>
        </Row>
        <Text variant="bodySmall" tone="muted">
          {Platform.OS === 'android'
            ? 'Choose a daily, weekly or monthly pass to view signals. Google Play handles the payment.'
            : 'Choose a daily, weekly or monthly pass to view signals. Pay with mobile money.'}
        </Text>
        <View style={styles.cta}>
          <Text variant="label" tone="onBrand">
            View passes
          </Text>
          <ArrowRight size={18} color={Colors.primaryForeground} />
        </View>
      </Card>
    );
  }
  if (access === null) return <SkeletonCard lines={4} />;
  if (signal) return <SignalCard signal={signal} updates={data?.updates[signal.id] ?? 0} featured />;
  return <EmptyState compact icon={ChartCandlestick} title="No active signals" description="New signals appear here when they are published." action={{ label: OFFERINGS.signals.cta, onPress: openSignals }} />;
});

const Learning = memo(function Learning() {
  return (
    <Section title="Learning" gap={Spacing.groupWide} action={{ label: OFFERINGS.courses.cta, onPress: () => router.navigate('/academy') }}>
      <LessonCarousel />
      <GuidanceList />
    </Section>
  );
});

const UpcomingEvents = memo(function UpcomingEvents() {
  const { data, isLoading } = useQuery(upcomingEventsQuery);
  // The website's shorter dashboard label keeps the heading on one line on narrow phones.
  const width = useWindowDimensions().width;
  const narrow = width - 2 * gutterFor(width) < 328;
  // Restored events may have started since they were saved.
  const events = (data ?? []).filter((e) => !e.start_date || new Date(e.start_date).getTime() >= Date.now());

  useEffect(() => {
    if (data) preloadImages(data.slice(0, 3).map((e) => e.cover_image_url));
  }, [data]);

  return (
    <Section title="Upcoming events" action={{ label: narrow ? 'All events' : OFFERINGS.events.cta, onPress: openEvents }}>
      {isLoading ? (
        <Skeleton height={200} radius={16} />
      ) : events.length === 0 ? (
        <ListGroup>
          <ListItem icon={CalendarDays} title="Nothing scheduled" subtitle="Browse past and unscheduled events" onPress={openEvents} />
        </ListGroup>
      ) : (
        <Carousel label="Upcoming events" data={events} keyExtractor={eventKey} renderItem={renderEvent} />
      )}
    </Section>
  );
});

const Markets = memo(function Markets() {
  const { data: analysis } = useQuery(latestAnalysisQuery);
  // Content restored from an earlier version of the app has no date until it refreshes.
  const date = analysis?.analysis_date ? formatDate(analysis.analysis_date) : null;
  return (
    <Section title="Markets">
      <BrandPanel image={Images.landscape} onPress={openAnalysis} accessibilityLabel={OFFERINGS.analysis.cta} style={styles.markets}>
        <View style={styles.marketsCopy}>
          <Text variant="overline" tone="brand">
            {analysis ? `Latest analysis · ${analysis.trading_pair}` : 'Market analysis'}
          </Text>
          <Text variant="h3" numberOfLines={2}>
            {analysis?.title ?? OFFERINGS.analysis.title}
          </Text>
          {date && (
            <Row gap={Spacing.tight} style={styles.marketsDate}>
              <CalendarDays size={14} color={Colors.foregroundSecondary} strokeWidth={1.8} />
              <Text variant="caption" tone="secondary">
                {date}
              </Text>
            </Row>
          )}
        </View>
        <Row gap={Spacing.tight}>
          <Text variant="label">{OFFERINGS.analysis.cta}</Text>
          <ArrowRight size={16} color={Colors.foreground} />
        </Row>
      </BrandPanel>
    </Section>
  );
});

const Tools = memo(function Tools() {
  return (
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
  );
});

export default function HomeScreen() {
  const user = useUser();
  const userId = user?.id;

  useEffect(() => {
    if (getUser()) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) router.replace('/auth/login');
    });
  }, []);

  // Home stays mounted beneath other screens, so returning to it refreshes stale data.
  useFocusEffect(useCallback(prefetchHome, []));

  // Warm the other tabs once Home has what it needs.
  useEffect(() => {
    if (!userId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    queryClient.prefetchQuery(latestSignalQuery(userId)).then(() => {
      if (active) timer = setTimeout(prefetchTabs, 300);
    });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [userId]);

  const onRefresh = () =>
    Promise.all([
      userId && refreshPaid(latestSignalQuery(userId).queryKey),
      queryClient.refetchQueries({ queryKey: upcomingEventsQuery.queryKey }),
      queryClient.refetchQueries({ queryKey: latestAnalysisQuery.queryKey }),
    ]);
  const firstName = capitalize(String(user?.user_metadata?.full_name || '').trim().split(/\s+/)[0]);

  return (
    <Screen tab back={false} header="large" title="Home" headerLeft={LOGO} headerRight={<NotificationBell />} onRefresh={onRefresh} contentStyle={styles.content} hero={<Hero firstName={firstName} />}>
      <Reveal index={1}>
        <LatestSignal userId={userId} />
      </Reveal>
      <Reveal index={2}>
        <Learning />
      </Reveal>
      <Reveal index={3}>
        <UpcomingEvents />
      </Reveal>
      <Reveal index={4}>
        <Markets />
      </Reveal>
      <Tools />
      <RiskNote variant="inline" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 0 },
  hero: { paddingTop: Space.xl },
  heroArt: { position: 'absolute', top: 0, bottom: -Spacing.title },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.related, minHeight: 44, borderRadius: Radius.md, backgroundColor: Colors.primary },
  markets: { minHeight: 190, justifyContent: 'flex-end', padding: Space.xl },
  marketsCopy: { gap: Spacing.tight },
  marketsDate: { marginTop: Spacing.tight },
  tool: { flex: 1, alignItems: 'center', gap: Spacing.related, paddingVertical: Spacing.card, paddingHorizontal: Space.xxs, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card },
});
