import { createContext, useContext } from 'react';
import {
  DEFAULT_AI_PROVIDER_ID,
  DEFAULT_GEMINI_MODEL,
  FALLBACK_PROVIDER_CATALOG,
} from '../lib/aiProviderClient';

export const DEFAULT_ACTIVE_PROVIDER_CONFIG = {
  mode: 'default',
  provider: DEFAULT_AI_PROVIDER_ID,
  model: DEFAULT_GEMINI_MODEL,
  apiKey: '',
  keyPreview: '',
  validatedAt: null,
};

export const AiProviderContext = createContext({
  providers: FALLBACK_PROVIDER_CATALOG,
  sharedGeminiConfigured: true,
  catalogLoaded: false,
  activeConfig: DEFAULT_ACTIVE_PROVIDER_CONFIG,
  modalState: { isOpen: false, reason: 'manual', pendingQuery: '' },
  openProviderModal: () => {},
  closeProviderModal: () => {},
  validateCredential: async () => ({ valid: false, message: '' }),
  saveCustomProvider: async () => ({ valid: false, message: '' }),
  disconnectCustomProvider: () => {},
});

export function useAiProvider() {
  return useContext(AiProviderContext);
}
