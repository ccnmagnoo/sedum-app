import type { ExpoConfig } from 'expo/config';
import { APP_NAME } from '../../packages/shared/src/brand.ts';
import { palette } from '../../packages/shared/src/theme/tokens.ts';

// Permanent identifiers (iOS bundleIdentifier / Android package) for production are intentionally NOT set:
// they cannot change after publishing and wait for the owner's domain (CLAUDE.md, SPECS 16).
// Development/preview builds use a throwaway identifier so they can be installed for testing (ADR 0001).
const variant = process.env.APP_VARIANT;
const TEMP_DEV_ID = 'com.anonymous.sedum';
const devId = variant === 'development' ? `${TEMP_DEV_ID}.dev` : variant === 'preview' ? `${TEMP_DEV_ID}.preview` : undefined;
/** EAS project @ccnmagnoo/sedum (public identifier, not a secret). */
const EAS_PROJECT_ID = '4219e2aa-11ca-4d17-95f8-7280ba66f8f7';

const config: ExpoConfig = {
  name: variant === 'development' ? `${APP_NAME} (dev)` : APP_NAME,
  slug: 'sedum',
  scheme: 'sedum',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  backgroundColor: palette.light.bg,
  ios: { supportsTablet: true, ...(devId ? { bundleIdentifier: devId } : {}) },
  android: {
    ...(devId ? { package: devId } : {}),
    adaptiveIcon: {
      backgroundColor: palette.light.bg,
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    'expo-status-bar',
    'expo-localization',
    'expo-sqlite',
    'expo-font',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        resizeMode: 'contain',
        backgroundColor: palette.light.bg,
        dark: { backgroundColor: palette.dark.bg },
      },
    ],
    // Local notifications only (SPECS 10): no push entitlement.
    ['expo-notifications', { color: palette.light.primary, enableRemoteNotifications: false }],
    // Cover photo only: no video, so no microphone. Permission texts are localized via `locales` below.
    [
      'expo-image-picker',
      {
        microphonePermission: false,
        cameraPermission: 'The camera is used to take a photo of your plant. The photo stays on this device.',
        photosPermission: 'Choose a photo of your plant. The photo stays on this device.',
      },
    ],
    'expo-file-system',
    '@react-native-community/datetimepicker',
  ],
  // System permission dialogs in the user's language (SPECS 4.6).
  locales: {
    es: './native-locales/es.json',
    en: './native-locales/en.json',
    'pt-BR': './native-locales/pt-BR.json',
  },
  experiments: { typedRoutes: true },
  extra: { eas: { projectId: EAS_PROJECT_ID } },
};

export default config;
