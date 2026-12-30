import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import PressableScale from '../motion/PressableScale';
import Text from './Text';
import { Radius, Space, toneColors, useTheme, type IconType, type Tone } from './theme';

interface StackProps extends ViewProps {
  gap?: number;
  align?: ViewStyle['alignItems'];
  justify?: ViewStyle['justifyContent'];
  wrap?: boolean;
}

export function Row({ gap = Space.sm, align = 'center', justify, wrap, style, ...rest }: StackProps) {
  return <View {...rest} style={[{ flexDirection: 'row', gap, alignItems: align, justifyContent: justify, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]} />;
}

export function Column({ gap = Space.sm, align, justify, style, ...rest }: StackProps) {
  return <View {...rest} style={[{ gap, alignItems: align, justifyContent: justify }, style]} />;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return <View style={[{ height: 1, backgroundColor: c.border }, style]} />;
}

export function SectionHeader({ title, action, style }: { title: string; action?: { label: string; onPress: () => void }; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return (
    <Row justify="space-between" style={style}>
      <Text variant="h3" style={{ flex: 1 }}>
        {title}
      </Text>
      {action && (
        <PressableScale onPress={action.onPress} hitSlop={10} accessibilityLabel={`${action.label}, ${title}`} style={styles.action}>
          <Text variant="label" tone="brand">
            {action.label}
          </Text>
          <ChevronRight size={16} color={c.primary} />
        </PressableScale>
      )}
    </Row>
  );
}

/** Titled group of content. */
export function Section({ title, action, children, gap = Space.md, style }: { title?: string; action?: { label: string; onPress: () => void }; children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ gap, marginTop: Space.md }, style]}>
      {title && <SectionHeader title={title} action={action} />}
      {children}
    </View>
  );
}

export function IconTile({ icon: Icon, tone = 'brand', size = 40 }: { icon: IconType; tone?: Tone; size?: number }) {
  const { fg, bg } = toneColors(useTheme(), tone);
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={size / 2} color={fg} strokeWidth={1.8} />
    </View>
  );
}

/** Small icon and caption pair for dates, places and counts. */
export function Meta({ icon: Icon, label, style }: { icon: IconType; label: string; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return (
    <View style={[styles.meta, style]}>
      <Icon size={14} color={c.foregroundSubtle} strokeWidth={1.8} />
      <Text variant="caption" tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
        {label}
      </Text>
    </View>
  );
}

export interface ListItemProps {
  title: string;
  subtitle?: string;
  icon?: IconType;
  tone?: Tone;
  right?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
}

export function ListItem({ title, subtitle, icon, tone = 'neutral', right, onPress, destructive }: ListItemProps) {
  const c = useTheme();
  const content = (
    <>
      {icon && <IconTile icon={icon} tone={destructive ? 'loss' : tone} />}
      <View style={styles.itemCopy}>
        <Text variant="body" weight="bold" tone={destructive ? 'loss' : 'default'} style={{ fontSize: 15, lineHeight: 20 }}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="bodySmall" tone="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ?? (onPress && <ChevronRight size={18} color={c.foregroundSubtle} />)}
    </>
  );
  return onPress ? (
    <PressableScale onPress={onPress} scaleTo={0.98} accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title} style={styles.item}>
      {content}
    </PressableScale>
  ) : (
    <View style={styles.item}>{content}</View>
  );
}

/** Groups list items in one bordered surface with dividers. */
export function ListGroup({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  const items = (Array.isArray(children) ? children.flat() : [children]).filter(Boolean);
  return (
    <View style={[styles.group, { backgroundColor: c.card, borderColor: c.border }, style]}>
      {items.map((child, i) => (
        <View key={i}>
          {i > 0 && <Divider style={{ marginHorizontal: Space.lg }} />}
          {child}
        </View>
      ))}
    </View>
  );
}

/** Label and value on one line. */
export function KeyValue({ label, value, highlight }: { label: string; value: ReactNode; highlight?: boolean }) {
  return (
    <Row justify="space-between" align="flex-start" gap={Space.lg} style={{ paddingVertical: 6 }}>
      <Text variant="bodySmall" tone="muted" style={{ flexShrink: 0, maxWidth: '50%' }}>
        {label}
      </Text>
      {typeof value === 'string' || typeof value === 'number' ? (
        <Text variant="bodySmall" weight="bold" tabular align="right" tone={highlight ? 'brand' : 'default'} style={{ flex: 1 }}>
          {value}
        </Text>
      ) : (
        value
      )}
    </Row>
  );
}

const styles = StyleSheet.create({
  action: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  item: { flexDirection: 'row', alignItems: 'center', gap: Space.md, paddingHorizontal: Space.lg, paddingVertical: 14, minHeight: 60 },
  itemCopy: { flex: 1, gap: 2 },
  group: { borderRadius: Radius.lg, borderWidth: 1, overflow: 'hidden' },
});
