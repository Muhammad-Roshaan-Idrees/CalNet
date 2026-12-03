import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

/**
 * One name per meaning; each maps to an SF Symbol (iOS) and a Material Symbol (Android + web)
 * so icons look native on every platform (Jakob's law).
 */
const ICONS = {
  add: { ios: 'plus', android: 'add', web: 'add' },
  arrowUp: { ios: 'arrow.up', android: 'arrow_upward', web: 'arrow_upward' },
  arrowRight: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  bell: { ios: 'bell.fill', android: 'notifications', web: 'notifications' },
  bolt: { ios: 'bolt.fill', android: 'bolt', web: 'bolt' },
  calendar: { ios: 'calendar', android: 'calendar_today', web: 'calendar_today' },
  camera: { ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  checkCircle: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  chevronDown: { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' },
  chevronLeft: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  cycling: { ios: 'bicycle', android: 'directions_bike', web: 'directions_bike' },
  copy: { ios: 'doc.on.doc', android: 'content_copy', web: 'content_copy' },
  delete: { ios: 'trash', android: 'delete', web: 'delete' },
  external: { ios: 'arrow.up.right', android: 'open_in_new', web: 'open_in_new' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  error: { ios: 'exclamationmark.circle.fill', android: 'error', web: 'error' },
  exercise: { ios: 'figure.strengthtraining.traditional', android: 'fitness_center', web: 'fitness_center' },
  fire: { ios: 'flame.fill', android: 'local_fire_department', web: 'local_fire_department' },
  history: { ios: 'clock.arrow.circlepath', android: 'history', web: 'history' },
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  image: { ios: 'photo', android: 'image', web: 'image' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  library: { ios: 'books.vertical', android: 'library_books', web: 'library_books' },
  lock: { ios: 'lock.fill', android: 'lock', web: 'lock' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
  mail: { ios: 'envelope.fill', android: 'mail', web: 'mail' },
  minus: { ios: 'minus', android: 'remove', web: 'remove' },
  nutrition: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
  person: { ios: 'person.fill', android: 'person', web: 'person' },
  pause: { ios: 'pause.fill', android: 'pause', web: 'pause' },
  play: { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' },
  run: { ios: 'figure.run', android: 'directions_run', web: 'directions_run' },
  scale: { ios: 'scalemass.fill', android: 'monitor_weight', web: 'monitor_weight' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  star: { ios: 'star.fill', android: 'star', web: 'star' },
  sparkles: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  swim: { ios: 'figure.pool.swim', android: 'pool', web: 'pool' },
  target: { ios: 'target', android: 'target', web: 'target' },
  timer: { ios: 'timer', android: 'timer', web: 'timer' },
  trophy: { ios: 'trophy.fill', android: 'emoji_events', web: 'emoji_events' },
  verified: { ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' },
  video: { ios: 'video.fill', android: 'videocam', web: 'videocam' },
  visibility: { ios: 'eye', android: 'visibility', web: 'visibility' },
  visibilityOff: { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' },
  walk: { ios: 'figure.walk', android: 'directions_walk', web: 'directions_walk' },
  upload: { ios: 'arrow.up.doc', android: 'upload_file', web: 'upload_file' },
  water: { ios: 'drop.fill', android: 'water_drop', web: 'water_drop' },
} as const satisfies Record<string, SymbolName>;

export type IconName = keyof typeof ICONS;

export const ICON_SIZE = {
  small: 16,
  medium: 20,
  large: 24,
  hero: 32,
} as const;

type AppIconProps = {
  name: IconName;
  size?: number;
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
};

/** Decorative by default: the surrounding control carries the accessible label. */
export function AppIcon({ name, size = ICON_SIZE.medium, color, style }: AppIconProps) {
  const { colors } = useAppTheme();
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={color ?? colors.textPrimary}
      style={style}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    />
  );
}
