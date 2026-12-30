import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { Check, Smartphone } from 'lucide-react-native';
import { Colors } from '../../constants/Colors';
import { SIGNAL_PASS } from '../../content/brand';
import { DrawnCheck, PressableScale, Reveal, spring, Swap, tween, useAmbientLoop, useReduceMotion } from '../motion';
import { Badge, Button, Card, Radius, RiskNote, Row, Section, Space, Spacing, Text } from '../ui';

export interface PassOption {
  id: string;
  label: string;
  detail: string;
  price: string;
  rate?: string | null;
  badge?: string;
  accessibilityLabel?: string;
}

const GAP = Spacing.grid;

function PassRow({ option, selected, disabled, onPress, onLayout }: { option: PassOption; selected: boolean; disabled?: boolean; onPress: () => void; onLayout: (y: number, h: number) => void }) {
  const reduce = useReduceMotion();
  const t = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    const to = selected ? 1 : 0;
    t.value = reduce ? to : spring(to, 'bouncy');
  }, [selected, reduce, t]);
  const mark = useAnimatedStyle(() => ({ transform: [{ scale: t.value }], opacity: Math.min(1, t.value * 2) }));
  const idle = Colors.borderStrong;
  const on = Colors.primary;
  const ring = useAnimatedStyle(() => ({ borderColor: interpolateColor(t.value, [0, 1], [idle, on]) }));

  return (
    <View onLayout={(e) => onLayout(e.nativeEvent.layout.y, e.nativeEvent.layout.height)}>
      <PressableScale
        onPress={onPress}
        disabled={disabled}
        feedback="select"
        scaleTo={0.98}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected, disabled }}
        aria-checked={selected}
        accessibilityLabel={option.accessibilityLabel ?? `${option.label} pass, ${option.price}`}
        style={styles.pass}
      >
        <Animated.View style={[styles.radio, ring]}>
          <Animated.View style={[styles.radioFill, mark]}>
            <Check size={14} color={Colors.primaryForeground} strokeWidth={3} />
          </Animated.View>
        </Animated.View>
        <View style={{ flex: 1, gap: Space.xxs }}>
          <Row wrap gap={Spacing.related}>
            <Text variant="h4">{option.label}</Text>
            {option.badge ? <Badge label={option.badge} tone="brand" style={{ alignSelf: 'center', backgroundColor: Colors.background }} /> : null}
          </Row>
          <Text variant="bodySmall" tone="muted">
            {option.detail}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: Space.xxs }}>
          <Text variant="numeric" weight="bold" tone={selected ? 'brand' : 'default'}>
            {option.price}
          </Text>
          {option.rate ? (
            <Text variant="caption" tone="subtle" tabular>
              {option.rate}
            </Text>
          ) : null}
        </View>
      </PressableScale>
    </View>
  );
}

/** List of passes with a highlight that glides to the selected one. */
export function PassPicker({ options, value, onChange, disabled }: { options: PassOption[]; value: string; onChange: (id: string) => void; disabled?: boolean }) {
  const reduce = useReduceMotion();
  const [boxes, setBoxes] = useState<Record<string, { y: number; h: number }>>({});
  const y = useSharedValue(0);
  const h = useSharedValue(0);
  const placed = useRef(false);
  const box = boxes[value];

  useEffect(() => {
    if (!box) return;
    if (!placed.current || reduce) {
      y.value = box.y;
      h.value = box.h;
      placed.current = true;
    } else {
      y.value = spring(box.y, 'snappy');
      h.value = spring(box.h, 'snappy');
    }
  }, [box, reduce, y, h]);

  const highlight = useAnimatedStyle(() => ({ height: h.value, transform: [{ translateY: y.value }] }));

  return (
    <View accessibilityRole="radiogroup" style={{ gap: GAP }}>
      {options.map((o) => {
        const b = boxes[o.id];
        return b ? <View key={`bg-${o.id}`} style={[styles.backdrop, { top: b.y, height: b.h }]} /> : null;
      })}
      {box && <Animated.View pointerEvents="none" style={[styles.highlight, highlight]} />}
      {options.map((o) => (
        <PassRow
          key={o.id}
          option={o}
          selected={o.id === value}
          disabled={disabled}
          onPress={() => onChange(o.id)}
          onLayout={(top, height) => setBoxes((prev) => (prev[o.id]?.y === top && prev[o.id]?.h === height ? prev : { ...prev, [o.id]: { y: top, h: height } }))}
        />
      ))}
    </View>
  );
}

/** Pay button whose price slides to the new amount when the selection changes. */
export function PayButton({ label, price, loading, loadingLabel, disabled, onPress }: { label: string; price?: string | null; loading?: boolean; loadingLabel?: string; disabled?: boolean; onPress: () => void }) {
  const text = loading && loadingLabel ? loadingLabel : label;
  const shown = loading ? null : price;
  return (
    <Button label={shown ? `${text}, ${shown}` : text} size="lg" fullWidth loading={loading} disabled={disabled} onPress={onPress}>
      <Row wrap justify="center" style={{ flexShrink: 1, overflow: 'hidden', rowGap: 0 }}>
        <Text variant="label" tone="onBrand" style={styles.cta} numberOfLines={1}>
          {text}
        </Text>
        {shown ? (
          <>
            <Text variant="label" tone="onBrand" style={styles.cta}>
              ·
            </Text>
            <Swap swapKey={shown}>
              <Text variant="label" tone="onBrand" tabular style={styles.cta} numberOfLines={1}>
                {shown}
              </Text>
            </Swap>
          </>
        ) : null}
      </Row>
    </Button>
  );
}

/** Frames the paywall as one section, with the risk note set apart below it. */
export function PaywallLayout({ body, children }: { body: string; children: ReactNode }) {
  return (
    <View style={styles.layout}>
      <Reveal style={styles.intro}>
        <Text variant="overline" tone="brand">
          {SIGNAL_PASS.eyebrow}
        </Text>
        <Text variant="h2">{SIGNAL_PASS.headline}</Text>
      </Reveal>
      <Reveal index={1}>
        <Section title={SIGNAL_PASS.title} subtitle={body}>
          {children}
        </Section>
      </Reveal>
      <RiskNote variant="inline" />
    </View>
  );
}

export function PaymentPending({ title, body }: { title: string; body: string }) {
  const loop = useAmbientLoop({ duration: 1600, reverse: false });
  const pulse = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - loop.value), transform: [{ scale: 1 + loop.value * 0.7 }] }));
  return (
    <Reveal>
      <Card padding={Spacing.panel} gap={Spacing.field} style={{ alignItems: 'center' }}>
        <View style={styles.pendingIcon}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.pulse, pulse]} />
          <Smartphone size={28} color={Colors.primary} />
        </View>
        <Text variant="h3" align="center">
          {title}
        </Text>
        <Text tone="muted" align="center">
          {body}
        </Text>
      </Card>
    </Reveal>
  );
}

export function PaymentConfirmed() {
  const reduce = useReduceMotion();
  const t = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    t.value = tween(1, 'slow');
  }, [t]);
  const fade = useAnimatedStyle(() => ({ opacity: t.value }));
  return (
    <Animated.View style={fade} accessibilityLiveRegion="polite">
      <Card padding={Spacing.panel} gap={Spacing.field} style={{ alignItems: 'center' }}>
        <DrawnCheck />
        <Text variant="h2" align="center">
          Payment confirmed
        </Text>
        <Text tone="muted" align="center">
          Your signal access is active.
        </Text>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layout: { gap: Spacing.section },
  intro: { gap: Spacing.related, marginBottom: Spacing.title - Spacing.section },
  pass: { flexDirection: 'row', alignItems: 'center', gap: Spacing.item, padding: Spacing.card, minHeight: 76 },
  backdrop: { position: 'absolute', left: 0, right: 0, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card },
  highlight: { position: 'absolute', left: 0, right: 0, top: 0, borderRadius: Radius.lg, borderWidth: 1.5, borderColor: Colors.primary, backgroundColor: Colors.primaryMuted },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  radioFill: { width: 24, height: 24, borderRadius: 12, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  cta: { fontSize: 16, lineHeight: 22 },
  pendingIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.primaryMuted, alignItems: 'center', justifyContent: 'center', margin: Space.md },
  pulse: { borderRadius: 32, borderWidth: 2, borderColor: Colors.primary },
});
