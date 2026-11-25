import { Asset } from 'expo-asset';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';

import { LOGO_SOURCES, MARK_SOURCE } from '@/components/brand/logo-asset';
import { ONBOARDING_SLIDES } from '@/features/onboarding/data/onboarding-slides';
import { FONT_ASSETS } from '@/theme';

/** Images decoded up front so onboarding and auth never pop in. */
const STARTUP_IMAGES = [MARK_SOURCE, LOGO_SOURCES.light, LOGO_SOURCES.dark, ...ONBOARDING_SLIDES.map((slide) => slide.photo)];

/** A slow disk must never trap the user on the splash. */
const ASSET_TIMEOUT_MS = 4000;

export type StartupTasks = {
  areFontsReady: boolean;
  areAssetsReady: boolean;
};

/**
 * Work that runs underneath the splash on a cold start. Failures fall back gracefully:
 * a missing font uses the system font, a missing image loads on demand.
 */
export function useStartupTasks(): StartupTasks {
  const [areFontsLoaded, fontError] = useFonts(FONT_ASSETS);
  const [areAssetsReady, setAssetsReady] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const timeout = new Promise<void>((resolve) => setTimeout(resolve, ASSET_TIMEOUT_MS));
    Promise.race([Asset.loadAsync(STARTUP_IMAGES).then(() => undefined), timeout])
      .catch(() => undefined)
      .finally(() => {
        if (isMounted) setAssetsReady(true);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  return { areFontsReady: areFontsLoaded || fontError !== null, areAssetsReady };
}
