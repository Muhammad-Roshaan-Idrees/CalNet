export const lightColors = {
  background: "#F7F7F0",
  surface: "#FFFFFF",
  soft: "#EEF2EA",
  text: "#202B27",
  // 5.2:1 on background: passes WCAG AA for body text (the old #718078 was 3.9:1).
  muted: "#5F6D66",
  border: "#E5E9E1",
  // Input and control outlines: visible against white surfaces.
  borderStrong: "#B9C2B6",
  // Error text and outlines: 5.6:1 on background.
  danger: "#B4412C",
  // Backdrop behind sheets and dialogs.
  scrim: "rgba(16, 26, 22, 0.4)",
  primary: "#174C3C",
  onPrimary: "#FFFFFF",
  accent: "#77D9AD",
  accentSoft: "#E1F5E9",
  coral: "#F2A66D",
  gold: "#E8C66A",
  protein: "#80A9D6",
  carbs: "#E8C66A",
};

export const darkColors = {
  background: "#101A16",
  surface: "#19251F",
  soft: "#223129",
  text: "#F2F5EF",
  muted: "#A0ADA4",
  border: "#304037",
  borderStrong: "#4A5B51",
  danger: "#F2A08F",
  scrim: "rgba(0, 0, 0, 0.55)",
  primary: "#A8BFA9",
  onPrimary: "#14251C",
  accent: "#77D9AD",
  accentSoft: "#244536",
  coral: "#F2A66D",
  gold: "#E8C66A",
  protein: "#80A9D6",
  carbs: "#E8C66A",
};

export type ThemeColors = typeof lightColors;

/**
 * Brand surface colours. These stay the same in light and dark mode because the
 * launch moment always uses the brand surface. `night` must match
 * `expo-splash-screen.backgroundColor` in app.json so the hand-off from the
 * native launch screen to the animated splash has no colour flash.
 */
export const brandColors = {
  night: "#071A27",
  ring: "#77D9AD",
  ringTrack: "rgba(119, 217, 173, 0.16)",
  signal: "#F2A66D",
  ink: "#F2F5EF",
};
