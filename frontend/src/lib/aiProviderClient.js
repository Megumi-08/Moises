export const DEFAULT_AI_PROVIDER_ID = 'gemini';
export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export const FALLBACK_PROVIDER_CATALOG = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    shortName: 'Gemini',
    tagline: 'Google AI Studio · Fast catalog reasoning',
    supportsSharedDefault: true,
    apiKeyUrl: 'https://aistudio.google.com/apikey',
    apiKeyLabel: 'Google AI Studio API Keys',
    keyPlaceholder: 'AIza...',
    defaultModel: 'gemini-3.5-flash-lite',
    models: [
      { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Fast)', tier: 'Default' },
      { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Balanced)', tier: 'Reasoning' },
      { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Flagship)', tier: 'Pro' },
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI (GPT)',
    shortName: 'OpenAI',
    tagline: 'OpenAI Platform · Structured precision',
    supportsSharedDefault: false,
    apiKeyUrl: 'https://platform.openai.com/api-keys',
    apiKeyLabel: 'OpenAI Platform API Keys',
    keyPlaceholder: 'sk-...',
    defaultModel: 'gpt-4o-mini',
    models: [
      { id: 'gpt-4o-mini', label: 'GPT-4o mini (Fast & Efficient)', tier: 'Recommended' },
      { id: 'gpt-4o', label: 'GPT-4o (High Precision)', tier: 'Flagship' },
      { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini', tier: 'Balanced' },
      { id: 'gpt-4.1', label: 'GPT-4.1', tier: 'Pro' },
    ],
  },
  {
    id: 'anthropic',
    name: 'Anthropic (Claude)',
    shortName: 'Claude',
    tagline: 'Anthropic Console · Editorial nuance',
    supportsSharedDefault: false,
    apiKeyUrl: 'https://console.anthropic.com/settings/keys',
    apiKeyLabel: 'Anthropic Console API Keys',
    keyPlaceholder: 'sk-ant-...',
    defaultModel: 'claude-3-5-haiku-latest',
    models: [
      { id: 'claude-3-5-haiku-latest', label: 'Claude 3.5 Haiku (Fast)', tier: 'Recommended' },
      { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4 (Editorial)', tier: 'Flagship' },
      { id: 'claude-3-7-sonnet-latest', label: 'Claude 3.7 Sonnet', tier: 'Balanced' },
    ],
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    shortName: 'OpenRouter',
    tagline: 'Unified Gateway · Multi-model routing',
    supportsSharedDefault: false,
    apiKeyUrl: 'https://openrouter.ai/keys',
    apiKeyLabel: 'OpenRouter API Keys',
    keyPlaceholder: 'sk-or-v1-...',
    defaultModel: 'google/gemini-2.5-flash',
    models: [
      { id: 'google/gemini-2.5-flash', label: 'Google Gemini 2.5 Flash', tier: 'Recommended' },
      { id: 'openai/gpt-4o-mini', label: 'OpenAI GPT-4o mini', tier: 'Fast' },
      { id: 'anthropic/claude-3.5-sonnet', label: 'Anthropic Claude 3.5 Sonnet', tier: 'Editorial' },
      { id: 'meta-llama/llama-3.3-70b-instruct', label: 'Meta Llama 3.3 70B', tier: 'Open Weights' },
    ],
  },
];

export function maskApiKey(rawKey = '') {
  const clean = String(rawKey || '').trim();
  if (!clean) return '';
  if (clean.length <= 8) return '••••••••';
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}

export function findProviderMeta(providers = FALLBACK_PROVIDER_CATALOG, providerId = DEFAULT_AI_PROVIDER_ID) {
  const list = Array.isArray(providers) && providers.length > 0 ? providers : FALLBACK_PROVIDER_CATALOG;
  return (
    list.find((item) => item.id === providerId) ||
    list.find((item) => item.id === DEFAULT_AI_PROVIDER_ID) ||
    list[0]
  );
}

export function formatActiveProviderBadge(activeConfig, providers = FALLBACK_PROVIDER_CATALOG) {
  const meta = findProviderMeta(providers, activeConfig?.provider || DEFAULT_AI_PROVIDER_ID);
  if (!activeConfig || activeConfig.mode !== 'custom' || !activeConfig.apiKey) {
    return {
      shortLabel: 'Gemini · Default',
      compactLabel: 'Gemini',
      detailLabel: 'Moises Shared Gemini',
      isCustom: false,
    };
  }
  const modelMeta = meta?.models?.find((m) => m.id === activeConfig.model);
  const shortModel = modelMeta?.id || activeConfig.model || meta?.defaultModel || '';
  return {
    shortLabel: `${meta.shortName} · ${shortModel}`,
    compactLabel: meta.shortName,
    detailLabel: `${meta.name} (${shortModel})`,
    isCustom: true,
  };
}

export function isQuotaFallbackError({ status = 0, code = '', canOfferFallback = false } = {}) {
  const normalizedCode = String(code || '').toUpperCase();
  if (canOfferFallback) return true;
  if (status === 429 || status === 503) return true;
  return (
    normalizedCode === 'QUOTA_EXCEEDED' ||
    normalizedCode === 'GEMINI_RATE_LIMIT' ||
    normalizedCode === 'MISSING_API_KEY'
  );
}
