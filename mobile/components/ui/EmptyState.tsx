import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { CircleAlert, Inbox } from 'lucide-react-native';
import ShieldContour from '../brand/ShieldContour';
import Reveal from '../motion/Reveal';
import Button from './Button';
import Text from './Text';
import { Radius, Space, Spacing, useTheme, useThemeName, type IconType } from './theme';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: IconType;
  action?: { label: string; onPress: () => void };
  tone?: 'default' | 'error';
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function EmptyState({ title, description, icon, action, tone = 'default', compact = false, style }: EmptyStateProps) {
  const c = useTheme();
  const theme = useThemeName();
  const Icon = icon ?? (tone === 'error' ? CircleAlert : Inbox);
  return (
    <Reveal style={[styles.wrap, { backgroundColor: c.card, borderColor: c.border, paddingVertical: compact ? Spacing.panel : Space.xxxl }, style]}>
      <ShieldContour background={theme} centerY={0} innerSize={140} spacing={56} strokeWidth={1} opacityRange={[0.18, 0.04]} maxRings={8} />
      <View style={[styles.icon, { backgroundColor: tone === 'error' ? c.lossMuted : c.primaryMuted }]}>
        <Icon size={24} color={tone === 'error' ? c.loss : c.primary} strokeWidth={1.8} />
      </View>
      <View style={styles.copy}>
        <Text variant="h4" align="center">
          {title}
        </Text>
        {description && (
          <Text variant="bodySmall" tone="muted" align="center">
            {description}
          </Text>
        )}
      </View>
      {action && <Button label={action.label} onPress={action.onPress} variant="secondary" size="sm" />}
    </Reveal>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: Spacing.field, paddingHorizontal: Spacing.panel, borderRadius: Radius.lg, borderWidth: 1, overflow: 'hidden' },
  icon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  copy: { gap: Spacing.tight, maxWidth: 360 },
});
