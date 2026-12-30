import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { ChevronDown } from 'lucide-react-native';
import Collapse from '../motion/Collapse';
import PressableScale from '../motion/PressableScale';
import { tween } from '../motion/tokens';
import { useReduceMotion } from '../motion/useMotion';
import Text from './Text';
import { Radius, Spacing, useTheme, type IconType } from './theme';

export interface AccordionProps {
  title: string;
  children: ReactNode;
  icon?: IconType;
  /** Controlled state. Omit to let the accordion manage itself. */
  open?: boolean;
  onToggle?: () => void;
  defaultOpen?: boolean;
  /** Drops the border for use inside a ListGroup. */
  plain?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function Accordion({ title, children, icon: Icon, open, onToggle, defaultOpen = false, plain, style }: AccordionProps) {
  const c = useTheme();
  const reduce = useReduceMotion();
  const [inner, setInner] = useState(defaultOpen);
  const expanded = open ?? inner;
  const turn = useSharedValue(expanded ? 1 : 0);

  useEffect(() => {
    const to = expanded ? 1 : 0;
    turn.value = reduce ? to : tween(to, 'base');
  }, [expanded, reduce, turn]);

  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 180}deg` }] }));

  return (
    <View style={[!plain && [styles.box, { backgroundColor: c.card, borderColor: expanded ? c.borderStrong : c.border }], style]}>
      <PressableScale
        onPress={onToggle ?? (() => setInner((v) => !v))}
        feedback="select"
        scaleTo={0.98}
        accessibilityLabel={title}
        accessibilityState={{ expanded }}
        aria-expanded={expanded}
        style={styles.head}
      >
        {Icon && <Icon size={18} color={c.primary} strokeWidth={1.8} />}
        <Text weight="bold" style={styles.title}>
          {title}
        </Text>
        <Animated.View style={chevron}>
          <ChevronDown size={20} color={expanded ? c.primary : c.foregroundSubtle} />
        </Animated.View>
      </PressableScale>
      <Collapse open={expanded}>
        <View style={styles.body}>{typeof children === 'string' ? <Text tone="secondary">{children}</Text> : children}</View>
      </Collapse>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: Radius.lg, borderWidth: 1, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.item, padding: Spacing.card },
  title: { flex: 1, fontSize: 15, lineHeight: 22 },
  body: { paddingHorizontal: Spacing.card, paddingBottom: Spacing.card, gap: Spacing.related },
});
