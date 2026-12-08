import { Platform, StyleSheet, Text, type TextStyle } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';

const MONO_FONT = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'ui-monospace, SFMono-Regular, Menlo, monospace' });

type MonoLabelProps = { children: string; color?: string; style?: TextStyle };

/** Small uppercase monospace label above a card's content, e.g. "TODAY" or "THIS WEEK". */
export function MonoLabel({ children, color, style }: MonoLabelProps) {
  const { colors } = useAppTheme();
  return <Text style={[styles.label, { color: color ?? colors.textTertiary }, style]}>{children.toUpperCase()}</Text>;
}

const styles = StyleSheet.create({
  label: { fontFamily: MONO_FONT, fontSize: 11, lineHeight: 14, letterSpacing: 1.2 },
});
