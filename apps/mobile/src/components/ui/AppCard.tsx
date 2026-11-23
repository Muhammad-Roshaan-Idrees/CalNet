
import {
  View,
  StyleSheet,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { lightColors, radius, spacing } from '@/theme';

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
  return (
    <View
      {...props}
      style={[
        styles.card,
        { padding },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: lightColors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: lightColors.border,
  },
});
