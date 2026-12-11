# Rally: native mobile prototype

An interactive prototype of a native iOS and Android app for recreational tennis: discover courts on a map, find players at your level, request and confirm matches, and chat. It's built to show the kind of motion design, haptics and native feel the finished product should have.

**Stack:** Expo SDK 58 · React Native 0.88 · TypeScript · Expo Router · Reanimated 4 · Gesture Handler 3 · expo-haptics · react-native-maps · Zustand

> All content (courts, players, messages) is fictional demo data held on the device. The data layer is set up so it can be swapped for Supabase (see [Connecting the real backend](#connecting-the-real-backend)).

---

## Try it

| Option | Who it's for | How |
| --- | --- | --- |
| **Expo Go (fastest)** | Anyone with an iPhone or Android | Install *Expo Go* from the App Store or Play Store, then scan the QR code from `npx expo start --tunnel` |
| **Shareable Expo Go link** | Sending to someone, no laptop needed | `npx eas-cli@latest update:configure` once, then `npx eas-cli@latest update --branch preview`. The update page on expo.dev has a QR code that opens in Expo Go. |
| **Android APK** | A standalone install | `npx eas-cli@latest build -p android --profile preview` produces a download link to an `.apk` |
| **iOS TestFlight** | A standalone iOS install | Needs an Apple Developer account: `eas build -p ios --profile production` then `eas submit -p ios` |
| **Browser preview** | A quick look on a laptop | `npm run preview:build` writes `dist/`, which runs the same code in a phone frame (no haptics in a browser) |

Everything in this project runs inside Expo Go, so no custom native build is needed to try it.

```bash
npm install
```

```bash
npx expo start
```

---

## What to try

1. **Onboarding:** pick a sport (cards pop with a haptic), drag the NTRP slider (a haptic tick at every 0.5), tap availability slots, then confetti at the end.
2. **Discover:** drag the courts sheet between three positions. The map dims as the sheet rises and the search header turns solid when the sheet is fully up. Filter chips re-flow the list with spring layout animations.
3. **Map pins:** tap a pin and a preview card springs up. Swipe it sideways to step through courts (the map follows), or swipe down to dismiss.
4. **Court detail:** pull down to stretch the header; scroll up and it collapses into a compact title bar. The status bar flips from light to dark as it does.
5. **Player profile:** the match-score ring draws itself in. *Request a match* opens a sheet: pick a day, time, court and format, then **slide to confirm** (haptic detents at 25 / 50 / 75%, a heavy thud at the end), followed by a success state with confetti.
6. **Matches → Requests:** swipe a request right to accept or left to decline. Past the threshold the action "arms" with a haptic. A toast confirms and the card moves to *Upcoming*.
7. **Messages:** send a message; the other player shows *typing…* and replies. Quick-reply chips sit above the keyboard.
8. **Profile:** switch System / Light / Dark, or turn haptics off globally.

---

## Motion and interaction approach

Motion here is a **design system, not decoration**. Every animation pulls from shared tokens, so the whole app has one physical "feel".

**1. Physics over durations.** Almost everything is a spring (`src/theme/motion.ts`):

| Token | Used for | Feel |
| --- | --- | --- |
| `snappy` | press feedback, toggles | fast, no visible overshoot |
| `smooth` | sheets, tab puck, layout | settles quickly with a hint of weight |
| `bouncy` | moments of delight (selection, success) | visible overshoot |
| `gentle` | large surfaces, map camera | slow and calm |

Springs can be interrupted mid-flight and keep the finger's velocity, so a flicked sheet continues the flick instead of restarting an animation.

**2. Everything runs on the UI thread.** Gestures (Gesture Handler) and animations (Reanimated worklets) never wait on JavaScript, so a drag tracks the finger 1:1 even while the app is busy.

**3. Haptics have a vocabulary.** Screens never call the haptics API directly. They report *what happened* (`tap`, `select`, `tick`, `snap`, `thud`, `success`, `warning`) and `src/lib/haptics.ts` decides how that feels. Haptics stay consistent, and one setting turns them all off.

**4. Gestures commit deliberately.** Irreversible actions use a gesture with a threshold (slide to confirm, swipe to accept). Crossing the threshold gives feedback *before* release, so the user always knows what letting go will do.

**5. Accessibility is built in.** Every spring respects the OS *Reduce Motion* setting (`ReduceMotion.System`), controls have accessibility roles and labels, and slide-to-confirm also exposes an accessibility action so it works with VoiceOver and TalkBack.

### Interaction inventory

| Pattern | Where | File |
| --- | --- | --- |
| Press-scale with haptic | every tappable surface | `components/ui/pressable-scale.tsx` |
| Multi-detent bottom sheet with velocity projection and rubber-banding | Discover | `components/bottom-sheet.tsx` |
| Modal sheet, drag to dismiss | Request a match | `components/modal-sheet.tsx` |
| Slide to confirm with haptic detents | Request a match | `components/slide-to-confirm.tsx` |
| Swipe to accept / decline | Matches → Requests | `components/swipe-card.tsx` |
| Floating tab bar with a sliding puck and badge pops | global | `components/tab-bar.tsx` |
| Stretchy, parallax, collapsing header | Court detail | `app/court/[id].tsx` |
| Large title that collapses on scroll | Matches, Messages, Profile | `components/large-title.tsx` |
| Discrete slider with haptic ticks | Onboarding | `components/level-slider.tsx` |
| Swipeable map preview card | Discover | `app/(tabs)/index.tsx` |
| Bouncing ball (squash and stretch), radar pulse, confetti | Onboarding | `components/bouncing-ball.tsx`, `components/confetti.tsx` |
| Self-drawing score ring | Player profile | `components/match-ring.tsx` |
| Typing indicator, spring-in message bubbles | Chat | `components/typing-dots.tsx`, `app/chat/[id].tsx` |
| Staggered list entrances and spring layout re-flow | lists | Reanimated layout animations |

---

## Architecture

```
src/
  app/                 Expo Router routes (file-based, like Next.js)
    onboarding.tsx     six-step onboarding
    (tabs)/            Discover · Matches · Messages · Profile
    court/[id].tsx     court detail
    player/[id].tsx    player profile + request flow
    chat/[id].tsx      conversation
  components/          shared UI and interaction components
    ui/                primitives: Text, Button, Chip, Avatar, Segmented…
    map/               native map (Apple / Google) + web preview map
  theme/               design tokens (colour, type, spacing, radius) and motion tokens
  lib/haptics.ts       semantic haptics
  store/               Zustand stores (settings are persisted, app data is in memory)
  data/                domain types + demo data
```

- **Routing:** Expo Router uses the same mental model as Next.js App Router, so the web team can read it straight away, and deep links (`rally://court/c1`) come for free.
- **Navigation:** native stack on iOS and Android (real platform transitions and edge-swipe back), plus a custom tab bar.
- **Theming:** semantic tokens (`background`, `surface`, `foreground`, `muted`, `accent`, `border`…) that mirror a Tailwind / shadcn setup. Light and dark are two token sets, with "follow system" as the default.
- **Web preview:** `court-map.web.tsx` and `device-frame.tsx` exist only for the browser preview. The native builds use the real map and the real device.

### Connecting the real backend

The prototype keeps data in `src/store/app.ts` and `src/data/mock.ts`. To connect the existing Supabase backend:

1. Generate types with `supabase gen types typescript` into a shared package used by both the Next.js app and this app, replacing `src/data/types.ts`.
2. Add `@supabase/supabase-js` with AsyncStorage-backed auth (same project, same Row Level Security, same users).
3. Swap the store actions (`requestMatch`, `acceptMatch`, `sendMessage`…) for optimistic updates followed by Supabase calls.
4. Subscribe to Supabase Realtime for `messages` and `matches`, so web and mobile stay in sync without polling.
5. Send push notifications through Expo Push (`expo-notifications`), triggered from a Supabase database webhook or edge function.

---

## Scripts

| Command | Does |
| --- | --- |
| `npm start` | start the dev server (scan the QR code with Expo Go) |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint, including the React Compiler rules |
| `npm run preview:build` | build the browser preview into `dist/` |

## Standalone demo file

`prototype/Rally-Prototype.html` is a single self-contained file (app code and fonts inlined, no network
needed). Double-click it to open it in any browser. Regenerate it with `npm run preview:build`, which
writes `dist/rally-prototype.html`.
