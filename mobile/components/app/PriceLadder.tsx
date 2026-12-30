import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay } from 'react-native-reanimated';
import { ArrowDownRight, ArrowUpRight, CircleDot, PencilLine, ShieldX, Target } from 'lucide-react-native';
import type { Signal } from '../../../shared/types/signal';
import { orderTypeLabel, pipConvention, signalPips } from '../../../shared/utils/signal-setup';
import { Colors } from '../../constants/Colors';
import { price } from '../../lib/format';
import { spring, tween, useReduceMotion } from '../motion';
import { Row, Spacing, Text, type IconType } from '../ui';

type Kind = 'entry' | 'stop' | 'target';
interface Rung {
  key: keyof Signal;
  label: string;
  value: number;
  kind: Kind;
  /** Order type for the entry, distance in pips for the rest. */
  note: string | null;
}

const ROW = 52;
const look: Record<Kind, { color: string; icon: IconType }> = {
  entry: { color: Colors.primary, icon: CircleDot },
  stop: { color: Colors.loss, icon: ShieldX },
  target: { color: Colors.gain, icon: Target },
};

function RungRow({ rung, order, distance, entry, risk, changed, last }: { rung: Rung; order: number; distance: number; entry: number; risk: number; changed: boolean; last: boolean }) {
  const reduce = useReduceMotion();
  const t = useSharedValue(reduce ? 1 : 0);
  const dot = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) {
      t.value = 1;
      dot.value = 1;
      return;
    }
    const delay = 40 + distance * 70;
    t.value = withDelay(delay, tween(1, 'base', 'enter'));
    dot.value = withDelay(delay, spring(1, 'bouncy'));
  }, [reduce, distance, t, dot]);

  const row = useAnimatedStyle(() => ({ opacity: t.value, transform: [{ translateX: (1 - t.value) * 16 }] }));
  const marker = useAnimatedStyle(() => ({ transform: [{ scale: dot.value }] }));
  const { color, icon: Icon } = look[rung.kind];
  const multiple = rung.kind === 'target' && risk > 0 ? `${(Math.abs(rung.value - entry) / risk).toFixed(1)}R` : rung.kind === 'stop' ? '1R risk' : null;

  return (
    <View style={[styles.row, { top: order * ROW }]} accessible accessibilityLabel={`${rung.label} ${price(rung.value)}${rung.note ? `, ${rung.note}` : ''}${multiple ? `, ${multiple}` : ''}${changed ? ', updated' : ''}`}>
      <View style={styles.rail}>
        <Animated.View style={[styles.dot, { borderColor: color, backgroundColor: rung.kind === 'entry' ? color : Colors.card }, marker]} />
      </View>
      <Animated.View style={[styles.body, !last && styles.rule, row]}>
        <Icon size={16} color={color} strokeWidth={2} />
        <View>
          <Text variant="bodySmall" tone={rung.kind === 'entry' ? 'default' : 'secondary'} weight={rung.kind === 'entry' ? 'bold' : 'regular'}>
            {rung.label}
          </Text>
          {rung.note && (
            <Text variant="caption" tabular style={{ color }}>
              {rung.note}
            </Text>
          )}
        </View>
        {changed && <PencilLine size={13} color={Colors.primary} />}
        <View style={{ flex: 1 }} />
        {multiple && (
          <Text variant="caption" tone="subtle" tabular>
            {multiple}
          </Text>
        )}
        <Text variant="numeric" weight="bold" align="right" tone={changed ? 'brand' : 'default'} style={{ minWidth: 76 }}>
          {price(rung.value)}
        </Text>
      </Animated.View>
    </View>
  );
}

/** Entry, stop loss and targets ordered by price, unfolding outward from the entry. */
export default function PriceLadder({ signal, changed }: { signal: Signal; changed?: Set<string> }) {
  const reduce = useReduceMotion();
  const grow = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    grow.value = reduce ? 1 : withDelay(60, tween(1, 'slow', 'enter'));
  }, [reduce, grow]);

  const candidates: [keyof Signal, string, Kind][] = [
    ['entry_price', 'Entry', 'entry'],
    ['stop_loss', 'Stop loss', 'stop'],
    ['take_profit_1', 'Target 1', 'target'],
    ['take_profit_2', 'Target 2', 'target'],
    ['take_profit_3', 'Target 3', 'target'],
  ];
  const rungs: Rung[] = candidates
    .filter(([key]) => signal[key] != null && Number.isFinite(Number(signal[key])))
    .map(([key, label, kind]) => ({
      key,
      label,
      kind,
      value: Number(signal[key]),
      note: kind === 'entry' ? orderTypeLabel(signal.order_type, signal.signal_type) : signalPips(signal, Number(signal[key])),
    }))
    .sort((a, b) => b.value - a.value);

  const entryIndex = Math.max(0, rungs.findIndex((r) => r.kind === 'entry'));
  const entry = Number(signal.entry_price);
  const risk = Math.abs(entry - Number(signal.stop_loss));
  const above = entryIndex * ROW;
  const below = (rungs.length - 1 - entryIndex) * ROW;
  const buy = signal.signal_type === 'buy';
  const up = useAnimatedStyle(() => ({ height: above * grow.value }));
  const down = useAnimatedStyle(() => ({ height: below * grow.value }));
  const convention = pipConvention(signal.trading_pair);
  const hasR = risk > 0 && rungs.some((r) => r.kind === 'target');
  const Arrow = buy ? ArrowUpRight : ArrowDownRight;

  if (rungs.length === 0) return <Text tone="muted">No price levels were provided.</Text>;

  return (
    <View style={{ gap: Spacing.related }}>
      <Row justify="space-between">
        <Text variant="h4">Price levels</Text>
        <Row gap={Spacing.tight}>
          <Arrow size={14} color={Colors.foregroundSubtle} />
          <Text variant="caption" tone="subtle">
            {buy ? 'Gains as price rises' : 'Gains as price falls'}
          </Text>
        </Row>
      </Row>
      <View style={{ height: rungs.length * ROW }}>
        <Animated.View style={[styles.line, { bottom: below + ROW / 2, backgroundColor: buy ? Colors.gain : Colors.loss }, up]} />
        <Animated.View style={[styles.line, { top: above + ROW / 2, backgroundColor: buy ? Colors.loss : Colors.gain }, down]} />
        {rungs.map((rung, i) => (
          <RungRow key={rung.key} rung={rung} order={i} distance={Math.abs(i - entryIndex)} entry={entry} risk={risk} changed={changed?.has(rung.key) ?? false} last={i === rungs.length - 1} />
        ))}
      </View>
      {(hasR || convention) && (
        <Text variant="caption" tone="subtle">
          {[convention && `On ${signal.trading_pair}, ${convention}.`, hasR && 'R compares each target with the distance from entry to stop loss.'].filter(Boolean).join(' ')}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { position: 'absolute', left: 0, right: 0, height: ROW, flexDirection: 'row', alignItems: 'center', gap: Spacing.item },
  rail: { width: 16, alignItems: 'center' },
  line: { position: 'absolute', left: 7, width: 2, opacity: 0.6 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 3 },
  body: { flex: 1, height: ROW, flexDirection: 'row', alignItems: 'center', gap: Spacing.related },
  rule: { borderBottomWidth: 1, borderBottomColor: Colors.border },
});
