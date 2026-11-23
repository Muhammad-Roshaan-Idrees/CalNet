
import {
  View,
  StyleSheet,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { useAppTheme } from '@/hooks/use-app-theme';
import { radius, spacing } from '@/theme';

type AppCardProps = ViewProps & {
  padding?: number;
  style?: ViewStyle;
};

export function AppCard({
  children,
  padding = spacing.lg,
  style,
  ...props
}: AppCardProps) {
  const { colors } = useAppTheme();

  return (
    <View
      {...props}
      style={[
        styles.card,
        { padding, backgroundColor: colors.surface, borderColor: colors.border },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
  },
});
