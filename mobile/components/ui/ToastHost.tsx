import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleAlert, CircleCheck, Info } from 'lucide-react-native';
import { Colors } from '../../constants/Colors';
import PressableScale from '../motion/PressableScale';
import Reveal from '../motion/Reveal';
import Text from './Text';
import { Layout, Radius, Space, Spacing, toneColors, useGutter } from './theme';
import { dismissToast, useToast } from './toast';

const look = {
  success: { icon: CircleCheck, tone: 'gain' },
  error: { icon: CircleAlert, tone: 'loss' },
  info: { icon: Info, tone: 'info' },
} as const;

export default function ToastHost() {
  const message = useToast();
  const insets = useSafeAreaInsets();
  const gutter = useGutter();
  if (!message) return null;
  const { icon: Icon, tone } = look[message.tone];
  const { fg, bg } = toneColors(Colors, tone);
  return (
    <View pointerEvents="box-none" style={[styles.host, { top: insets.top + Space.md, left: gutter, right: gutter }]}>
      <Reveal key={message.id} distance={-16} duration="base" style={styles.inner}>
        <PressableScale onPress={dismissToast} accessibilityRole="alert" accessibilityLiveRegion="polite" accessibilityLabel={message.message} style={[styles.toast, { backgroundColor: bg, borderColor: fg }]}>
          <Icon size={18} color={fg} />
          <Text variant="bodySmall" style={{ flex: 1 }}>
            {message.message}
          </Text>
        </PressableScale>
      </Reveal>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', alignItems: 'center', zIndex: 100 },
  inner: { width: '100%', maxWidth: Layout.formWidth },
  toast: { flexDirection: 'row', alignItems: 'center', gap: Spacing.item, padding: Space.lg, borderRadius: Radius.md, borderWidth: 1 },
});
