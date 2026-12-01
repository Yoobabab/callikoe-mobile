import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useBrand } from '../lib/brand';
import { colors, fonts, radius, spacing } from '../theme';

export function GradientDot({ size = 96 }: { size?: number }) {
  const brand = useBrand();
  return (
    <LinearGradient
      colors={brand.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: size / 2 }}
    />
  );
}

/** Avatar neutre (verre), initiales en typo fine */
export function Avatar({ label, size = 48 }: { label: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder }}>
      <Text style={{ color: colors.text, fontFamily: fonts.title, fontSize: size * 0.36 }}>{label}</Text>
    </View>
  );
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
};

export function Button({ title, onPress, variant = 'primary', loading, disabled, style }: ButtonProps) {
  const brand = useBrand();
  const isDisabled = disabled || loading;
  const content = loading ? (
    <ActivityIndicator color={colors.text} />
  ) : (
    <Text style={[styles.buttonText, variant === 'danger' && { color: colors.danger }]}>{title}</Text>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [{ opacity: isDisabled ? 0.5 : pressed ? 0.8 : 1 }, style]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={brand.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.button}>
          {content}
        </LinearGradient>
      ) : (
        <View style={[styles.button, styles.secondary]}>{content}</View>
      )}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={1}>
        {value || '—'}
      </Text>
    </View>
  );
}

export const textStyles = StyleSheet.create({
  title: { color: colors.text, fontSize: 40, lineHeight: 42, fontFamily: fonts.title, letterSpacing: -1.6, textAlign: 'center' },
  h2: { color: colors.text, fontSize: 26, lineHeight: 30, fontFamily: fonts.title, letterSpacing: -0.8 },
  body: { color: colors.text, fontSize: 16, lineHeight: 22, fontFamily: fonts.regular },
  muted: { color: colors.textMuted, fontSize: 14, lineHeight: 20, fontFamily: fonts.regular },
  error: { color: colors.danger, fontSize: 15, lineHeight: 21, textAlign: 'center', fontFamily: fonts.regular },
});

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  buttonText: { color: '#fff', fontSize: 16, fontFamily: fonts.medium },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.surfaceBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  rowLabel: { color: colors.textMuted, fontSize: 15, fontFamily: fonts.regular },
  rowValue: { color: colors.text, fontSize: 15, fontFamily: fonts.medium, flexShrink: 1, textAlign: 'right' },
});
