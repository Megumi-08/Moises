import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from '../lib/notify';
import {
  Sparkles,
  User,
  RefreshCw,
  ShoppingBag,
  Eye,
  AlertCircle,
  RotateCcw,
  ArrowDown,
  Maximize2,
  X,
  SlidersHorizontal,
  KeyRound,
} from 'lucide-react';
import { addToCart } from '../redux/cartSlice';
import { formatIndianRupee, parseStylistBlocks } from '../lib/stylistFormatting';
import {
  formatActiveProviderBadge,
  isQuotaFallbackError,
} from '../lib/aiProviderClient';
import { useAiProvider } from '../context/useAiProvider';
import InfinitySendButton from './InfinitySendButton';
import { StylistAiLoader } from './ui';

const WELCOME_MESSAGE = {
  role: 'ai',
  text: 'Welcome to **Moises Styling Consulting**. Tell me the occasion, silhouette, colour palette, or skincare goal you have in mind, and I will curate tailored picks directly from our live catalog.\n\n*What kind of look are we crafting today?*',
  suggestedProducts: [],
  followUpPrompts: [
    'Recommend a glowing skincare routine',
    'What is the best dress for a summer date?',
    'Suggest a sharp office outfit under ₹3,000',
    'Curate a statement evening saree look',
  ],
};

const FALLBACK_STARTERS = [
  'Recommend a glowing skincare routine',
  'Best dress for a summer date?',
  'Trendy streetwear outfit ideas',
  'Office tailoring under ₹3,500',
];

function renderInlineTokens(tokens) {
  return tokens.map((token, idx) => {
    if (token.type === 'bold') {
      return <strong key={idx}>{token.value}</strong>;
    }
    if (token.type === 'italic') {
      return <em key={idx}>{token.value}</em>;
    }
    return <span key={idx}>{token.value}</span>;
  });
}

function FormattedStylistText({ text }) {
  const blocks = parseStylistBlocks(text);

  return (
    <div className="moises-stylist-prose">
      {blocks.map((block, bIdx) => {
        if (block.type === 'heading') {
          return (
            <h4 key={bIdx} className="moises-stylist-prose__heading">
              {renderInlineTokens(block.tokens)}
            </h4>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={bIdx} className="moises-stylist-prose__list">
              {block.items.map((itemTokens, iIdx) => (
                <li key={iIdx}>{renderInlineTokens(itemTokens)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={bIdx} className="moises-stylist-prose__list moises-stylist-prose__list--ordered">
              {block.items.map((itemTokens, iIdx) => (
                <li key={iIdx}>{renderInlineTokens(itemTokens)}</li>
              ))}
            </ol>
          );
        }
        return (
          <p key={bIdx} className="moises-stylist-prose__p">
            {block.lines.map((lineTokens, lIdx) => (
              <span key={lIdx}>
                {lIdx > 0 && <br />}
                {renderInlineTokens(lineTokens)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function StylistProductCard({ product, onAddToBag, onNavigateProduct }) {
  const [imgError, setImgError] = useState(false);
  const imageSrc = Array.isArray(product.images) && product.images.length > 0 ? product.images[0] : '';
  const stockCount = Number(product.stock ?? 0);
  const inStock = stockCount > 0;

  return (
    <article className="moises-stylist-card">
      <button
        type="button"
        onClick={() => onNavigateProduct(product._id)}
        className="moises-stylist-card__media"
        aria-label={`View ${product.name}`}
      >
        {imageSrc && !imgError ? (
          <img
            src={imageSrc}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgError(true)}
            className="moises-stylist-card__img"
          />
        ) : (
          <div className="moises-stylist-card__placeholder">
            <span>{product.category || 'Moises'}</span>
          </div>
        )}
      </button>

      <div className="moises-stylist-card__body">
        <div className="moises-stylist-card__meta">
          <span>{product.category || 'Collection'}</span>
          <span aria-hidden="true">·</span>
          <span className={inStock ? 'is-in-stock' : 'is-out-stock'}>
            {inStock ? 'In Stock' : 'Sold Out'}
          </span>
        </div>

        <h4 className="moises-stylist-card__title" title={product.name}>
          {product.name}
        </h4>

        <div className="moises-stylist-card__price tabular-nums">
          {formatIndianRupee(product.price)}
        </div>

        <div className="moises-stylist-card__actions">
          <button
            type="button"
            onClick={() => onNavigateProduct(product._id)}
            className="ds-btn ds-btn--secondary ds-btn--sm moises-stylist-card__btn"
          >
            <Eye size={13} strokeWidth={1.75} aria-hidden="true" />
            <span>View</span>
          </button>
          <button
            type="button"
            disabled={!inStock}
            onClick={() => onAddToBag(product)}
            className="ds-btn ds-btn--primary ds-btn--sm moises-stylist-card__btn"
          >
            <ShoppingBag size={13} strokeWidth={1.75} aria-hidden="true" />
            <span>{inStock ? 'Add' : 'Waitlist'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

function StylistChatCore({
  mode = 'page',
  externalPromptRequest = null,
  onRecommendationsChange,
  onCloseWidget,
  onExpandToPage,
}) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { providers, activeConfig, openProviderModal } = useAiProvider();

  const { userInfo } = useSelector((state) => state.auth);
  const storageKey = `moises_ai_chat_${userInfo ? userInfo._id : 'guest'}`;

  const getInitialMessages = useCallback((key) => {
    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        const { timestamp, savedMessages } = JSON.parse(saved);
        const twentyFourHours = 24 * 60 * 60 * 1000;
        if (
          Array.isArray(savedMessages) &&
          savedMessages.length > 0 &&
          Date.now() - Number(timestamp || 0) < twentyFourHours
        ) {
          return savedMessages;
        }
      }
    } catch {
      // Ignore corrupt local storage entries
    }
    return [WELCOME_MESSAGE];
  }, []);

  const [messages, setMessages] = useState(() => getInitialMessages(storageKey));
  const [prevStorageKey, setPrevStorageKey] = useState(storageKey);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastQuery, setLastQuery] = useState('');
  const [flightTriggerKey, setFlightTriggerKey] = useState(0);
  const [isScrolledUp, setIsScrolledUp] = useState(false);

  const chatScrollRef = useRef(null);
  const inputRef = useRef(null);
  const lastExternalIdRef = useRef(null);
  const isScrolledUpRef = useRef(false);

  if (prevStorageKey !== storageKey) {
    setPrevStorageKey(storageKey);
    setMessages(getInitialMessages(storageKey));
  }

  useEffect(() => {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          timestamp: Date.now(),
          savedMessages: messages,
        })
      );
    } catch {
      // Non-fatal if storage quota exceeded
    }

    if (onRecommendationsChange) {
      const seen = new Set();
      const collected = [];
      for (let i = messages.length - 1; i >= 0; i -= 1) {
        const list = messages[i]?.suggestedProducts;
        if (Array.isArray(list)) {
          for (const item of list) {
            if (item?._id && !seen.has(item._id)) {
              seen.add(item._id);
              collected.push(item);
            }
          }
        }
      }
      onRecommendationsChange(collected.slice(0, 6));
    }
  }, [messages, storageKey, onRecommendationsChange]);

  const scrollToLatest = useCallback((behavior = 'smooth') => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    isScrolledUpRef.current = false;
    setIsScrolledUp(false);
  }, []);

  useEffect(() => {
    if (!isScrolledUpRef.current || loading) {
      scrollToLatest('smooth');
    }
  }, [messages, loading, scrollToLatest]);

  const handleViewportScroll = () => {
    const el = chatScrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const scrolledUp = distanceFromBottom > 120;
    isScrolledUpRef.current = scrolledUp;
    setIsScrolledUp(scrolledUp);
  };

  const handleReset = () => {
    const fresh = [WELCOME_MESSAGE];
    setMessages(fresh);
    setLastQuery('');
    setInput('');
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ timestamp: Date.now(), savedMessages: fresh })
      );
    } catch {
      // Ignore storage failure
    }
    scrollToLatest('auto');
  };

  const handleSend = useCallback(
    async (queryText, options = {}) => {
      const textToSend = String(queryText ?? input).trim();
      if (!textToSend || loading) return;

      if (!options.skipFlight) {
        setFlightTriggerKey((prev) => prev + 1);
      }

      const effectiveConfig = options.overrideConfig || activeConfig;
      const reuseUserMessage = Boolean(options.reuseUserMessage);

      const newUserMsg = { role: 'user', text: textToSend };
      const cleanedHistory = messages.filter((m) => !m.isError);
      const lastCleanMsg = cleanedHistory[cleanedHistory.length - 1];
      const shouldAppendUserMsg =
        !reuseUserMessage ||
        !lastCleanMsg ||
        lastCleanMsg.role !== 'user' ||
        lastCleanMsg.text !== textToSend;

      const contextHistory = (
        shouldAppendUserMsg ? [...cleanedHistory, newUserMsg] : cleanedHistory
      ).slice(-8);

      setLastQuery(textToSend);
      setMessages((prev) => {
        const base = reuseUserMessage
          ? prev.filter(
              (m, idx) => !(idx === prev.length - 1 && m.isError)
            )
          : prev;
        return shouldAppendUserMsg ? [...base, newUserMsg] : base;
      });

      if (queryText === undefined) {
        setInput('');
      }
      setLoading(true);

      const providerPayload =
        effectiveConfig?.mode === 'custom' && effectiveConfig?.apiKey
          ? {
              provider: effectiveConfig.provider,
              model: effectiveConfig.model,
              apiKey: effectiveConfig.apiKey,
            }
          : {
              provider: 'gemini',
              model: 'gemini-3.5-flash-lite',
            };

      try {
        const response = await fetch('/api/ai-stylist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: textToSend,
            history: contextHistory.map(({ role, text }) => ({ role, text })),
            providerConfig: providerPayload,
          }),
        });

        let data = {};
        try {
          data = await response.json();
        } catch {
          data = {};
        }

        if (!response.ok || data.error) {
          const canOfferFallback = isQuotaFallbackError({
            status: response.status,
            code: data.code,
            canOfferFallback: data.canOfferFallback,
          });
          setMessages((prev) => [
            ...prev,
            {
              role: 'ai',
              isError: true,
              errorCode: data.code || `HTTP_${response.status}`,
              canOfferFallback,
              failedQuery: textToSend,
              text:
                data.text ||
                'Unable to complete this styling request right now. Please try again in a moment.',
              suggestedProducts: [],
              followUpPrompts: data.followUpPrompts || FALLBACK_STARTERS,
            },
          ]);
          return;
        }

        const providerLabel = data.providerName
          ? `${data.providerName}${data.model ? ` · ${data.model}` : ''}`
          : '';

        setMessages((prev) => [
          ...prev,
          {
            role: 'ai',
            isError: false,
            providerLabel,
            text: data.text,
            suggestedProducts: Array.isArray(data.suggestedProducts) ? data.suggestedProducts : [],
            followUpPrompts: Array.isArray(data.followUpPrompts) ? data.followUpPrompts : [],
          },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            role: 'ai',
            isError: true,
            errorCode: 'NETWORK_ERROR',
            canOfferFallback: false,
            failedQuery: textToSend,
            text: 'Could not reach the styling server. Check your connection and try again.',
            suggestedProducts: [],
            followUpPrompts: FALLBACK_STARTERS,
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [input, loading, messages, activeConfig]
  );

  useEffect(() => {
    if (
      externalPromptRequest &&
      externalPromptRequest.id &&
      externalPromptRequest.id !== lastExternalIdRef.current
    ) {
      lastExternalIdRef.current = externalPromptRequest.id;
      void handleSend(externalPromptRequest.text);
    }
  }, [externalPromptRequest, handleSend]);

  const handleAddToBag = (product) => {
    const defaultSize = product.category === 'fashion' ? 'M' : 'Standard';
    dispatch(addToCart({ ...product, cartQuantity: 1, size: defaultSize }));
    toast.success(`${product.name} added to your bag.`);
  };

  const handleNavigateProduct = (productId) => {
    if (onCloseWidget) onCloseWidget();
    navigate(`/product/${productId}`);
  };

  const openFallbackSetup = (queryToResume) => {
    openProviderModal({
      reason: 'quota_fallback',
      pendingQuery: queryToResume,
      onActivated: (savedConfig) => {
        if (queryToResume) {
          void handleSend(queryToResume, {
            overrideConfig: savedConfig,
            reuseUserMessage: true,
            skipFlight: true,
          });
        }
      },
    });
  };

  const providerBadge = formatActiveProviderBadge(activeConfig, providers);

  // Show contextual prompts from the latest assistant turn
  const latestAiMsg = [...messages].reverse().find((m) => m.role === 'ai');
  const activePrompts =
    latestAiMsg?.followUpPrompts && latestAiMsg.followUpPrompts.length > 0
      ? latestAiMsg.followUpPrompts
      : FALLBACK_STARTERS;

  return (
    <div className={`moises-stylist-chat moises-stylist-chat--${mode}`}>
      {/* Header Bar */}
      <header className="moises-stylist-chat__header">
        <div className="moises-stylist-chat__identity">
          <div className="moises-stylist-chat__mark" aria-hidden="true">
            <Sparkles size={17} strokeWidth={1.75} />
          </div>
          <div className="moises-stylist-chat__titles">
            <h2>Moises AI Stylist</h2>
            <p>Catalog-Grounded Fashion &amp; Beauty Consultant</p>
          </div>
        </div>

        <div className="moises-stylist-chat__header-actions">
          <button
            type="button"
            onClick={() => openProviderModal({ reason: 'manual' })}
            className={`moises-stylist-chat__provider-btn ${providerBadge.isCustom ? 'is-custom' : ''}`}
            aria-label={`AI provider settings: ${providerBadge.detailLabel}`}
            title={`AI Provider: ${providerBadge.detailLabel}`}
          >
            <SlidersHorizontal size={14} strokeWidth={1.8} aria-hidden="true" />
            <span className="moises-stylist-chat__provider-label-full">
              {providerBadge.shortLabel}
            </span>
            <span className="moises-stylist-chat__provider-label-compact">
              {providerBadge.compactLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="moises-stylist-chat__icon-action"
            aria-label="Reset conversation"
            title="Start fresh consultation"
          >
            <RefreshCw size={15} strokeWidth={1.75} />
            <span className="moises-stylist-chat__action-label">New Chat</span>
          </button>

          {mode === 'widget' && onExpandToPage && (
            <button
              type="button"
              onClick={onExpandToPage}
              className="moises-stylist-chat__icon-action"
              aria-label="Open full styling studio"
              title="Expand to full page"
            >
              <Maximize2 size={15} strokeWidth={1.75} />
            </button>
          )}

          {mode === 'widget' && onCloseWidget && (
            <button
              type="button"
              onClick={onCloseWidget}
              className="moises-stylist-chat__icon-action"
              aria-label="Close AI Stylist widget"
              title="Close"
            >
              <X size={16} strokeWidth={1.75} />
            </button>
          )}
        </div>
      </header>

      {/* Scrollable Message Viewport */}
      <div className="moises-stylist-chat__viewport-wrap">
        <div
          ref={chatScrollRef}
          onScroll={handleViewportScroll}
          data-lenis-prevent="true"
          data-lenis-prevent-wheel="true"
          data-lenis-prevent-touch="true"
          className="moises-stylist-chat__messages"
          role="log"
          aria-live="polite"
          aria-label="Styling consultation messages"
        >
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const queryToRetry = msg.failedQuery || lastQuery;

            return (
              <div
                key={idx}
                className={`moises-stylist-msg ${isUser ? 'is-user' : 'is-ai'} ${
                  msg.isError ? 'is-error' : ''
                }`}
              >
                <div className="moises-stylist-msg__row">
                  <div className="moises-stylist-msg__avatar" aria-hidden="true">
                    {isUser ? (
                      <User size={15} strokeWidth={1.8} />
                    ) : msg.isError ? (
                      <AlertCircle size={15} strokeWidth={1.8} />
                    ) : (
                      <Sparkles size={15} strokeWidth={1.8} />
                    )}
                  </div>

                  <div className="moises-stylist-msg__bubble">
                    <FormattedStylistText text={msg.text} />

                    {!msg.isError && msg.providerLabel && (
                      <div className="moises-stylist-msg__model-meta">
                        Curated via {msg.providerLabel}
                      </div>
                    )}

                    {msg.isError && msg.canOfferFallback && (
                      <div className="moises-stylist-fallback-callout">
                        <p className="moises-stylist-fallback-callout__note">
                          Connect your own Google Gemini, OpenAI, Anthropic, or OpenRouter key to
                          continue seamlessly with your chat history intact.
                        </p>
                        <div className="moises-stylist-msg__retry">
                          <button
                            type="button"
                            onClick={() => openFallbackSetup(queryToRetry)}
                            className="ds-btn ds-btn--primary ds-btn--sm"
                          >
                            <KeyRound size={13} strokeWidth={1.8} aria-hidden="true" />
                            <span>Connect AI Provider</span>
                          </button>
                          {queryToRetry && (
                            <button
                              type="button"
                              onClick={() =>
                                handleSend(queryToRetry, { reuseUserMessage: true })
                              }
                              disabled={loading}
                              className="ds-btn ds-btn--outline ds-btn--sm"
                            >
                              <RotateCcw size={13} strokeWidth={1.75} aria-hidden="true" />
                              <span>Retry</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {msg.isError && !msg.canOfferFallback && queryToRetry && (
                      <div className="moises-stylist-msg__retry">
                        <button
                          type="button"
                          onClick={() => handleSend(queryToRetry, { reuseUserMessage: true })}
                          disabled={loading}
                          className="ds-btn ds-btn--outline ds-btn--sm"
                        >
                          <RotateCcw size={13} strokeWidth={1.75} />
                          <span>Retry Last Question</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openProviderModal({ reason: 'manual' })}
                          className="ds-btn ds-btn--secondary ds-btn--sm"
                        >
                          <SlidersHorizontal size={13} strokeWidth={1.75} />
                          <span>Switch Provider</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {Array.isArray(msg.suggestedProducts) && msg.suggestedProducts.length > 0 && (
                  <div
                    className="moises-stylist-shelf"
                    aria-label="Recommended pieces from Moises catalog"
                  >
                    {msg.suggestedProducts.map((prod) => (
                      <StylistProductCard
                        key={prod._id}
                        product={prod}
                        onAddToBag={handleAddToBag}
                        onNavigateProduct={handleNavigateProduct}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="moises-stylist-msg is-ai">
              <div className="moises-stylist-msg__row">
                <div className="moises-stylist-msg__avatar" aria-hidden="true">
                  <Sparkles size={15} strokeWidth={1.8} />
                </div>
                <div className="moises-stylist-msg__bubble moises-stylist-typing">
                  <StylistAiLoader size={mode === 'widget' ? 0.34 : 0.42} />
                  <span>Curating tailored picks from the Moises catalog...</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {isScrolledUp && (
          <button
            type="button"
            onClick={() => scrollToLatest('smooth')}
            className="moises-stylist-jump"
            aria-label="Scroll to latest messages"
          >
            <ArrowDown size={13} strokeWidth={2} />
            <span>Latest</span>
          </button>
        )}
      </div>

      {/* Prompt Suggestions Marquee + Input Composer */}
      <div className="moises-stylist-composer">
        <div
          className="moises-stylist-marquee-wrap"
          aria-label="Suggested styling prompts"
        >
          <div className="moises-stylist-marquee-track">
            <div className="moises-stylist-marquee-group">
              {activePrompts.map((promptText, idx) => (
                <button
                  key={`a-${idx}-${promptText}`}
                  type="button"
                  disabled={loading}
                  onClick={() => handleSend(promptText)}
                  className="moises-stylist-prompt-btn"
                >
                  {promptText}
                </button>
              ))}
            </div>
            <div className="moises-stylist-marquee-group" aria-hidden="true">
              {activePrompts.map((promptText, idx) => (
                <button
                  key={`b-${idx}-${promptText}`}
                  type="button"
                  tabIndex={-1}
                  disabled={loading}
                  onClick={() => handleSend(promptText)}
                  className="moises-stylist-prompt-btn"
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="moises-stylist-form"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about outfits, skincare, sizing, or budget..."
            aria-label="Ask Moises AI Stylist"
            className="moises-stylist-input"
          />
          <InfinitySendButton
            disabled={!input.trim()}
            loading={loading}
            flightTriggerKey={flightTriggerKey}
            size={mode === 'widget' ? 'sm' : 'md'}
          />
        </form>
      </div>
    </div>
  );
}

export default StylistChatCore;
