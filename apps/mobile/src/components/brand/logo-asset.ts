/**
 * The CalNet logo bitmaps. Both share the same canvas: the artwork plus a transparent
 * margin that leaves room for the light outline baked into the dark-mode version.
 */
export const LOGO_ASSET = {
  width: 879,
  height: 342,
  padding: 24,
} as const;

/** Metro asset ids from `require`. */
export const LOGO_SOURCES: Record<'light' | 'dark', number> = {
  light: require('@/assets/images/brand/calnet-logo.png'),
  dark: require('@/assets/images/brand/calnet-logo-dark.png'),
};

/** The symbol on its own (leaf, cross and orbit), cropped tight on a transparent canvas. */
export const MARK_SOURCE: number = require('@/assets/images/brand/calnet-mark.png');

/** Width ÷ height of `MARK_SOURCE`. */
export const MARK_ASPECT_RATIO = 616 / 552;

export type LogoLayout = {
  /** Full asset size, including the transparent margin. */
  assetWidth: number;
  assetHeight: number;
  /** Margin to cancel with negative layout margins so spacing matches the artwork. */
  assetPadding: number;
  /** Visible artwork height. */
  height: number;
};

/** Sizes the asset so the visible artwork is exactly `width` px wide. */
export function getLogoLayout(width: number): LogoLayout {
  const scale = width / (LOGO_ASSET.width - LOGO_ASSET.padding * 2);
  return {
    assetWidth: LOGO_ASSET.width * scale,
    assetHeight: LOGO_ASSET.height * scale,
    assetPadding: LOGO_ASSET.padding * scale,
    height: (LOGO_ASSET.height - LOGO_ASSET.padding * 2) * scale,
  };
}
