import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Lightbulb, Quote } from 'lucide-react-native';
import { supabase } from '../lib/supabase';
import { pickDailyTip, type TradingTipRow } from '../../shared/utils/trading-tips';
import NotificationBell from '../components/app/NotificationBell';
import { Reveal } from '../components/motion';
import { Badge, BrandPanel, Card, Column, EmptyState, Screen, Section, SegmentedControl, SkeletonList, Space, Text } from '../components/ui';

type FilterKind = 'all' | 'tip' | 'quote';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'tip', label: 'Tips' },
  { value: 'quote', label: 'Quotes' },
] as const;

export default function TipsScreen() {
  const [tips, setTips] = useState<TradingTipRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [filter, setFilter] = useState<FilterKind>('all');

  const fetchTips = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setIsLoading(true);
    const { data, error } = await supabase
      .from('trading_tips')
      .select('id, title, body, content_kind, sort_order, active')
      .eq('active', true)
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true });

    setLoadFailed(Boolean(error));
    if (!error && data) {
      setTips(data as TradingTipRow[]);
    }
    if (!isRefresh) setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchTips(false);
  }, [fetchTips]);

  const onRefresh = () => fetchTips(true);

  const dailyPick = useMemo(() => pickDailyTip(tips, new Date()), [tips]);

  const filtered = useMemo(() => {
    if (filter === 'all') return tips;
    return tips.filter((t) => t.content_kind === filter);
  }, [tips, filter]);

  return (
    <Screen header="large" title="Tips and quotes" subtitle="Daily trading wisdom and inspiration." headerRight={<NotificationBell />} onRefresh={onRefresh}>
      {isLoading ? (
        <SkeletonList count={4} />
      ) : tips.length === 0 ? (
        loadFailed ? (
          <EmptyState tone="error" title="Tips could not be loaded" description="Check your connection and try again." action={{ label: 'Try again', onPress: () => fetchTips(false) }} />
        ) : (
          <EmptyState icon={Lightbulb} title="No tips yet" description="New tips and quotes will appear here when they are published." action={{ label: 'Refresh', onPress: onRefresh }} />
        )
      ) : (
        <>
          {dailyPick && (
            <Reveal>
              <BrandPanel style={{ gap: Space.sm }}>
                <Text variant="overline" tone="brand">
                  Tip of the day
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
              <Column gap={Space.md} style={{ marginTop: Space.xs }}>
                {filtered.map((item, i) => {
                  const quote = item.content_kind === 'quote';
                  return (
                    <Reveal key={item.id} index={i + 1}>
                      <Card gap={Space.sm}>
                        <Badge label={quote ? 'Quote' : 'Tip'} icon={quote ? Quote : Lightbulb} />
                        <Column gap={Space.xs}>
                          <Text variant="h4">{item.title}</Text>
                          <Text tone="secondary">{item.body}</Text>
                        </Column>
                      </Card>
                    </Reveal>
                  );
                })}
              </Column>
            )}
          </Section>
        </>
      )}
    </Screen>
  );
}
