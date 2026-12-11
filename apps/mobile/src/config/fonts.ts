import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { Fraunces_500Medium } from '@expo-google-fonts/fraunces/500Medium';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';

/** Keys must match `fontFamily` in @sedum/shared/theme tokens. Licenses: SIL OFL 1.1 (credits.json). */
export const appFonts = {
  Fraunces_500Medium,
  Fraunces_600SemiBold,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
};

/** Keep the splash at most this long while fonts load; then fall back to system fonts (REQ-NFR-09). */
export const FONT_LOAD_TIMEOUT_MS = 1000;
