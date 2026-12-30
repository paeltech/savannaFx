import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import PressableScale, { type PressableScaleProps } from '../motion/PressableScale';
import Text from './Text';
import { Layout, Radius, Space, Spacing, useTheme, type IconType } from './theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

export interface ButtonProps extends Omit<PressableScaleProps, 'children' | 'style'> {
  label: string;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  icon?: IconType;
  iconRight?: IconType;
  loading?: boolean;
  fullWidth?: boolean;
  /** Replaces the label text, e.g. with an animated price. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

const sizes = {
  sm: { minHeight: 40, paddingHorizontal: Space.lg, icon: 16, fontSize: 14 },
  md: { minHeight: 48, paddingHorizontal: Space.xl, icon: 18, fontSize: 15 },
  lg: { minHeight: 56, paddingHorizontal: Space.xxl, icon: 20, fontSize: 17 },
};

export default function Button({
  label,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  fullWidth = false,
  disabled,
  children,
  style,
  feedback = variant === 'primary' ? 'press' : 'none',
  ...rest
}: ButtonProps) {
  const c = useTheme();
  const s = sizes[size];
  // Narrow phones trade some inner padding for a label on one line.
  const padding = useWindowDimensions().width < Layout.narrowWidth ? Math.min(s.paddingHorizontal, Space.lg) : s.paddingHorizontal;
  const look = {
    primary: { bg: c.primary, fg: c.primaryForeground, border: c.primary },
    secondary: { bg: c.secondary, fg: c.secondaryForeground, border: c.secondary },
    outline: { bg: 'transparent', fg: c.foreground, border: c.borderStrong },
    ghost: { bg: 'transparent', fg: c.primary, border: 'transparent' },
    danger: { bg: c.lossMuted, fg: c.loss, border: c.lossMuted },
  }[variant];
  const off = Boolean(disabled || loading);

  return (
    <PressableScale
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy: loading }}
      disabled={off}
      feedback={feedback}
      {...rest}
      style={[
        styles.base,
        { minHeight: s.minHeight, paddingHorizontal: padding, backgroundColor: look.bg, borderColor: look.border },
        fullWidth && styles.full,
        disabled && !loading && styles.disabled,
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={look.fg} /> : Icon && <Icon size={s.icon} color={look.fg} strokeWidth={2} />}
      {children ?? (
        <Text variant="label" align="center" style={{ color: look.fg, fontSize: s.fontSize, lineHeight: s.fontSize + 6, flexShrink: 1 }}>
          {label}
        </Text>
      )}
      {IconRight && !loading && <IconRight size={s.icon} color={look.fg} strokeWidth={2} />}
    </PressableScale>
  );
}

export interface IconButtonProps extends Omit<PressableScaleProps, 'children' | 'style'> {
  icon: IconType;
  label: string;
  /** Count shown on the corner. */
  badge?: number;
  variant?: 'filled' | 'plain';
  color?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({ icon: Icon, label, badge = 0, variant = 'filled', color, size = 44, style, ...rest }: IconButtonProps) {
  const c = useTheme();
  return (
    <PressableScale
      accessibilityLabel={badge > 0 ? `${label}, ${badge} unread` : label}
      scaleTo={0.9}
      hitSlop={4}
      {...rest}
      style={[styles.icon, { width: size, height: size }, variant === 'filled' && { backgroundColor: c.card, borderColor: c.border, borderWidth: 1 }, style]}
    >
      <Icon size={20} color={color ?? c.foreground} strokeWidth={1.8} />
      {badge > 0 && (
        <View style={[styles.badge, { backgroundColor: c.primary, borderColor: c.background }]}>
          <Text variant="caption" weight="bold" tabular style={{ color: c.primaryForeground, fontSize: 10, lineHeight: 12 }}>
            {badge > 99 ? '99+' : badge}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.related,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingVertical: Space.sm,
  },
  full: { alignSelf: 'stretch' },
  disabled: { opacity: 0.45 },
  icon: { alignItems: 'center', justifyContent: 'center', borderRadius: Radius.pill },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 20,
    height: 20,
    paddingHorizontal: Space.xs,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
