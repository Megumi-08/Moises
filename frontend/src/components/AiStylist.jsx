import { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { toast } from '../lib/notify';
import { ArrowUpRight, ShoppingBag, Sparkles, Compass } from 'lucide-react';
import { addToCart } from '../redux/cartSlice';
import { formatIndianRupee } from '../lib/stylistFormatting';
import StylistChatCore from './StylistChatCore';

const OCCASION_BRIEFS = [
  {
    label: 'Evening & Date',
    prompt: 'Style a flattering evening date look from our fashion collection.',
  },
  {
    label: 'Festive Sarees',
    prompt: 'Recommend standout festive sarees currently in stock with styling notes.',
  },
  {
    label: 'Office Tailoring',
    prompt: 'Curate refined workwear outfits and co-ord sets for a sharp silhouette.',
  },
  {
    label: 'Glass-Skin Beauty',
    prompt: 'Build a brightening and soothing skincare routine from Moises Beauty.',
  },
  {
    label: 'Under ₹2,000',
    prompt: 'Show the best fashion and skincare pieces under ₹2,000 in stock.',
  },
];

function AiStylist() {
  const dispatch = useDispatch();
  const [externalPromptRequest, setExternalPromptRequest] = useState(null);
  const [recommendedArchive, setRecommendedArchive] = useState([]);
  const [brokenThumbs, setBrokenThumbs] = useState({});
  const requestSeqRef = useRef(0);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const triggerBrief = (promptText) => {
    requestSeqRef.current += 1;
    setExternalPromptRequest({
      id: requestSeqRef.current,
      text: promptText,
    });
  };

  const handleRecommendationsChange = useCallback((items) => {
    setRecommendedArchive(Array.isArray(items) ? items : []);
  }, []);

  const handleQuickAdd = (product) => {
    const defaultSize = product.category === 'fashion' ? 'M' : 'Standard';
    dispatch(addToCart({ ...product, cartQuantity: 1, size: defaultSize }));
    toast.success(`${product.name} added to your bag.`);
  };

  return (
    <section className="moises-stylist-page" aria-label="Moises AI Styling Studio">
      <div className="moises-stylist-shell">
        {/* Desktop Editorial Context & Shortlist Rail */}
        <aside className="moises-stylist-rail" aria-label="Style Brief">
          <div className="moises-stylist-rail__intro">
            <span className="moises-stylist-rail__eyebrow">
              <Sparkles size={12} strokeWidth={1.8} aria-hidden="true" />
              Personal Stylist
            </span>
            <h1 className="moises-stylist-rail__title">Styling Studio</h1>
            <p className="moises-stylist-rail__desc">
              Live recommendations grounded across every silhouette, fabric note, stock count, and
              skincare ritual in the Moises catalog.
            </p>
          </div>

          <div className="moises-stylist-rail__section">
            <h3 className="moises-stylist-rail__heading">
              <Compass size={13} strokeWidth={1.75} aria-hidden="true" />
              Curated Briefs
            </h3>
            <div className="moises-stylist-brief-grid">
              {OCCASION_BRIEFS.map((brief) => (
                <button
                  key={brief.label}
                  type="button"
                  onClick={() => triggerBrief(brief.prompt)}
                  className="moises-stylist-brief-btn"
                >
                  <span>{brief.label}</span>
                  <ArrowUpRight size={13} strokeWidth={1.75} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>

          <div className="moises-stylist-rail__section moises-stylist-rail__shortlist">
            <div className="moises-stylist-rail__heading-row">
              <h3 className="moises-stylist-rail__heading">Session Shortlist</h3>
              <span className="moises-stylist-rail__count tabular-nums">
                {recommendedArchive.length}
              </span>
            </div>

            {recommendedArchive.length > 0 ? (
              <ul className="moises-stylist-archive" data-lenis-prevent="true">
                {recommendedArchive.map((item) => {
                  const thumb = Array.isArray(item.images) && item.images[0] ? item.images[0] : '';
                  const showThumb = Boolean(thumb) && !brokenThumbs[item._id];
                  const inStock = Number(item.stock ?? 0) > 0;
                  return (
                    <li key={item._id} className="moises-stylist-archive__item">
                      <Link
                        to={`/product/${item._id}`}
                        className="moises-stylist-archive__link"
                      >
                        {showThumb ? (
                          <img
                            src={thumb}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenThumbs((prev) => ({ ...prev, [item._id]: true }))
                            }
                            className="moises-stylist-archive__thumb"
                          />
                        ) : (
                          <span className="moises-stylist-archive__thumb-fallback">
                            {(item.category || 'M').slice(0, 1).toUpperCase()}
                          </span>
                        )}
                        <span className="moises-stylist-archive__info">
                          <span className="moises-stylist-archive__name">{item.name}</span>
                          <span className="moises-stylist-archive__price tabular-nums">
                            {formatIndianRupee(item.price)}
                          </span>
                        </span>
                      </Link>
                      <button
                        type="button"
                        disabled={!inStock}
                        onClick={() => handleQuickAdd(item)}
                        aria-label={`Add ${item.name} to bag`}
                        title={inStock ? 'Add to Bag' : 'Out of Stock'}
                        className="moises-stylist-archive__add"
                      >
                        <ShoppingBag size={13} strokeWidth={1.75} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="moises-stylist-rail__empty">
                Pieces curated during your conversation appear here for quick comparison and bag
                selection.
              </p>
            )}
          </div>
        </aside>

        {/* Main Scrollable Chat Consultant Workspace */}
        <div className="moises-stylist-studio-pane">
          <StylistChatCore
            mode="page"
            externalPromptRequest={externalPromptRequest}
            onRecommendationsChange={handleRecommendationsChange}
          />
        </div>
      </div>
    </section>
  );
}

export default AiStylist;