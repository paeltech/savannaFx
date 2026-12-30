import React, { useState, useEffect, useMemo } from 'react';
import { router } from 'expo-router';
import { ArrowRight, CalendarDays, ChartLine } from 'lucide-react-native';
import { Colors } from '../../constants/Colors';
import { supabase } from '../../lib/supabase';
import { daysAgo, formatDate } from '../../lib/format';
import type { TradeAnalysis } from '../../../shared/types/analysis';
import NotificationBell from '../../components/app/NotificationBell';
import RiskBadge from '../../components/app/RiskBadge';
import { Reveal } from '../../components/motion';
import { Card, ChipGroup, Column, EmptyState, Meta, RiskNote, Row, Screen, SkeletonList, Space, Text } from '../../components/ui';

function AnalysisCard({ analysis }: { analysis: TradeAnalysis }) {
  return (
    <Card onPress={() => router.push(`/analysis/${analysis.id}`)} accessibilityLabel={`${analysis.trading_pair}: ${analysis.title}`} gap={Space.md} padding={Space.xl}>
      <Row justify="space-between" wrap>
        <Text variant="overline" tone="brand">
          {analysis.trading_pair}
        </Text>
        <RiskBadge level={analysis.risk_level} />
      </Row>
      <Column gap={Space.sm}>
        <Text variant="h3" numberOfLines={2}>
          {analysis.title}
        </Text>
        {analysis.summary ? (
          <Text variant="bodySmall" tone="muted" numberOfLines={3}>
            {analysis.summary}
          </Text>
        ) : null}
      </Column>
      <Row justify="space-between">
        <Meta icon={CalendarDays} label={formatDate(analysis.analysis_date)} />
        <Row gap={6}>
          <Text variant="label" tone="brand">
            Read
          </Text>
          <ArrowRight size={16} color={Colors.primary} />
        </Row>
      </Row>
    </Card>
  );
}

export default function AnalysisScreen() {
  const [analyses, setAnalyses] = useState<TradeAnalysis[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pair, setPair] = useState('all');

  useEffect(() => {
    fetchAnalyses();

    // Subscribe to real-time updates for analyses
    const channel = supabase
      .channel('analyses-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'trade_analyses'
        },
        (payload) => {
          console.log('Analysis update received:', payload);
          fetchAnalyses(true);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchAnalyses = async (isRefreshing = false) => {
    try {
      if (!isRefreshing) {
        setIsLoading(true);
      }
      const { data, error } = await supabase
        .from('trade_analyses')
        .select('*')
        .order('analysis_date', { ascending: false })
        .limit(20);

      if (error) {
        console.error('Error fetching analyses:', error);
        return;
      }

      setAnalyses(data || []);
    } catch (error) {
      console.error('Error fetching analyses:', error);
    } finally {
      if (!isRefreshing) {
        setIsLoading(false);
      }
    }
  };

  const onRefresh = () => fetchAnalyses(true);

  const pairs = useMemo(() => Array.from(new Set(analyses.map((a) => a.trading_pair))), [analyses]);
  const active = pairs.includes(pair) ? pair : 'all';
  const visible = active === 'all' ? analyses : analyses.filter((a) => a.trading_pair === active);
  const groups = [
    { title: 'Today', items: visible.filter((a) => daysAgo(a.analysis_date) <= 0) },
    { title: 'This week', items: visible.filter((a) => daysAgo(a.analysis_date) > 0 && daysAgo(a.analysis_date) <= 7) },
    { title: 'Earlier', items: visible.filter((a) => daysAgo(a.analysis_date) > 7) },
  ].filter((g) => g.items.length > 0);
  const order = groups.flatMap((g) => g.items);

  return (
    <Screen tab title="Analysis" subtitle="Technical and fundamental context for the markets you follow." headerRight={<NotificationBell />} onRefresh={onRefresh}>
      {isLoading ? (
        <SkeletonList count={3} lines={3} />
      ) : analyses.length === 0 ? (
        <EmptyState icon={ChartLine} title="No analysis yet" description="New market analysis will appear here when it is published." action={{ label: 'Refresh', onPress: onRefresh }} />
      ) : (
        <>
          {pairs.length > 1 && <ChipGroup options={[{ value: 'all', label: 'All markets' }, ...pairs.map((p) => ({ value: p, label: p }))]} value={active} onChange={setPair} />}
          {groups.map((group) => (
            <Column key={group.title} gap={Space.md}>
              <Text variant="overline" tone="subtle" style={{ marginTop: Space.xs }}>
                {group.title}
              </Text>
              {group.items.map((analysis) => (
                <Reveal key={analysis.id} index={order.indexOf(analysis)}>
                  <AnalysisCard analysis={analysis} />
                </Reveal>
              ))}
            </Column>
          ))}
          <RiskNote variant="inline" />
        </>
      )}
    </Screen>
  );
}
