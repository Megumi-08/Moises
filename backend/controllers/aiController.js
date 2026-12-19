import Product from '../models/Product.js';
import { isDbConnected, mockProducts } from '../mockStore.js';
import { resolveSuggestedProducts } from '../utils/stylistCatalog.js';
import {
  DEFAULT_FOLLOWUPS,
  DEFAULT_PROVIDER_ID,
  buildStylistPromptBundle,
  getProviderDefinition,
  getPublicProviderCatalog,
  invokeStylistProvider,
  mapProviderError,
  redactSecrets,
  validateProviderCredentials,
} from '../utils/aiProviders.js';

const modelCooldownUntil = new Map();

const getSharedGeminiApiKey = () =>
  String(process.env.GEMINI_API_KEYY || process.env.GEMINI_API_KEY || '').trim();

async function loadCatalogProducts() {
  if (isDbConnected()) {
    return Product.find({})
      .select('_id name category price stock ratings numReviews description images createdAt')
      .lean();
  }
  return mockProducts.map((item) => ({
    _id: item._id,
    name: item.name,
    category: item.category,
    price: item.price,
    stock: item.stock,
    ratings: item.ratings || 0,
    numReviews: item.numReviews || 0,
    description: item.description,
    images: item.images || [],
    createdAt: item.createdAt,
  }));
}

export const getAiProviders = async (_req, res) => {
  const sharedGeminiConfigured = Boolean(getSharedGeminiApiKey());
  return res.json(getPublicProviderCatalog({ sharedGeminiConfigured }));
};

export const validateAiProvider = async (req, res) => {
  const provider = String(req.body?.provider || '').trim().toLowerCase();
  const model = String(req.body?.model || '').trim();
  const headerKey = String(req.get('x-provider-api-key') || '').trim();
  const apiKey = String(req.body?.apiKey || headerKey || '').trim();

  try {
    const result = await validateProviderCredentials({ provider, model, apiKey });
    return res.status(result.status).json({
      valid: result.valid,
      code: result.code,
      provider: result.provider,
      providerName: result.providerName || '',
      model: result.model,
      message: result.message,
    });
  } catch (error) {
    const safeMsg = redactSecrets(error?.message || '', [apiKey]);
    console.error('AI Provider Validate Error:', error?.status || '', safeMsg);
    return res.status(502).json({
      valid: false,
      code: 'PROVIDER_UNAVAILABLE',
      provider,
      model,
      message: 'Could not validate credentials right now. Please try again.',
    });
  }
};

export const askAiStylist = async (req, res) => {
  const providerConfig = req.body?.providerConfig || {};
  const requestedProvider = String(
    providerConfig?.provider || DEFAULT_PROVIDER_ID
  )
    .trim()
    .toLowerCase();
  const requestedModel = String(providerConfig?.model || '').trim();
  const headerKey = String(req.get('x-provider-api-key') || '').trim();
  const customApiKey = String(providerConfig?.apiKey || headerKey || '').trim();

  const isCustomKey = Boolean(customApiKey);
  const isSharedDefault = !isCustomKey && requestedProvider === DEFAULT_PROVIDER_ID;
  const resolvedApiKey = isCustomKey
    ? customApiKey
    : isSharedDefault
      ? getSharedGeminiApiKey()
      : '';

  try {
    const rawMessage = req.body?.message;
    const message = typeof rawMessage === 'string' ? rawMessage.trim() : '';
    const history = req.body?.history;

    if (!message) {
      return res.status(400).json({
        error: true,
        code: 'EMPTY_MESSAGE',
        text: 'Please describe what occasion, piece, or skincare goal you would like help styling.',
        suggestedProducts: [],
        followUpPrompts: DEFAULT_FOLLOWUPS,
      });
    }

    const providerDef = getProviderDefinition(requestedProvider);
    if (!providerDef) {
      return res.status(400).json({
        error: true,
        code: 'INVALID_PROVIDER',
        provider: requestedProvider,
        canOfferFallback: false,
        text: 'The selected AI provider is not supported. Choose Google Gemini, OpenAI, Anthropic, or OpenRouter.',
        suggestedProducts: [],
        followUpPrompts: DEFAULT_FOLLOWUPS,
      });
    }

    if (!resolvedApiKey) {
      const missingMapped = mapProviderError(
        { code: 'MISSING_API_KEY' },
        { provider: requestedProvider, isSharedDefault }
      );
      return res.status(missingMapped.status).json({
        error: true,
        code: missingMapped.code,
        provider: missingMapped.provider,
        providerName: missingMapped.providerName,
        canOfferFallback: true,
        usedSharedDefault: isSharedDefault,
        text: missingMapped.text,
        suggestedProducts: [],
        followUpPrompts: DEFAULT_FOLLOWUPS,
      });
    }

    const products = await loadCatalogProducts();
    const { compiledInput, systemInstruction, jsonContractInstruction } =
      buildStylistPromptBundle({
        products,
        message,
        history,
      });

    const appOrigin =
      String(req.get('origin') || '').trim() || 'https://moises.store';

    const outcome = await invokeStylistProvider({
      provider: requestedProvider,
      model: requestedModel || providerDef.defaultModel,
      apiKey: resolvedApiKey,
      isSharedDefault,
      compiledInput,
      systemInstruction,
      jsonContractInstruction,
      cooldownMap: isSharedDefault ? modelCooldownUntil : undefined,
      appOrigin,
    });

    const parsed = outcome.parsed || {};
    const suggestedProducts = resolveSuggestedProducts(parsed.suggestedProductIds, products, 4);
    const followUpPrompts =
      Array.isArray(parsed.followUpPrompts) && parsed.followUpPrompts.length > 0
        ? parsed.followUpPrompts
            .map((item) => String(item || '').trim())
            .filter(Boolean)
            .slice(0, 4)
        : DEFAULT_FOLLOWUPS;

    return res.json({
      error: false,
      provider: outcome.provider,
      providerName: outcome.providerName,
      model: outcome.model,
      usedSharedDefault: isSharedDefault,
      text:
        String(parsed.text || '').trim() ||
        'Here are tailored selections curated from the Moises catalog.',
      suggestedProducts,
      followUpPrompts,
      catalogCount: products.length,
    });
  } catch (error) {
    const safeErrMsg = redactSecrets(error?.message || '', [resolvedApiKey]);
    console.error('AI Stylist Error:', error?.status || '', safeErrMsg);
    const mapped = mapProviderError(error, {
      provider: requestedProvider,
      isSharedDefault,
      secret: resolvedApiKey,
    });
    return res.status(mapped.status).json({
      error: true,
      code: mapped.code,
      provider: mapped.provider,
      providerName: mapped.providerName,
      canOfferFallback: mapped.canOfferFallback,
      usedSharedDefault: isSharedDefault,
      text: mapped.text,
      suggestedProducts: [],
      followUpPrompts: DEFAULT_FOLLOWUPS,
    });
  }
};