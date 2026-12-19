import { GoogleGenAI } from '@google/genai';
import { buildCatalogContext } from './stylistCatalog.js';
import {
  STYLIST_MODELS,
  isFallbackEligibleError,
  markModelCooldown,
  selectAvailableModels,
  shouldRetryTransientError,
} from './stylistPolicy.js';

export const DEFAULT_PROVIDER_ID = 'gemini';

export const DEFAULT_FOLLOWUPS = [
  'Style an evening look under ₹3,000',
  'Pair skincare with a daytime outfit',
  'Suggest festive silhouettes in stock',
  'Show timeless workwear under ₹3,500',
];

export const STYLIST_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    text: {
      type: 'string',
      description: 'Concise editorial Markdown styling response citing exact product names and prices.',
    },
    suggestedProductIds: {
      type: 'array',
      items: { type: 'string' },
      description: '1 to 4 exact catalog _id strings matching the request, or [] for pure greetings.',
    },
    followUpPrompts: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 4 concise follow-up styling prompts (under 50 characters each).',
    },
  },
  required: ['text', 'suggestedProductIds', 'followUpPrompts'],
};

export const AI_PROVIDERS = {
  gemini: {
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
  openai: {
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
  anthropic: {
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
  openrouter: {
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
};

export const PROVIDER_IDS = Object.keys(AI_PROVIDERS);

export function getPublicProviderCatalog({ sharedGeminiConfigured = false } = {}) {
  return {
    defaultProvider: DEFAULT_PROVIDER_ID,
    sharedGeminiConfigured: Boolean(sharedGeminiConfigured),
    providers: PROVIDER_IDS.map((id) => {
      const p = AI_PROVIDERS[id];
      return {
        id: p.id,
        name: p.name,
        shortName: p.shortName,
        tagline: p.tagline,
        supportsSharedDefault: p.supportsSharedDefault,
        apiKeyUrl: p.apiKeyUrl,
        apiKeyLabel: p.apiKeyLabel,
        keyPlaceholder: p.keyPlaceholder,
        defaultModel: p.defaultModel,
        models: p.models.map((m) => ({ ...m })),
      };
    }),
  };
}

export function getProviderDefinition(providerId) {
  const normalized = String(providerId || '').trim().toLowerCase();
  return AI_PROVIDERS[normalized] || null;
}

export function resolveModelForProvider(providerId, requestedModel) {
  const provider = getProviderDefinition(providerId);
  if (!provider) {
    return { valid: false, code: 'INVALID_PROVIDER', model: '' };
  }
  const trimmed = String(requestedModel || '').trim();
  if (!trimmed) {
    return { valid: true, model: provider.defaultModel };
  }
  const match = provider.models.find((m) => m.id === trimmed);
  if (!match) {
    return {
      valid: false,
      code: 'UNSUPPORTED_MODEL',
      model: trimmed,
    };
  }
  return { valid: true, model: match.id };
}

export function redactSecrets(input, extraSecrets = []) {
  let out = String(input || '');
  if (!out) return '';

  for (const secret of extraSecrets) {
    const token = String(secret || '').trim();
    if (token.length >= 6) {
      out = out.split(token).join('[REDACTED_KEY]');
    }
  }

  out = out
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/\bsk-(?:ant-|or-|proj-)?[A-Za-z0-9_-]{8,}\b/g, '[REDACTED_KEY]')
    .replace(/\bAIza[0-9A-Za-z_-]{12,}\b/g, '[REDACTED_KEY]');

  return out;
}

export function sanitizeHistory(history = []) {
  if (!Array.isArray(history)) return [];
  return history
    .filter((msg) => msg && typeof msg.text === 'string' && msg.text.trim())
    .slice(-8)
    .map((msg) => ({
      role: msg.role === 'ai' || msg.role === 'model' ? 'Stylist' : 'Customer',
      text: msg.text.trim().slice(0, 800),
    }));
}

export function parseAiPayload(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return {};

  try {
    return JSON.parse(trimmed);
  } catch {
    const stripped = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    try {
      return JSON.parse(stripped);
    } catch {
      const startIdx = stripped.indexOf('{');
      const endIdx = stripped.lastIndexOf('}');
      if (startIdx !== -1 && endIdx > startIdx) {
        try {
          return JSON.parse(stripped.slice(startIdx, endIdx + 1));
        } catch {
          // Fall through to plain-text envelope
        }
      }
      return {
        text: trimmed,
        suggestedProductIds: [],
        followUpPrompts: DEFAULT_FOLLOWUPS,
      };
    }
  }
}

export function buildStylistPromptBundle({ products, message, history = [] }) {
  const historyTurns = sanitizeHistory(history);
  const priorHistoryText = historyTurns
    .slice(0, -1)
    .map((turn) => `${turn.role}: ${turn.text}`)
    .join('\n');

  const catalogContext = buildCatalogContext(products, message, priorHistoryText);

  const compiledInput = priorHistoryText
    ? `Recent conversation context:\n${priorHistoryText}\n\nLatest customer request:\n${message}`
    : message;

  const systemInstruction = `You are "Moises AI Stylist", the senior fashion & beauty consultant for Moises Shop (${catalogContext.totalCatalogCount} live items, prices in ₹).
Tone: refined, concise, decisive editorial stylist.

TOP CANDIDATE MATCHES (metadata, tags, stock, pricing, summary):
${JSON.stringify(catalogContext.topMatchedDetails)}

FULL CATALOG INDEX (_id | name | category | price | stock):
${catalogContext.fullCatalogIndex.join('\n')}

RULES:
1. Only recommend exact '_id' strings present in the catalog above (prefer stock > 0). Never invent products or prices.
2. When the user asks for outfits, garments, skincare, occasions, colors, or budgets, select 1 to 4 strong matches and briefly explain why each works.
3. For a pure greeting with no shopping intent, respond warmly and return suggestedProductIds: [].
4. Format "text" with crisp paragraphs, **bold product names**, and concise bullet points ("- ...").
5. Provide 3 or 4 short contextual next prompts (< 50 chars each) in followUpPrompts.`;

  const jsonContractInstruction = `${systemInstruction}

OUTPUT CONTRACT (CRITICAL):
Return strictly a single valid JSON object with exact keys:
{
  "text": string,
  "suggestedProductIds": string[],
  "followUpPrompts": string[]
}
Do not wrap in markdown fences or include text outside the JSON object.`;

  return {
    catalogContext,
    compiledInput,
    systemInstruction,
    jsonContractInstruction,
  };
}

export function createProviderError(message, { status = 502, code = 'PROVIDER_UNAVAILABLE', provider = '' } = {}) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  err.provider = provider;
  return err;
}

export function mapProviderError(error, { provider = DEFAULT_PROVIDER_ID, isSharedDefault = false, secret = '' } = {}) {
  const def = getProviderDefinition(provider);
  const providerName = def?.name || 'AI Provider';
  const rawMessage = redactSecrets(error?.message || '', secret ? [secret] : []);
  const statusCode = Number(error?.status || error?.statusCode || 0);
  const explicitCode = String(error?.code || '');

  if (explicitCode === 'MISSING_API_KEY') {
    return {
      status: 503,
      code: 'MISSING_API_KEY',
      provider,
      providerName,
      canOfferFallback: true,
      text: isSharedDefault
        ? 'Moises shared Gemini styling is currently unavailable because no server API key is configured. Connect your own Gemini, OpenAI, Anthropic, or OpenRouter key to continue styling immediately.'
        : `Please enter your ${providerName} API key to continue.`,
    };
  }

  if (explicitCode === 'INVALID_PROVIDER' || explicitCode === 'UNSUPPORTED_MODEL') {
    return {
      status: 400,
      code: explicitCode,
      provider,
      providerName,
      canOfferFallback: false,
      text:
        explicitCode === 'INVALID_PROVIDER'
          ? 'The selected AI provider is not supported. Choose Google Gemini, OpenAI, Anthropic, or OpenRouter.'
          : `The selected model is not supported for ${providerName}. Please select another available model.`,
    };
  }

  if (
    statusCode === 401 ||
    statusCode === 403 ||
    explicitCode === 'INVALID_KEY' ||
    /invalid api key|incorrect api key|authentication|invalid x-api-key|api key not valid|api_key_invalid|unauthorized|permission denied/i.test(
      rawMessage
    )
  ) {
    return {
      status: 401,
      code: 'INVALID_KEY',
      provider,
      providerName,
      canOfferFallback: Boolean(isSharedDefault),
      text: isSharedDefault
        ? 'Moises shared Gemini credentials could not be authenticated right now. You can connect your own preferred AI provider key to keep chatting.'
        : `Your ${providerName} API key appears invalid or lacks permission. Check the key and try again.`,
    };
  }

  if (
    statusCode === 429 ||
    explicitCode === 'QUOTA_EXCEEDED' ||
    /quota|rate limit|resource exhausted|insufficient_quota|credit balance|too many requests|exceeded your current quota/i.test(
      rawMessage
    )
  ) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      provider,
      providerName,
      canOfferFallback: Boolean(isSharedDefault),
      text: isSharedDefault
        ? "Moises' shared Gemini styling quota is temporarily full. Connect your own Gemini, OpenAI, Anthropic, or OpenRouter API key to continue your consultation right where you left off."
        : `Your ${providerName} API key has reached its rate limit or usage quota. Wait a moment, top up credits, or switch to another AI provider.`,
    };
  }

  if (
    statusCode === 404 ||
    (statusCode === 400 && /model|not found|unsupported|does not exist/i.test(rawMessage)) ||
    /model_not_found|does not exist|not supported for/i.test(rawMessage)
  ) {
    return {
      status: 400,
      code: 'UNSUPPORTED_MODEL',
      provider,
      providerName,
      canOfferFallback: false,
      text: `The selected model is unavailable for your ${providerName} key. Choose another model and retry.`,
    };
  }

  return {
    status: statusCode >= 500 && statusCode < 600 ? statusCode : 502,
    code: 'PROVIDER_UNAVAILABLE',
    provider,
    providerName,
    canOfferFallback: Boolean(isSharedDefault),
    text: isSharedDefault
      ? 'Moises styling service is temporarily unreachable. You can retry shortly or connect your own AI provider key to continue.'
      : `Unable to reach ${providerName} right now. Check your selection or switch providers to continue.`,
  };
}

function defaultGeminiClientFactory(apiKey) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function parseErrorResponseBody(response) {
  try {
    const raw = await response.text();
    if (!raw) return '';
    try {
      const json = JSON.parse(raw);
      return (
        json?.error?.message ||
        json?.message ||
        json?.error?.type ||
        raw
      );
    } catch {
      return raw;
    }
  } catch {
    return '';
  }
}

async function runGeminiStylist(
  { apiKey, model, compiledInput, systemInstruction, isSharedDefault, cooldownMap },
  { geminiClientFactory = defaultGeminiClientFactory } = {}
) {
  const ai = geminiClientFactory(apiKey);
  const runInteraction = async ({ candidateModel, thinkingLevel }) =>
    ai.interactions.create(
      {
        model: candidateModel,
        input: compiledInput,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: thinkingLevel,
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: STYLIST_RESPONSE_SCHEMA,
        },
        store: false,
      },
      {
        retries: { strategy: 'none' },
        timeout_ms: 14000,
      }
    );

  if (!isSharedDefault) {
    const thinkingLevel = model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low';
    const interaction = await runInteraction({ candidateModel: model, thinkingLevel });
    return {
      rawText: interaction?.output_text || '',
      usedModel: model,
    };
  }

  const candidateModels = selectAvailableModels(STYLIST_MODELS, cooldownMap);
  let interaction;
  let usedModel = candidateModels[0]?.model || model;
  let lastErr;

  for (let i = 0; i < candidateModels.length; i += 1) {
    const candidate = candidateModels[i];
    const maxAttempts = i === 0 ? 2 : 1;
    let modelSucceeded = false;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      try {
        interaction = await runInteraction({
          candidateModel: candidate.model,
          thinkingLevel: candidate.thinking_level,
        });
        usedModel = candidate.model;
        cooldownMap?.delete(candidate.model);
        modelSucceeded = true;
        break;
      } catch (err) {
        lastErr = err;
        if (cooldownMap) {
          markModelCooldown(cooldownMap, candidate.model, err);
        }
        if (!isFallbackEligibleError(err) && i === 0) {
          throw err;
        }
        if (shouldRetryTransientError(err, attempt, maxAttempts)) {
          await new Promise((resolve) => setTimeout(resolve, 250));
          continue;
        }
        break;
      }
    }

    if (modelSucceeded) {
      break;
    }
  }

  if (!interaction && lastErr) {
    throw lastErr;
  }

  return {
    rawText: interaction?.output_text || '',
    usedModel,
  };
}

async function runOpenAiCompatibleStylist(
  {
    endpoint,
    apiKey,
    model,
    compiledInput,
    jsonContractInstruction,
    extraHeaders = {},
    supportsResponseFormat = true,
    providerId,
  },
  { fetchImpl = fetch } = {}
) {
  const payload = {
    model,
    messages: [
      { role: 'system', content: jsonContractInstruction },
      { role: 'user', content: compiledInput },
    ],
    temperature: 0.65,
    max_tokens: 900,
  };

  if (supportsResponseFormat) {
    payload.response_format = { type: 'json_object' };
  }

  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(18000),
  });

  if (!response.ok) {
    const errMsg = await parseErrorResponseBody(response);
    throw createProviderError(errMsg || `${providerId} request failed`, {
      status: response.status,
      provider: providerId,
    });
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  const rawText = Array.isArray(content)
    ? content.map((part) => part?.text || '').join('\n')
    : String(content || '');

  return {
    rawText,
    usedModel: data?.model || model,
  };
}

async function runAnthropicStylist(
  { apiKey, model, compiledInput, jsonContractInstruction },
  { fetchImpl = fetch } = {}
) {
  const response = await fetchImpl('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 900,
      temperature: 0.65,
      system: jsonContractInstruction,
      messages: [{ role: 'user', content: compiledInput }],
    }),
    signal: AbortSignal.timeout(18000),
  });

  if (!response.ok) {
    const errMsg = await parseErrorResponseBody(response);
    throw createProviderError(errMsg || 'Anthropic request failed', {
      status: response.status,
      provider: 'anthropic',
    });
  }

  const data = await response.json();
  const textBlocks = Array.isArray(data?.content)
    ? data.content.filter((b) => b?.type === 'text').map((b) => b.text || '')
    : [];

  return {
    rawText: textBlocks.join('\n'),
    usedModel: data?.model || model,
  };
}

export async function invokeStylistProvider(
  {
    provider = DEFAULT_PROVIDER_ID,
    model,
    apiKey,
    isSharedDefault = false,
    compiledInput,
    systemInstruction,
    jsonContractInstruction,
    cooldownMap,
    appOrigin = 'https://moises.store',
  },
  deps = {}
) {
  const providerDef = getProviderDefinition(provider);
  if (!providerDef) {
    throw createProviderError('Unsupported provider', {
      status: 400,
      code: 'INVALID_PROVIDER',
      provider,
    });
  }

  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey) {
    throw createProviderError('Missing API key', {
      status: 503,
      code: 'MISSING_API_KEY',
      provider: providerDef.id,
    });
  }

  const resolved = resolveModelForProvider(providerDef.id, model);
  if (!resolved.valid) {
    throw createProviderError('Unsupported model', {
      status: 400,
      code: resolved.code,
      provider: providerDef.id,
    });
  }

  if (providerDef.id === 'gemini') {
    const out = await runGeminiStylist(
      {
        apiKey: cleanKey,
        model: resolved.model,
        compiledInput,
        systemInstruction,
        isSharedDefault,
        cooldownMap,
      },
      deps
    );
    return {
      provider: providerDef.id,
      providerName: providerDef.name,
      model: out.usedModel,
      parsed: parseAiPayload(out.rawText),
    };
  }

  if (providerDef.id === 'openai') {
    const out = await runOpenAiCompatibleStylist(
      {
        endpoint: 'https://api.openai.com/v1/chat/completions',
        apiKey: cleanKey,
        model: resolved.model,
        compiledInput,
        jsonContractInstruction,
        supportsResponseFormat: true,
        providerId: 'openai',
      },
      deps
    );
    return {
      provider: providerDef.id,
      providerName: providerDef.name,
      model: out.usedModel,
      parsed: parseAiPayload(out.rawText),
    };
  }

  if (providerDef.id === 'openrouter') {
    const out = await runOpenAiCompatibleStylist(
      {
        endpoint: 'https://openrouter.ai/api/v1/chat/completions',
        apiKey: cleanKey,
        model: resolved.model,
        compiledInput,
        jsonContractInstruction,
        extraHeaders: {
          'HTTP-Referer': appOrigin,
          'X-Title': 'Moises AI Stylist',
        },
        supportsResponseFormat: false,
        providerId: 'openrouter',
      },
      deps
    );
    return {
      provider: providerDef.id,
      providerName: providerDef.name,
      model: out.usedModel,
      parsed: parseAiPayload(out.rawText),
    };
  }

  const out = await runAnthropicStylist(
    {
      apiKey: cleanKey,
      model: resolved.model,
      compiledInput,
      jsonContractInstruction,
    },
    deps
  );
  return {
    provider: providerDef.id,
    providerName: providerDef.name,
    model: out.usedModel,
    parsed: parseAiPayload(out.rawText),
  };
}

export async function validateProviderCredentials(
  { provider, model, apiKey },
  { fetchImpl = fetch, geminiClientFactory = defaultGeminiClientFactory } = {}
) {
  const providerDef = getProviderDefinition(provider);
  if (!providerDef) {
    return {
      valid: false,
      status: 400,
      code: 'INVALID_PROVIDER',
      provider: String(provider || ''),
      model: '',
      message: 'Please select a supported AI provider.',
    };
  }

  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey || cleanKey.length < 10) {
    return {
      valid: false,
      status: 400,
      code: 'INVALID_KEY',
      provider: providerDef.id,
      model: '',
      message: `Please enter a valid ${providerDef.name} API key.`,
    };
  }

  const resolved = resolveModelForProvider(providerDef.id, model);
  if (!resolved.valid) {
    return {
      valid: false,
      status: 400,
      code: resolved.code,
      provider: providerDef.id,
      model: resolved.model,
      message: `The model "${resolved.model}" is not supported for ${providerDef.name}.`,
    };
  }

  try {
    if (providerDef.id === 'gemini') {
      const ai = geminiClientFactory(cleanKey);
      const thinkingLevel = resolved.model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low';
      await ai.interactions.create(
        {
          model: resolved.model,
          input: 'Reply with OK.',
          generation_config: { thinking_level: thinkingLevel },
          store: false,
        },
        {
          retries: { strategy: 'none' },
          timeout_ms: 10000,
        }
      );
    } else if (providerDef.id === 'openai') {
      const res = await fetchImpl(
        `https://api.openai.com/v1/models/${encodeURIComponent(resolved.model)}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${cleanKey}` },
          signal: AbortSignal.timeout(10000),
        }
      );
      if (!res.ok) {
        const msg = await parseErrorResponseBody(res);
        throw createProviderError(msg || 'OpenAI validation failed', {
          status: res.status,
          provider: 'openai',
        });
      }
    } else if (providerDef.id === 'anthropic') {
      const res = await fetchImpl('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': cleanKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: resolved.model,
          max_tokens: 8,
          messages: [{ role: 'user', content: 'Reply OK.' }],
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        const msg = await parseErrorResponseBody(res);
        throw createProviderError(msg || 'Anthropic validation failed', {
          status: res.status,
          provider: 'anthropic',
        });
      }
    } else if (providerDef.id === 'openrouter') {
      const res = await fetchImpl('https://openrouter.ai/api/v1/auth/key', {
        method: 'GET',
        headers: { Authorization: `Bearer ${cleanKey}` },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        const msg = await parseErrorResponseBody(res);
        throw createProviderError(msg || 'OpenRouter validation failed', {
          status: res.status,
          provider: 'openrouter',
        });
      }
    }

    return {
      valid: true,
      status: 200,
      code: 'VALID',
      provider: providerDef.id,
      providerName: providerDef.name,
      model: resolved.model,
      message: `${providerDef.name} (${resolved.model}) verified and ready for styling.`,
    };
  } catch (err) {
    const mapped = mapProviderError(err, {
      provider: providerDef.id,
      isSharedDefault: false,
      secret: cleanKey,
    });
    return {
      valid: false,
      status: mapped.status,
      code: mapped.code,
      provider: providerDef.id,
      providerName: providerDef.name,
      model: resolved.model,
      message: mapped.text,
    };
  }
}
