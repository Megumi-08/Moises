import { useId, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Unplug,
} from 'lucide-react';
import { Button } from './ui';
import { useAiProvider } from '../context/useAiProvider';
import { findProviderMeta } from '../lib/aiProviderClient';

function AiProviderSettingsPanel({
  variant = 'modal',
  reason = 'manual',
  pendingQuery = '',
  onSuccessClose,
}) {
  const {
    providers,
    sharedGeminiConfigured,
    activeConfig,
    validateCredential,
    saveCustomProvider,
    disconnectCustomProvider,
  } = useAiProvider();

  const isCustomActive = activeConfig.mode === 'custom' && Boolean(activeConfig.apiKey);
  const initialProvider = isCustomActive ? activeConfig.provider : 'gemini';
  const initialProviderMeta = findProviderMeta(providers, initialProvider);
  const initialModel =
    isCustomActive && activeConfig.model
      ? activeConfig.model
      : initialProviderMeta?.defaultModel || 'gemini-3.5-flash-lite';

  const activeSyncSig = `${activeConfig.mode}:${activeConfig.provider}:${activeConfig.model}:${activeConfig.validatedAt || 0}`;
  const [prevActiveSig, setPrevActiveSig] = useState(activeSyncSig);
  const [selectedProvider, setSelectedProvider] = useState(initialProvider);
  const [selectedModel, setSelectedModel] = useState(initialModel);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [isReplacingKey, setIsReplacingKey] = useState(!isCustomActive);
  const [showKey, setShowKey] = useState(false);

  const [validating, setValidating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [validatedSignature, setValidatedSignature] = useState('');

  const keyInputRef = useRef(null);
  const modelSelectId = useId();
  const keyFieldId = useId();

  const currentProviderMeta = findProviderMeta(providers, selectedProvider);
  const availableModels = Array.isArray(currentProviderMeta?.models)
    ? currentProviderMeta.models
    : [];

  if (prevActiveSig !== activeSyncSig) {
    setPrevActiveSig(activeSyncSig);
    if (isCustomActive) {
      setSelectedProvider(activeConfig.provider);
      setSelectedModel(activeConfig.model);
      setIsReplacingKey(false);
    }
  }

  const currentSignature = `${selectedProvider}::${selectedModel}::${apiKeyInput.trim()}`;
  const isCurrentInputValidated = Boolean(
    apiKeyInput.trim() && validatedSignature && validatedSignature === currentSignature
  );

  const handleSelectProvider = (nextProviderId) => {
    const nextMeta = findProviderMeta(providers, nextProviderId);
    setSelectedProvider(nextProviderId);
    const sameAsActiveProvider = isCustomActive && activeConfig.provider === nextProviderId;
    setSelectedModel(
      sameAsActiveProvider
        ? activeConfig.model
        : nextMeta?.defaultModel || nextMeta?.models?.[0]?.id || ''
    );
    setIsReplacingKey(!sameAsActiveProvider);
    setApiKeyInput('');
    setValidatedSignature('');
    setFeedback(null);
    setShowKey(false);
  };

  const handleModelChange = (e) => {
    setSelectedModel(e.target.value);
    setValidatedSignature('');
    setFeedback(null);
  };

  const handleStartReplace = () => {
    setIsReplacingKey(true);
    setApiKeyInput('');
    setValidatedSignature('');
    setFeedback(null);
    setShowKey(false);
    requestAnimationFrame(() => {
      keyInputRef.current?.focus();
    });
  };

  const handleValidate = async () => {
    const keyToCheck =
      !isReplacingKey && isCustomActive && selectedProvider === activeConfig.provider
        ? activeConfig.apiKey
        : apiKeyInput.trim();

    if (!keyToCheck) {
      setFeedback({
        tone: 'error',
        message: `Enter your ${currentProviderMeta.name} API key first to validate credentials.`,
      });
      keyInputRef.current?.focus();
      return;
    }

    setValidating(true);
    setFeedback(null);
    const result = await validateCredential({
      provider: selectedProvider,
      model: selectedModel,
      apiKey: keyToCheck,
    });
    setValidating(false);

    if (result.valid) {
      const sig = `${selectedProvider}::${result.model || selectedModel}::${keyToCheck}`;
      setValidatedSignature(sig);
      setFeedback({
        tone: 'success',
        message: result.message || `${currentProviderMeta.name} credentials verified.`,
      });
    } else {
      setValidatedSignature('');
      setFeedback({
        tone: 'error',
        message: result.message || 'Credential check failed. Verify your API key and model.',
      });
    }
  };

  const handleSaveAndActivate = async (e) => {
    e.preventDefault();
    const usingExistingKey =
      !isReplacingKey && isCustomActive && selectedProvider === activeConfig.provider;
    const keyToSave = usingExistingKey ? activeConfig.apiKey : apiKeyInput.trim();

    if (!keyToSave) {
      setFeedback({
        tone: 'error',
        message: `Please enter your ${currentProviderMeta.name} API key before saving.`,
      });
      setIsReplacingKey(true);
      keyInputRef.current?.focus();
      return;
    }

    const skipValidation =
      validatedSignature === `${selectedProvider}::${selectedModel}::${keyToSave}`;

    setSaving(true);
    setFeedback(null);
    const result = await saveCustomProvider(
      {
        provider: selectedProvider,
        model: selectedModel,
        apiKey: keyToSave,
      },
      { skipValidation }
    );
    setSaving(false);

    if (!result.valid) {
      setFeedback({
        tone: 'error',
        message: result.message || 'Could not activate these credentials.',
      });
      return;
    }

    setApiKeyInput('');
    setIsReplacingKey(false);
    setValidatedSignature('');
    setShowKey(false);
    setFeedback({
      tone: 'success',
      message: pendingQuery
        ? `${currentProviderMeta.name} connected. Continuing your consultation now.`
        : `${currentProviderMeta.name} (${selectedModel}) is now active for Moises AI Stylist.`,
    });

    if (onSuccessClose) {
      onSuccessClose(result.config);
    }
  };

  const handleDisconnect = () => {
    disconnectCustomProvider();
    setSelectedProvider('gemini');
    setSelectedModel('gemini-3.5-flash-lite');
    setApiKeyInput('');
    setIsReplacingKey(true);
    setValidatedSignature('');
    setShowKey(false);
    setFeedback({
      tone: 'info',
      message: 'Disconnected custom API key. Reverted to Moises shared Gemini default.',
    });
  };

  const activeMeta = findProviderMeta(providers, activeConfig.provider);

  return (
    <div className={`moises-ai-config moises-ai-config--${variant}`}>
      {reason === 'quota_fallback' && (
        <div className="moises-ai-config__notice is-warning" role="status">
          <AlertCircle size={18} strokeWidth={1.85} aria-hidden="true" />
          <div>
            <strong>Moises Shared Gemini Quota Reached</strong>
            <p>
              Connect your own Gemini, OpenAI, Anthropic, or OpenRouter key below. Your chat
              history is preserved
              {pendingQuery ? ` and "${pendingQuery}" will continue automatically once connected.` : '.'}
            </p>
          </div>
        </div>
      )}

      {/* Current Active Connection Card */}
      <div className={`moises-ai-config__status ${isCustomActive ? 'is-custom' : 'is-default'}`}>
        <div className="moises-ai-config__status-copy">
          <span className="moises-ai-config__status-eyebrow">
            {isCustomActive ? (
              <>
                <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" />
                <span>Custom Provider Connected</span>
              </>
            ) : (
              <>
                <Sparkles size={14} strokeWidth={1.9} aria-hidden="true" />
                <span>Moises Default Service</span>
              </>
            )}
          </span>
          <div className="moises-ai-config__status-main">
            <strong>
              {isCustomActive
                ? `${activeMeta.name} · ${activeConfig.model}`
                : 'Google Gemini · Moises Shared Key'}
            </strong>
            <span className="moises-ai-config__status-sub">
              {isCustomActive
                ? `Active key ${activeConfig.keyPreview || '••••'} (in session memory)`
                : sharedGeminiConfigured
                  ? 'Active by default — switch to your own provider anytime below.'
                  : 'Shared key currently unavailable — connect any provider below to chat.'}
            </span>
          </div>
        </div>

        {isCustomActive && (
          <div className="moises-ai-config__status-actions">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw size={13} />}
              onClick={handleStartReplace}
            >
              Replace Key
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Unplug size={13} />}
              onClick={handleDisconnect}
              className="moises-ai-config__disconnect-btn"
            >
              Disconnect
            </Button>
          </div>
        )}
      </div>

      {/* Configuration Form */}
      <form onSubmit={handleSaveAndActivate} className="moises-ai-config__form" noValidate>
        <div className="moises-ai-config__section">
          <span className="moises-ai-config__label">1. Select AI Provider</span>
          <div
            className="moises-ai-config__provider-grid"
            role="radiogroup"
            aria-label="Supported AI providers"
          >
            {providers.map((prov) => {
              const isSelected = selectedProvider === prov.id;
              const isConnectedCard = isCustomActive && activeConfig.provider === prov.id;
              return (
                <button
                  key={prov.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectProvider(prov.id)}
                  className={`moises-ai-provider-card ${isSelected ? 'is-selected' : ''} ${
                    isConnectedCard ? 'is-connected' : ''
                  }`}
                >
                  <div className="moises-ai-provider-card__head">
                    <strong>{prov.name}</strong>
                    {isConnectedCard ? (
                      <span className="moises-ai-provider-card__tag is-active">Active</span>
                    ) : prov.supportsSharedDefault ? (
                      <span className="moises-ai-provider-card__tag">Default</span>
                    ) : null}
                  </div>
                  <span className="moises-ai-provider-card__tagline">{prov.tagline}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="moises-ai-config__fields">
          <div className="ds-field">
            <label htmlFor={modelSelectId} className="ds-field__label">
              2. Select Model ({currentProviderMeta.shortName})
            </label>
            <select
              id={modelSelectId}
              value={selectedModel}
              onChange={handleModelChange}
              className="ds-input"
            >
              {availableModels.map((modelItem) => (
                <option key={modelItem.id} value={modelItem.id}>
                  {modelItem.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ds-field">
            <div className="moises-ai-config__key-label-row">
              <label htmlFor={keyFieldId} className="ds-field__label">
                3. {currentProviderMeta.name} API Key
              </label>
              <a
                href={currentProviderMeta.apiKeyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="moises-ai-config__key-link"
              >
                <span>Get API key</span>
                <ExternalLink size={12} strokeWidth={1.9} aria-hidden="true" />
              </a>
            </div>

            {!isReplacingKey && isCustomActive && selectedProvider === activeConfig.provider ? (
              <div className="moises-ai-config__saved-key-box">
                <div className="moises-ai-config__saved-key-meta">
                  <KeyRound size={15} strokeWidth={1.8} aria-hidden="true" />
                  <span className="tabular-nums">
                    Using connected key <strong>{activeConfig.keyPreview}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleStartReplace}
                  className="moises-ai-config__inline-link"
                >
                  Enter different key
                </button>
              </div>
            ) : (
              <div className="ds-field__control">
                <input
                  ref={keyInputRef}
                  id={keyFieldId}
                  type={showKey ? 'text' : 'password'}
                  value={apiKeyInput}
                  onChange={(e) => {
                    setApiKeyInput(e.target.value);
                    setValidatedSignature('');
                    setFeedback(null);
                  }}
                  placeholder={currentProviderMeta.keyPlaceholder || 'Paste your API key...'}
                  autoComplete="off"
                  spellCheck={false}
                  className="ds-input has-right-icon"
                />
                <span className="ds-field__icon ds-field__icon--right">
                  <button
                    type="button"
                    onClick={() => setShowKey((prev) => !prev)}
                    className="moises-account-eye-btn"
                    aria-label={showKey ? 'Hide API key' : 'Show API key'}
                    aria-pressed={showKey}
                  >
                    {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </span>
              </div>
            )}
          </div>
        </div>

        {feedback && (
          <div
            className={`moises-ai-config__feedback ${
              feedback.tone === 'error'
                ? 'is-error'
                : feedback.tone === 'success'
                  ? 'is-success'
                  : 'is-info'
            }`}
            role={feedback.tone === 'error' ? 'alert' : 'status'}
          >
            {feedback.tone === 'error' ? (
              <AlertCircle size={16} strokeWidth={1.85} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={16} strokeWidth={1.85} aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <div className="moises-ai-config__actions">
          <Button
            type="button"
            variant="outline"
            size="md"
            loading={validating}
            disabled={saving}
            onClick={handleValidate}
          >
            {isCurrentInputValidated ? 'Credentials Verified' : 'Validate Credentials'}
          </Button>

          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={saving}
            disabled={validating}
          >
            {pendingQuery ? 'Save & Continue Chat' : 'Save & Activate'}
          </Button>
        </div>

        <p className="moises-ai-config__security-note">
          <ShieldCheck size={14} strokeWidth={1.8} aria-hidden="true" />
          <span>
            Session-memory only: your API key is never written to browser storage or database and is
            cleared on disconnect or page reload.
          </span>
        </p>
      </form>
    </div>
  );
}

export default AiProviderSettingsPanel;
