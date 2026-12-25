import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

import { AppIcon, type IconName } from './AppIcon';
import { AppText } from './AppText';

type ToastTone = 'success' | 'error' | 'info';
type ToastState = { id: number; message: string; tone: ToastTone };

type ToastApi = {
  show: (message: string, tone?: ToastTone) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);
const AUTO_HIDE_MS = 2600;

export function ToastProvider({ children }: { children: ReactNode }) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const show = useCallback((message: string, tone: ToastTone = 'success') => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ id: Date.now(), message, tone });
    timerRef.current = setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, tone === 'error' ? 4000 : AUTO_HIDE_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: (message) => show(message, 'success'),
      error: (message) => show(message, 'error'),
      info: (message) => show(message, 'info'),
    }),
    [show],
  );

  const icon: IconName = toast?.tone === 'error' ? 'error' : toast?.tone === 'info' ? 'info' : 'checkCircle';
  const accentColor = toast?.tone === 'error' ? colors.danger : toast?.tone === 'info' ? colors.accent : colors.success;
  const bgColor = toast?.tone === 'error' ? colors.dangerSoft : toast?.tone === 'info' ? colors.surface : colors.accentSoft;

  return (
    <ToastContext value={api}>
      {children}
      {toast ? (
        <View pointerEvents="box-none" style={[styles.host, { top: insets.top + SPACING.sm }]}>
          <Pressable
            key={toast.id}
            onPress={dismiss}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[styles.toast, { backgroundColor: bgColor, borderColor: accentColor }]}
          >
            <AppIcon name={icon} size={18} color={accentColor} />
            <AppText variant="footnoteStrong" style={[styles.text, { color: colors.textPrimary }]} numberOfLines={2}>
              {toast.message}
            </AppText>
          </Pressable>
        </View>
      ) : null}
    </ToastContext>
  );
}

export function useToast(): ToastApi {
  const ctx = use(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>.');
  return ctx;
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    zIndex: 999,
    alignItems: 'center',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    maxWidth: 420,
    width: '100%',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: { flex: 1 },
});