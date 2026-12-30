import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowDownRight, ArrowUpRight, ChevronRight, PencilLine } from 'lucide-react-native';
import type { Signal } from '../../../shared/types/signal';
import { Colors } from '../../constants/Colors';
import { capitalize, plural, price, timeAgo } from '../../lib/format';
import { Badge, Card, Divider, Row, Space, Spacing, Text, type Tone } from '../ui';

export function DirectionBadge({ type }: { type: Signal['signal_type'] }) {
  const buy = type === 'buy';
  return <Badge label={buy ? 'Buy' : 'Sell'} tone={buy ? 'gain' : 'loss'} icon={buy ? ArrowUpRight : ArrowDownRight} />;
}

const statusTone: Record<Signal['status'], Tone> = { active: 'info', closed: 'neutral', cancelled: 'warning', inactive: 'neutral' };

export function StatusBadge({ status }: { status: Signal['status'] }) {
  return <Badge label={capitalize(status)} tone={statusTone[status] ?? 'neutral'} />;
}

function Level({ label, value, featured }: { label: string; value: number | null; featured: boolean }) {
  return (
    <View style={[styles.level, featured && styles.levelWide]}>
      <Text variant="caption" tone="subtle" numberOfLines={1}>
        {label}
      </Text>
      <Text variant="numeric" weight="bold" numberOfLines={1} adjustsFontSizeToFit style={featured ? styles.big : styles.small}>
        {price(value)}
      </Text>
    </View>
  );
}

function SignalCard({ signal, updates = 0, featured = false }: { signal: Signal; updates?: number; featured?: boolean }) {
  const levels = [
    { label: 'Entry', value: signal.entry_price },
    { label: 'Stop loss', value: signal.stop_loss },
    { label: 'Target 1', value: signal.take_profit_1 },
    { label: 'Target 2', value: signal.take_profit_2 },
  ].filter((l) => l.value != null);

  return (
    <Card
      onPress={() => router.push(`/signals/${signal.id}`)}
      accessibilityLabel={`${signal.trading_pair} ${signal.signal_type} signal, entry ${price(signal.entry_price)}`}
      gap={Spacing.item}
    >
      <Row justify="space-between" align="flex-start">
        <View style={{ flex: 1, gap: Space.xxs }}>
          {featured && (
            <Text variant="overline" tone="brand">
              Latest signal
            </Text>
          )}
          <Text variant={featured ? 'h2' : 'h3'}>{signal.trading_pair}</Text>
          <Text variant="caption" tone="subtle">
            {timeAgo(signal.created_at)}
          </Text>
        </View>
        <Row gap={Spacing.tight}>
          {signal.status && signal.status !== 'active' && <StatusBadge status={signal.status} />}
          <DirectionBadge type={signal.signal_type} />
        </Row>
      </Row>
      <View style={styles.levels}>
        {levels.map((l) => (
          <Level key={l.label} {...l} featured={featured} />
        ))}
      </View>
      <View style={{ gap: Spacing.item }}>
        <Divider />
        <Row justify="space-between">
          <Row wrap style={{ flex: 1 }}>
            {signal.confidence_level && (
              <Text variant="caption" tone="muted">
                {capitalize(signal.confidence_level)} confidence
              </Text>
            )}
            {updates > 0 && <Badge label={plural(updates, 'update')} tone="brand" icon={PencilLine} />}
          </Row>
          <Row gap={Spacing.tight}>
            <Text variant="label" tone="brand">
              Details
            </Text>
            <ChevronRight size={16} color={Colors.primary} />
          </Row>
        </Row>
      </View>
    </Card>
  );
}

export default memo(SignalCard);

const styles = StyleSheet.create({
  levels: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Space.sm, rowGap: Space.md },
  level: { flexGrow: 1, flexBasis: 0, minWidth: 64, gap: Space.xxs },
  levelWide: { flexBasis: '40%' },
  small: { fontSize: 15, lineHeight: 20 },
  big: { fontSize: 20, lineHeight: 26 },
});
