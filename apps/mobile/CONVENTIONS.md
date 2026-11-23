# CalNet mobile: code conventions

Follow these in every change. Reviewers check them on each pull request.

## Folders

```
src/
  app/                  Expo Router routes only. Each file re-exports a screen; no logic here.
  features/<feature>/   Everything one feature needs:
    screens/            Full screens (one per route)
    components/         Components used only by this feature
    <feature>-*.ts      Feature modules: storage, context, data (e.g. onboarding-storage.ts)
  components/
    ui/                 Shared design-system parts (AppButton, AppText, ...)
    brand/              Logo and brand parts
  hooks/                Shared hooks
  theme/                Design tokens: colors, typography, spacing, radius
assets/images/          Static images; brand/ holds the generated logo files
scripts/                Dev scripts (e.g. export-brand-assets.py)
```

## File names

| Kind | Style | Example |
|---|---|---|
| Component or screen | PascalCase `.tsx`, named export matching the file | `OnboardingScreen.tsx` exports `OnboardingScreen` |
| Hook | kebab-case, `use-` prefix | `use-app-theme.ts` exports `useAppTheme` |
| Other module | kebab-case | `onboarding-storage.ts` |
| Route | Expo Router convention, lowercase | `src/app/onboarding.tsx` |

## Names in code

- **Components, types:** PascalCase (`SlideCard`, `OnboardingSlide`). Props types are `<Component>Props`.
- **Variables, functions:** camelCase, and say what they hold or do: `pageIndex`, not `i` or `idx`; `scrollToPage`, not `goTo`.
- **Booleans:** read as a yes/no question: `isAppReady`, `hasOnboarded`, `isIntroDone`. Never a flag that flips meaning, like `invert`; use a named option instead (`visibleOn: 'last' | 'others'`).
- **Event handlers:** `handleX` inside a component, `onX` for props (`onFinish`, `onLayout`).
- **Module constants:** SCREAMING_SNAKE_CASE with units or meaning: `LAST_PAGE_INDEX`, `BOTTOM_BAR_MIN_HEIGHT`, `TIMING.exitSurface`. No single letters.
- **Timers:** name for what they schedule: `hapticTimer`, `exitFallbackTimer`.

## Styling

- Colours, fonts, spacing and radii come from `@/theme` tokens. No raw hex values in components.
- Styles go in `StyleSheet.create` at the bottom of the file; inline styles only for values computed at runtime (insets, theme colours).
- Touch targets are at least 44 x 44.
- Animate only `transform` and `opacity`, and respect reduced motion (`useReducedMotion`).

## UX laws (check every screen)

| Law | Rule in this app | Example |
|---|---|---|
| **Hick's** | One primary action per screen; two or three options per decision; reveal the rest later. | Sign-up offers two methods (Google, email); goals and activity have three options each. |
| **Fitts's** | Primary actions full width, 52pt tall, in the thumb zone; pin them when the page scrolls. Every target at least 44pt. | "Complete profile" is pinned to the bottom; text links use `AppTextButton` (44pt). |
| **Jakob's** | Use the patterns people already know from other apps; don't reinvent controls. | Native date picker, system back gesture, Google's standard button, checkbox, radio, segmented control. |
| **Proximity** | Related items close (label to field 8, field to field 16); separate groups clearly (24 to 32). | Sign-up is three groups: intro, sign-up methods, consent + action. Resend sits right under its button. |
| **Miller's** | Chunk information: about 5 to 7 items per group or step. | Profile is three short sections; sign-up has three fields; onboarding has four slides. |

Also apply the behavioural principles where they are honest: smart defaults, goal gradient / endowed progress (setup progress bar), reciprocity, IKEA effect, loss aversion, contrast effect (pricing screens).

## Motion

- Use the tokens in `@/theme` (`motion.duration.feedback | state | focal`, `motion.easeOut`). No bounce or elastic curves.
- Motion explains feedback, state or continuity. No load-in choreography that makes people wait.
- One focal moment per flow (sign-up: the setup progress bar filling in).
- Haptics only through `@/lib/haptics` (`selection`, `light`, `success`, `error`).
- Errors shake via `useShake`. Reanimated skips movement under Reduce Motion; colour and messages still show.

## Expo and React Native

- Install packages with `npx expo install <package>` so versions match the SDK.
- Use Reanimated 4 APIs: `.set()` from JS, `scheduleOnRN` / `scheduleOnUI` from `react-native-worklets` (not `runOnJS`).
- Never let a missing animation callback block navigation; back it with a timer.

## Before you push

```powershell
npx tsc --noEmit
npx expo lint
```

Both must pass with no errors or warnings.
