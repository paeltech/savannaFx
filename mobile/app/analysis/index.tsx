import React, { memo, useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ArrowRight, CalendarDays, ChartLine } from 'lucide-react-native';
import { Colors } from '../../constants/Colors';
import { useLive } from '../../lib/cache';
import { analysesLive, analysesQuery } from '../../lib/queries';
import { daysAgo, formatDate } from '../../lib/format';
import type { TradeAnalysis } from '../../../shared/types/analysis';
import { OFFERINGS } from '../../content/brand';
import NotificationBell from '../../components/app/NotificationBell';
import RiskBadge from '../../components/app/RiskBadge';
import { Reveal } from '../../components/motion';
import { Card, ChipGroup, Column, EmptyState, Intro, List, Meta, RiskNote, Row, Screen, SkeletonList, Spacing, Text } from '../../components/ui';

const NO_ANALYSES: TradeAnalysis[] = [];

const AnalysisCard = memo(function AnalysisCard({ analysis }: { analysis: TradeAnalysis }) {
  return (
    <Card onPress={() => router.push(`/analysis/${analysis.id}`)} accessibilityLabel={`${analysis.trading_pair}: ${analysis.title}`} gap={Spacing.item}>
      <Row justify="space-between" wrap>
        <Text variant="overline" tone="brand">
          {analysis.trading_pair}
        </Text>
        <RiskBadge level={analysis.risk_level} />
      </Row>
      <Column gap={Spacing.related}>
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
        <Row gap={Spacing.tight}>
          <Text variant="label" tone="brand">
            Read
          </Text>
          <ArrowRight size={16} color={Colors.primary} />
        </Row>
      </Row>
    </Card>
  );
});

export default function AnalysisScreen() {
  const { data: analyses = NO_ANALYSES, isLoading, refetch } = useQuery(analysesQuery);
  const [pair, setPair] = useState('all');
  useLive(analysesLive);
  const onRefresh = () => refetch();

  const pairs = useMemo(() => Array.from(new Set(analyses.map((a) => a.trading_pair))), [analyses]);
  const active = pairs.includes(pair) ? pair : 'all';
  const { groups, order } = useMemo(() => {
    const visible = active === 'all' ? analyses : analyses.filter((a) => a.trading_pair === active);
    const aged = visible.map((a) => ({ a, age: daysAgo(a.analysis_date) }));
    const groups = [
      { title: 'Today', items: aged.filter((x) => x.age <= 0).map((x) => x.a) },
      { title: 'This week', items: aged.filter((x) => x.age > 0 && x.age <= 7).map((x) => x.a) },
      { title: 'Earlier', items: aged.filter((x) => x.age > 7).map((x) => x.a) },
    ].filter((g) => g.items.length > 0);
    const order = new Map(groups.flatMap((g) => g.items).map((a, i) => [a.id, i]));
    return { groups, order };
  }, [analyses, active]);

  return (
    <Screen tab title="Analysis" subtitle={OFFERINGS.analysis.text} headerRight={<NotificationBell />} onRefresh={onRefresh}>
      {isLoading ? (
        <SkeletonList count={3} lines={3} />
      ) : analyses.length === 0 ? (
        <EmptyState icon={ChartLine} title="No analysis yet" description="New market analysis will appear here." action={{ label: 'Refresh', onPress: onRefresh }} />
      ) : (
        <>
          {pairs.length > 1 && (
            <Intro>
              <ChipGroup options={[{ value: 'all', label: 'All markets' }, ...pairs.map((p) => ({ value: p, label: p }))]} value={active} onChange={setPair} />
            </Intro>
          )}
          {groups.map((group) => (
            <List key={group.title} label={group.title}>
              {group.items.map((analysis) => (
                <Reveal key={analysis.id} index={order.get(analysis.id)}>
                  <AnalysisCard analysis={analysis} />
                </Reveal>
              ))}
            </List>
          ))}
          <RiskNote variant="inline" />
        </>
      )}
    </Screen>
  );
}
