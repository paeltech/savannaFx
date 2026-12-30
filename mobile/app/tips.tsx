import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Lightbulb, Quote } from 'lucide-react-native';
import { tipsQuery } from '../lib/queries';
import { pickDailyTip, type TradingTipRow } from '../../shared/utils/trading-tips';
import { TIPS } from '../content/brand';
import NotificationBell from '../components/app/NotificationBell';
import { Reveal } from '../components/motion';
import { Badge, BrandPanel, Card, Column, EmptyState, List, Screen, Section, SegmentedControl, SkeletonList, Spacing, Text } from '../components/ui';

type FilterKind = 'all' | 'tip' | 'quote';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'tip', label: 'Tips' },
  { value: 'quote', label: 'Quotes' },
] as const;

const NO_TIPS: TradingTipRow[] = [];

export default function TipsScreen() {
  const { data: tips = NO_TIPS, isLoading, isError, refetch } = useQuery(tipsQuery);
  const loadFailed = isError && tips.length === 0;
  const [filter, setFilter] = useState<FilterKind>('all');
  const onRefresh = () => refetch();

  const dailyPick = useMemo(() => pickDailyTip(tips, new Date()), [tips]);

  const filtered = useMemo(() => {
    if (filter === 'all') return tips;
    return tips.filter((t) => t.content_kind === filter);
  }, [tips, filter]);

  return (
    <Screen header="large" title={TIPS.name} subtitle={TIPS.text} headerRight={<NotificationBell />} onRefresh={onRefresh}>
      {isLoading ? (
        <SkeletonList count={4} />
      ) : tips.length === 0 ? (
        loadFailed ? (
          <EmptyState tone="error" title="Tips could not be loaded" description="Check your connection and try again." action={{ label: 'Try again', onPress: onRefresh }} />
        ) : (
          <EmptyState icon={Lightbulb} title="No tips yet" description="Trading tips and quotes will appear here." action={{ label: 'Refresh', onPress: onRefresh }} />
        )
      ) : (
        <>
          {dailyPick && (
            <Reveal>
              <BrandPanel>
                <Text variant="overline" tone="brand">
                  {dailyPick.content_kind === 'quote' ? 'Quote of the day' : 'Tip of the day'}
                </Text>
                <Text variant="h2">{dailyPick.title}</Text>
                <Text variant="bodyLarge" tone="secondary">
                  {dailyPick.body}
                </Text>
              </BrandPanel>
            </Reveal>
          )}

          <Section title="Browse">
            <SegmentedControl options={FILTERS} value={filter} onChange={setFilter} />
            {filtered.length === 0 ? (
              <EmptyState
                compact
                icon={filter === 'quote' ? Quote : Lightbulb}
                title={filter === 'quote' ? 'No quotes yet' : 'No tips yet'}
                action={{ label: 'Show all', onPress: () => setFilter('all') }}
              />
            ) : (
              <List>
                {filtered.map((item, i) => {
                  const quote = item.content_kind === 'quote';
                  return (
                    <Reveal key={item.id} index={i + 1}>
                      <Card gap={Spacing.related}>
                        <Badge label={quote ? 'Quote' : 'Tip'} icon={quote ? Quote : Lightbulb} />
                        <Column gap={Spacing.tight}>
                          <Text variant="h4">{item.title}</Text>
                          <Text tone="secondary">{item.body}</Text>
                        </Column>
                      </Card>
                    </Reveal>
                  );
                })}
              </List>
            )}
          </Section>
        </>
      )}
    </Screen>
  );
}
