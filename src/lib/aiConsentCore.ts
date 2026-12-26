// Permission to send content to the AI provider (App Store guideline 5.1.2(i)). No React Native imports, so it can be tested.

export type AiChoice = 'yes' | 'no' | null;

export interface AiConsentStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

/** Raise the version if the provider or the kind of data sent changes, so everyone is asked again. */
const key = (userId: string) => `mijale.aiConsent.v1.${userId}`;

export function createAiConsent(storage: AiConsentStorage) {
  const get = async (userId: string): Promise<AiChoice> => {
    const v = await storage.getItem(key(userId)).catch(() => null);
    return v === 'yes' || v === 'no' ? v : null;
  };
  const set = (userId: string, allowed: boolean) => storage.setItem(key(userId), allowed ? 'yes' : 'no');

  return {
    get,
    set,
    /**
     * True if content may be sent. Asks when the user hasn't answered yet, and also after an earlier "no" when
     * `again` is set (the user tapped an AI feature themselves, instead of just saving).
     */
    async ensure(userId: string, ask: () => Promise<boolean>, again = false): Promise<boolean> {
      const choice = await get(userId);
      if (choice === 'yes') return true;
      if (choice === 'no' && !again) return false;
      const allowed = await ask();
      await set(userId, allowed);
      return allowed;
    },
  };
}
