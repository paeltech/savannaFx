import { StyleSheet, View } from 'react-native';
import { Check, Circle } from 'lucide-react-native';
import { Colors } from '../../constants/Colors';
import { Bounce } from '../motion/Swap';
import Text from '../ui/Text';
import { Space, Spacing } from '../ui/theme';
import type { PasswordRule } from './useAuthForm';

/** Live checklist of password requirements. */
export default function PasswordRules({ rules, value, invalid = false }: { rules: PasswordRule[]; value: string; invalid?: boolean }) {
  return (
    <View style={styles.list}>
      {rules.map((rule) => {
        const met = rule.test(value);
        const color = met ? Colors.gain : invalid ? Colors.loss : Colors.foregroundSubtle;
        return (
          <View key={rule.label} style={styles.row} accessible accessibilityLabel={`${rule.label}, ${met ? 'met' : 'not met'}`}>
            <Bounce trigger={met} style={styles.icon}>
              {met ? <Check size={16} color={color} strokeWidth={2.5} /> : <Circle size={12} color={color} strokeWidth={2} />}
            </Bounce>
            <Text variant="bodySmall" style={{ color: met ? Colors.foregroundSecondary : color }}>
              {rule.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.related, paddingHorizontal: Space.xs, paddingBottom: Space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.related },
  icon: { width: 16, alignItems: 'center' },
});
