import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import PressableScale from '../motion/PressableScale';
import Text from './Text';
import { Radius, Space, Spacing, toneColors, useTheme, type IconType, type Tone } from './theme';

interface StackProps extends ViewProps {
  gap?: number;
  align?: ViewStyle['alignItems'];
  justify?: ViewStyle['justifyContent'];
  wrap?: boolean;
}

export function Row({ gap = Spacing.related, align = 'center', justify, wrap, style, ...rest }: StackProps) {
  return <View {...rest} style={[{ flexDirection: 'row', gap, alignItems: align, justifyContent: justify, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]} />;
}

export function Column({ gap = Spacing.related, align, justify, style, ...rest }: StackProps) {
  return <View {...rest} style={[{ gap, alignItems: align, justifyContent: justify }, style]} />;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return <View style={[{ height: 1, backgroundColor: c.border }, style]} />;
}

/** Corrects a stack's gap to the heading gap below its first child. */
const belowHeading = (gap: number): ViewStyle | undefined => (gap === Spacing.heading ? undefined : { marginBottom: Spacing.heading - gap });

function SectionHeader({ title, action }: { title: string; action?: { label: string; onPress: () => void } }) {
  const c = useTheme();
  return (
    <Row justify="space-between">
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

/** Stack of related items, such as cards in a list. */
export function List({ label, children, style }: { label?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.list, style]}>
      {label ? (
        <Text variant="overline" tone="subtle" style={belowHeading(Spacing.group)}>
          {label}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

/**
 * Page heading or filters that introduce the content directly below them.
 * Use it as a direct child of `Screen`, whose section gap it shortens.
 */
export function Intro({ children, gap = Spacing.item, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.intro, { gap }, style]}>{children}</View>;
}

/** Titled group of content. The screen sets the space between sections. */
export function Section({ title, subtitle, action, children, gap = Spacing.group, style }: { title?: string; subtitle?: string; action?: { label: string; onPress: () => void }; children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ gap }, style]}>
      {title ? (
        <View style={[styles.head, belowHeading(gap)]}>
          <SectionHeader title={title} action={action} />
          {subtitle ? (
            <Text variant="bodySmall" tone="muted">
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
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
    <Row justify="space-between" align="flex-start" gap={Space.lg} style={{ paddingVertical: Space.xs }}>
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
  list: { gap: Spacing.group },
  intro: { marginBottom: Spacing.title - Spacing.section },
  head: { gap: Spacing.tight },
  action: { flexDirection: 'row', alignItems: 'center', gap: Spacing.tight },
  meta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.tight, flexShrink: 1 },
  item: { flexDirection: 'row', alignItems: 'center', gap: Spacing.item, paddingHorizontal: Spacing.card, paddingVertical: Spacing.card, minHeight: 64 },
  itemCopy: { flex: 1, gap: Space.xxs },
  group: { borderRadius: Radius.lg, borderWidth: 1, overflow: 'hidden' },
});
