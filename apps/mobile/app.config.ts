import type { ExpoConfig } from 'expo/config';
import { APP_NAME } from '../../packages/shared/src/brand.ts';
import { palette } from '../../packages/shared/src/theme/tokens.ts';

// Permanent identifiers (iOS bundleIdentifier / Android package) are intentionally NOT set:
// they cannot change after publishing and wait for the owner's domain (CLAUDE.md, SPECS 16).
const config: ExpoConfig = {
  name: APP_NAME,
  slug: 'sedum',
  scheme: 'sedum',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  backgroundColor: palette.light.bg,
  ios: { supportsTablet: true },
  android: {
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
  ],
  experiments: { typedRoutes: true },
};

export default config;
