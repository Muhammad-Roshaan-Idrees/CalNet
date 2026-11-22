import { useCallback, useEffect, useState } from 'react';

const TICK_MS = 1000;

/**
 * Seconds until another email may be sent. Starts counting immediately, because the
 * screen opens right after an email was sent. Derived from a deadline, not tick counts,
 * so time spent in the background is still counted.
 */
export function useResendCooldown(cooldownSeconds: number) {
  const [deadline, setDeadline] = useState(() => Date.now() + cooldownSeconds * 1000);
  const [now, setNow] = useState(() => Date.now());

  const secondsLeft = Math.max(0, Math.ceil((deadline - now) / 1000));

  useEffect(() => {
    if (secondsLeft === 0) return;
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const restart = useCallback(() => {
    const startedAt = Date.now();
    setNow(startedAt);
    setDeadline(startedAt + cooldownSeconds * 1000);
  }, [cooldownSeconds]);

  return { secondsLeft, canResend: secondsLeft === 0, restart };
}

/** 45 -> "0:45" */
export function formatCountdown(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}
