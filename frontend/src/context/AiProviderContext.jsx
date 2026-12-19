import { useCallback, useEffect, useRef, useState } from 'react';
import Modal from '../components/ui/Modal';
import AiProviderSettingsPanel from '../components/AiProviderSettingsPanel';
import {
  AiProviderContext,
  DEFAULT_ACTIVE_PROVIDER_CONFIG,
} from './useAiProvider';
import {
  FALLBACK_PROVIDER_CATALOG,
  findProviderMeta,
  maskApiKey,
} from '../lib/aiProviderClient';

export function AiProviderProvider({ children }) {
  const [providers, setProviders] = useState(FALLBACK_PROVIDER_CATALOG);
  const [sharedGeminiConfigured, setSharedGeminiConfigured] = useState(true);
  const [catalogLoaded, setCatalogLoaded] = useState(false);

  // Strictly kept in React memory only (never localStorage, sessionStorage, or DB)
  const [activeConfig, setActiveConfig] = useState(DEFAULT_ACTIVE_PROVIDER_CONFIG);

  const [modalState, setModalState] = useState({
    isOpen: false,
    reason: 'manual',
    pendingQuery: '',
    openKey: 0,
  });
  const onActivatedCallbackRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetch('/api/ai-stylist/providers')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.providers) && data.providers.length > 0) {
          setProviders(data.providers);
        }
        setSharedGeminiConfigured(Boolean(data.sharedGeminiConfigured));
        setCatalogLoaded(true);
      })
      .catch(() => {
        if (active) setCatalogLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const openProviderModal = useCallback((options = {}) => {
    onActivatedCallbackRef.current =
      typeof options.onActivated === 'function' ? options.onActivated : null;
    setModalState((prev) => ({
      isOpen: true,
      reason: options.reason === 'quota_fallback' ? 'quota_fallback' : 'manual',
      pendingQuery: String(options.pendingQuery || ''),
      openKey: prev.openKey + 1,
    }));
  }, []);

  const closeProviderModal = useCallback(() => {
    onActivatedCallbackRef.current = null;
    setModalState((prev) => ({ ...prev, isOpen: false, pendingQuery: '' }));
  }, []);

  const validateCredential = useCallback(async ({ provider, model, apiKey }) => {
    try {
      const response = await fetch('/api/ai-stylist/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          model,
          apiKey: String(apiKey || '').trim(),
        }),
      });
      let data = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }
      return {
        valid: Boolean(response.ok && data.valid),
        code: data.code || (response.ok ? 'VALID' : `HTTP_${response.status}`),
        provider: data.provider || provider,
        model: data.model || model,
        message:
          data.message ||
          (response.ok
            ? 'Credentials verified.'
            : 'Credential verification failed. Check your API key and selected model.'),
      };
    } catch {
      return {
        valid: false,
        code: 'NETWORK_ERROR',
        provider,
        model,
        message: 'Could not reach server to validate API credentials.',
      };
    }
  }, []);

  const saveCustomProvider = useCallback(
    async ({ provider, model, apiKey }, options = {}) => {
      const cleanKey = String(apiKey || '').trim();
      const providerMeta = findProviderMeta(providers, provider);
      const chosenModel = model || providerMeta.defaultModel;

      if (!options.skipValidation) {
        const validation = await validateCredential({
          provider: providerMeta.id,
          model: chosenModel,
          apiKey: cleanKey,
        });
        if (!validation.valid) {
          return validation;
        }
      }

      const nextConfig = {
        mode: 'custom',
        provider: providerMeta.id,
        model: chosenModel,
        apiKey: cleanKey,
        keyPreview: maskApiKey(cleanKey),
        validatedAt: Date.now(),
      };
      setActiveConfig(nextConfig);
      return {
        valid: true,
        config: nextConfig,
        message: `${providerMeta.name} (${chosenModel}) activated.`,
      };
    },
    [providers, validateCredential]
  );

  const disconnectCustomProvider = useCallback(() => {
    setActiveConfig(DEFAULT_ACTIVE_PROVIDER_CONFIG);
  }, []);

  const handleModalSuccess = useCallback((savedConfig) => {
    const callback = onActivatedCallbackRef.current;
    onActivatedCallbackRef.current = null;
    setModalState((prev) => ({ ...prev, isOpen: false, pendingQuery: '' }));
    if (callback) {
      callback(savedConfig);
    }
  }, []);

  return (
    <AiProviderContext.Provider
      value={{
        providers,
        sharedGeminiConfigured,
        catalogLoaded,
        activeConfig,
        modalState,
        openProviderModal,
        closeProviderModal,
        validateCredential,
        saveCustomProvider,
        disconnectCustomProvider,
      }}
    >
      {children}
      <Modal
        key={modalState.openKey}
        isOpen={modalState.isOpen}
        onClose={closeProviderModal}
        title="AI Stylist Provider Settings"
        size="lg"
      >
        <AiProviderSettingsPanel
          variant="modal"
          reason={modalState.reason}
          pendingQuery={modalState.pendingQuery}
          onSuccessClose={handleModalSuccess}
        />
      </Modal>
    </AiProviderContext.Provider>
  );
}
