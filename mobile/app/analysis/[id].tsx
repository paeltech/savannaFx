import React, { useState, useEffect, useCallback } from 'react';
import { Image, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { CalendarDays, ChartLine, Globe, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react-native';
import { supabase } from '../../lib/supabase';
import { formatDate, humanize } from '../../lib/format';
import type { TradeAnalysis } from '../../../shared/types/analysis';
import NotificationBell from '../../components/app/NotificationBell';
import RiskBadge from '../../components/app/RiskBadge';
import { Reveal } from '../../components/motion';
import { Accordion, Card, Column, EmptyState, goBack, KeyValue, Meta, RiskNote, Row, Screen, Section, SkeletonDetail, Space, Text } from '../../components/ui';

type Fields = unknown;
type AnalysisRow = TradeAnalysis & { chart_image_url?: string | null };

/** Flattens free-form JSON into labelled rows. Unlabelled values get an empty key. */
function entries(fields: Fields): [string, unknown][] {
  if (fields == null || fields === '') return [];
  if (typeof fields !== 'object' || Array.isArray(fields)) return Array.isArray(fields) && fields.length === 0 ? [] : [['', fields]];
  return Object.entries(fields).filter(([, v]) => v != null && v !== '');
}

function display(value: unknown): string {
  if (Array.isArray(value)) return value.map(display).join(value.some((v) => v && typeof v === 'object') ? '\n\n' : ', ');
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (value && typeof value === 'object') {
    return Object.entries(value)
      .map(([k, v]) => `${humanize(k)}: ${display(v)}`)
      .join('\n');
  }
  return String(value);
}

function Notes({ fields }: { fields: Fields }) {
  return (
    <Column gap={Space.md}>
      {entries(fields).map(([key, value]) => (
        <View key={key} style={{ gap: 2 }}>
          {key ? (
            <Text variant="label" tone="brand">
              {humanize(key)}
            </Text>
          ) : null}
          <Text tone="secondary">{display(value)}</Text>
        </View>
      ))}
    </Column>
  );
}

export default function AnalysisDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [analysis, setAnalysis] = useState<AnalysisRow | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAnalysis = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('trade_analyses')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        console.error('Error fetching analysis:', error);
        return;
      }

      setAnalysis(data);
    } catch (error) {
      console.error('Error fetching analysis:', error);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchAnalysis();
    }
  }, [id, fetchAnalysis]);

  const frame = { title: 'Analysis', back: '/analysis' as const };

  if (isLoading) {
    return (
      <Screen {...frame}>
        <SkeletonDetail />
      </Screen>
    );
  }

  if (!analysis) {
    return (
      <Screen {...frame} onRefresh={fetchAnalysis}>
        <EmptyState icon={ChartLine} title="Analysis not found" description="It may have been removed, or it could not be loaded." action={{ label: 'Back to analysis', onPress: () => goBack('/analysis') }} />
      </Screen>
    );
  }

  const entry = entries(analysis.entry_levels);
  const exit = entries(analysis.exit_levels);

  return (
    <Screen {...frame} headerRight={<NotificationBell />} onRefresh={fetchAnalysis}>
      <Reveal>
        <Column gap={Space.md}>
          <Row justify="space-between" wrap>
            <Text variant="overline" tone="brand">
              {analysis.trading_pair}
            </Text>
            <RiskBadge level={analysis.risk_level} />
          </Row>
          <Text variant="h1">{analysis.title}</Text>
          <Meta icon={CalendarDays} label={formatDate(analysis.analysis_date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} />
        </Column>
      </Reveal>

      {analysis.summary ? (
        <Reveal index={1}>
          <Card variant="light" padding={Space.xl} gap={Space.sm}>
            <Text variant="overline" tone="subtle">
              Summary
            </Text>
            <Text variant="bodyLarge" weight="regular">
              {analysis.summary}
            </Text>
          </Card>
        </Reveal>
      ) : null}

      {analysis.chart_image_url ? (
        <Reveal index={2}>
          <Card padding={0}>
            <Image source={{ uri: analysis.chart_image_url }} resizeMode="contain" accessibilityLabel={`Chart for ${analysis.trading_pair}`} style={{ width: '100%', aspectRatio: 16 / 10 }} />
          </Card>
        </Reveal>
      ) : null}

      {(entry.length > 0 || exit.length > 0) && (
        <Reveal index={2}>
          <Section title="Key levels">
            {[
              { title: 'Entry levels', icon: ArrowDownToLine, rows: entry },
              { title: 'Exit levels', icon: ArrowUpFromLine, rows: exit },
            ]
              .filter((g) => g.rows.length > 0)
              .map((g) => (
                <Accordion key={g.title} title={g.title} icon={g.icon} defaultOpen>
                  <View>
                    {g.rows.map(([key, value]) => (
                      key ? <KeyValue key={key} label={humanize(key)} value={display(value)} /> : <Text key={key} weight="bold" tabular>{display(value)}</Text>
                    ))}
                  </View>
                </Accordion>
              ))}
          </Section>
        </Reveal>
      )}

      {(analysis.content || entries(analysis.technical_analysis).length > 0 || entries(analysis.fundamental_analysis).length > 0) && (
        <Reveal index={3}>
          <Section title="Detailed analysis">
            {analysis.content ? (
              <Text tone="secondary" style={{ lineHeight: 26 }}>
                {analysis.content}
              </Text>
            ) : null}
            {entries(analysis.technical_analysis).length > 0 && (
              <Accordion title="Technical analysis" icon={ChartLine} defaultOpen>
                <Notes fields={analysis.technical_analysis} />
              </Accordion>
            )}
            {entries(analysis.fundamental_analysis).length > 0 && (
              <Accordion title="Fundamental analysis" icon={Globe} defaultOpen>
                <Notes fields={analysis.fundamental_analysis} />
              </Accordion>
            )}
          </Section>
        </Reveal>
      )}

      <RiskNote style={{ marginTop: Space.md }} />
    </Screen>
  );
}
