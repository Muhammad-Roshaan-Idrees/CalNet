import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * One place for haptic feedback, so every screen uses the same vocabulary.
 * No-ops on web; failures are ignored because haptics are never essential.
 */
const isSupported = Platform.OS !== 'web';

export const haptics = {
  /** A choice changed: segmented controls, radio lists, checkboxes, pager pages. */
  selection() {
    if (isSupported) Haptics.selectionAsync().catch(() => {});
  },
  /** Something physical landed (the splash logo). */
  light() {
    if (isSupported) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  /** An action completed: email sent, profile saved. */
  success() {
    if (isSupported) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  },
  /** A submit was blocked by validation errors. */
  error() {
    if (isSupported) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }
  },
};
