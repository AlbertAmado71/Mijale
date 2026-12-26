import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Linking, Platform } from 'react-native';
import { createAiConsent } from './aiConsentCore';
import { config } from './config';
import type { Strings } from './i18n';

export const aiConsent = createAiConsent(AsyncStorage);

function ask(t: Strings): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(!!globalThis.confirm?.(`${t.aiTitle}\n\n${t.aiBody}`));
  return new Promise((resolve) => {
    const show = () =>
      Alert.alert(
        t.aiTitle,
        t.aiBody,
        [
          // Reading the policy is not an answer: ask again when they come back.
          { text: t.privacy, onPress: () => void Linking.openURL(config.privacyUrl).catch(() => {}).finally(show) },
          { text: t.notNow, style: 'cancel', onPress: () => resolve(false) },
          { text: t.aiAllow, onPress: () => resolve(true) },
        ],
        { cancelable: false },
      );
    show();
  });
}

/** Ask before content is sent to the AI provider. `again`: ask even if they said no before. */
export async function ensureAiConsent(userId: string | null, t: Strings, again = false): Promise<boolean> {
  return !!userId && aiConsent.ensure(userId, () => ask(t), again);
}
