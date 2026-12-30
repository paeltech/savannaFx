import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Info, ShieldAlert, TriangleAlert } from 'lucide-react-native';
import { withAlpha } from '../../constants/Colors';
import Text from './Text';
import { Radius, Space, Spacing, toneColors, useTheme } from './theme';

/** Wording taken from the site's existing risk disclaimer. */
const DEFAULT_RISK_TEXT =
  'Trading in financial markets involves substantial risk of loss and is not suitable for all investors. Past performance is not indicative of future results.';

const icons = { neutral: ShieldAlert, info: Info, warning: TriangleAlert };

export interface RiskNoteProps {
  /** Pass null to hide the title. */
  title?: string | null;
  children?: string;
  tone?: keyof typeof icons;
  /** `inline` drops the box for use under content. */
  variant?: 'panel' | 'inline';
  style?: StyleProp<ViewStyle>;
}

export default function RiskNote({ title = 'Risk note', children = DEFAULT_RISK_TEXT, tone = 'neutral', variant = 'panel', style }: RiskNoteProps) {
  const c = useTheme();
  const Icon = icons[tone];
  const neutral = tone === 'neutral';
  const { fg, bg } = toneColors(c, tone);
  const accent = neutral ? c.mutedForeground : fg;

  if (variant === 'inline') {
    return (
      <View style={[styles.inline, style]}>
        <Icon size={14} color={accent} strokeWidth={1.8} style={{ marginTop: 1 }} />
        <View style={styles.inlineCopy}>
          <Text variant="caption" tone="subtle">
            {title != null && (
              <Text inline weight="bold" style={{ color: neutral ? c.foregroundSecondary : fg }}>
                {title}:{' '}
              </Text>
            )}
            {children}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.panel, { backgroundColor: neutral ? c.card : bg, borderColor: neutral ? c.border : withAlpha(fg, 0.3) }, style]}>
      <Icon size={16} color={accent} strokeWidth={1.8} style={{ marginTop: 2 }} />
      <View style={styles.copy}>
        {title != null && (
          <Text variant="label" style={{ color: neutral ? c.foreground : fg }}>
            {title}
          </Text>
        )}
        <Text variant="bodySmall" tone={neutral ? 'muted' : 'secondary'}>
          {children}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Inset slightly so loose text stays optically inside the cards above it.
  inline: { flexDirection: 'row', gap: Spacing.related, alignItems: 'flex-start', alignSelf: 'stretch', paddingHorizontal: Spacing.related },
  inlineCopy: { flex: 1, flexShrink: 1, minWidth: 0 },
  panel: { flexDirection: 'row', gap: Spacing.item, alignItems: 'flex-start', padding: Spacing.card, borderRadius: Radius.lg, borderWidth: 1 },
  copy: { flex: 1, minWidth: 0, gap: Space.xxs },
});
