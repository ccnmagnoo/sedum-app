# ADR 0001 — Stack and SDK version

- Status: accepted (M0)
- Date: 2026-12-11

## Context

SPECS 4.2–4.3 fix the stack and ask to record the stable Expo SDK at the start of M0 and not change it mid-milestone.

## Decision

| Area | Choice (verified 2026-12-11) |
|---|---|
| Expo SDK | **58** (`expo` 58.1.x, `latest` dist-tag on npm; SDK 59 is still `next`) |
| React Native / React | 0.88.2 / 19.3.0 (pinned by the SDK 58 template) |
| Architecture | New Architecture + Hermes (always on); development builds only (`expo-dev-client`), never Expo Go |
| Router | Expo Router 58 with `NativeTabs` from `expo-router/native-tabs` (stable in SDK 58) |
| Local data | `expo-sqlite` 58 + Drizzle ORM 0.45 (`drizzle-orm/expo-sqlite`, `useMigrations`), WAL, migrations generated with `drizzle-kit` (`driver: 'expo'`) |
| i18n | `i18next` 27 + `react-i18next` 18 + `expo-localization` |
| Fonts | `expo-font` + `@expo-google-fonts/fraunces` and `@expo-google-fonts/dm-sans` (SIL OFL 1.1), loaded with `useFonts` holding the splash ≤ 1 s |
| TypeScript | 6.0.x (`strict`, `noUncheckedIndexedAccess`). TS 7 is out but `typescript-eslint` 8 supports `< 6.1` |
| Lint | ESLint 9 (flat config). ESLint 10 is out, but `eslint-plugin-react` (via `eslint-config-expo`) crashes on it |
| Tests | Vitest 5 + `fast-check` 4 (packages), Jest (`jest-expo`) + React Native Testing Library (app) |
| Backend | Cloudflare Workers + Hono 5 (skeleton only until M3) |
| Package manager | pnpm 9 workspaces with `node-linker=hoisted` (most reliable layout for Metro) |

Minimum OS versions are the ones required by SDK 58; confirm them in the SDK 58 changelog when configuring EAS (`docs/adr` update at that time).

## Not decided yet (owner input required)

- **iOS `bundleIdentifier` and Android `package`**: permanent after publishing. Not set in `app.config.ts` until the domain is secured (SPECS 16).
- EAS build profiles live in `apps/mobile/eas.json` (`development`, `preview`, `production`, SPECS 4.10).
  `APP_VARIANT=development|preview` gives throwaway identifiers `com.anonymous.sedum.dev` / `.preview` so test
  builds can be installed. They are **not** the permanent identifiers; `production` stays without one and EAS
  refuses to build it until the owner sets the real identifiers here.

## Consequences

- Upgrade SDK every ~2 versions in its own branch with `npx expo-doctor` (SPECS 4.3).
- Revisit TS 7 / ESLint 10 when `typescript-eslint` and `eslint-plugin-react` support them.
