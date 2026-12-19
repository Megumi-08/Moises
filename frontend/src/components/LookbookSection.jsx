import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { toast } from '../lib/notify';

import lookbookWomanImg from '../assets/images/lookbook_real_model_midnight_1796650548681.jpg';

import { addToCart } from '../redux/cartSlice';
import { scrollToAnchor } from '../hooks/useLenisScroll';
import { gsap, initAnimationEngine, isReducedMotionPreferred, ScrollTrigger } from '../lib/animationEngine';
import { resolveCampaignChapters } from '../lib/campaignMatching';
import SplitText from './reactbits/SplitText';
import BlurText from './reactbits/BlurText';
import ShinyText from './reactbits/ShinyText';
import AnimatedButton from './AnimatedButton';
import { Button, LoadingSkeleton } from './ui';

initAnimationEngine();

function LookbookSection({ products = [], campaignSlots = [], loading = false }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [activeChapter, setActiveChapter] = useState(0);
  const [plateImgErrors, setPlateImgErrors] = useState({});

  const rootRef = useRef(null);
  const backdropSectionRef = useRef(null);
  const backdropMediaRef = useRef(null);
  const backdropContentRef = useRef(null);

  const chaptersWithProducts = useMemo(
    () => resolveCampaignChapters(products, campaignSlots),
    [products, campaignSlots]
  );

  useEffect(() => {
    if (isReducedMotionPreferred()) return undefined;

    const ctx = gsap.context(() => {
      // 1. Hero Lookbook Backdrop curtain reveal + parallax depth
      if (backdropSectionRef.current && backdropMediaRef.current) {
        gsap.fromTo(
          backdropSectionRef.current,
          { clipPath: 'inset(5% 2.5% 5% 2.5% round 18px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 0px)',
            ease: 'none',
            scrollTrigger: {
              trigger: backdropSectionRef.current,
              start: 'top 86%',
              end: 'top 22%',
              scrub: true,
            },
          }
        );

        gsap.fromTo(
          backdropMediaRef.current,
          { scale: 1.12, yPercent: -7 },
          {
            scale: 1.0,
            yPercent: 7,
            ease: 'none',
            scrollTrigger: {
              trigger: backdropSectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      if (backdropContentRef.current && backdropSectionRef.current) {
        gsap.fromTo(
          backdropContentRef.current,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: backdropSectionRef.current,
              start: 'top 72%',
              once: true,
            },
          }
        );
      }

      // 2. Asymmetric Editorial Plates: scroll-linked reveal + active sticky chapter sync
      const plates = gsap.utils.toArray('.moises-lookbook-plate');
      plates.forEach((plate, idx) => {
        const media = plate.querySelector('.moises-lookbook-plate__media');
        const img = plate.querySelector('.moises-lookbook-plate__img');

        if (media) {
          gsap.fromTo(
            media,
            { clipPath: 'inset(8% 0% 8% 0% round 12px)', opacity: 0.72 },
            {
              clipPath: 'inset(0% 0% 0% 0% round 12px)',
              opacity: 1,
              duration: 0.9,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: plate,
                start: 'top 84%',
                once: true,
              },
            }
          );
        }

        if (img) {
          gsap.fromTo(
            img,
            { scale: 1.08 },
            {
              scale: 1.0,
              ease: 'none',
              scrollTrigger: {
                trigger: plate,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        }

        ScrollTrigger.create({
          trigger: plate,
          start: 'top 52%',
          end: 'bottom 48%',
          onEnter: () => setActiveChapter(idx),
          onEnterBack: () => setActiveChapter(idx),
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, [chaptersWithProducts.length, products.length]);

  const handleQuickAddLook = (product) => {
    if (!product || product.stock === 0) return;
    dispatch(
      addToCart({
        ...product,
        cartQuantity: 1,
        size: product.category === 'fashion' ? 'M' : 'Standard',
      })
    );
    toast.success(`${product.name} added to bag`);
  };

  const currentStory = chaptersWithProducts[activeChapter] || chaptersWithProducts[0];
  const hasLoadedProducts = chaptersWithProducts.some((c) => Boolean(c.product));

  return (
    <div id="lookbook" ref={rootRef} className="moises-lookbook-wrap">
      {/* PART A: FULL-BLEED EDITORIAL LOOKBOOK BACKDROP */}
      <section ref={backdropSectionRef} className="moises-midnight moises-lookbook">
        <div className="vanta-bg-layer is-midnight-fallback" aria-hidden="true" />
        <img
          ref={backdropMediaRef}
          src={lookbookWomanImg}
          alt="Model wearing dark evening tailoring beneath limestone arches"
          width="1440"
          height="960"
          loading="lazy"
          decoding="async"
          className="moises-midnight__img moises-lookbook__img"
        />
        <div className="moises-midnight__scrim moises-lookbook__scrim" aria-hidden="true" />

        <div ref={backdropContentRef} className="moises-midnight__content">
          <ShinyText text="Autumn / Winter Campaign" className="moises-midnight__kicker" />
          <SplitText
            text="The Midnight Collection"
            as="h2"
            className="moises-midnight__title"
            triggerOnScroll
            stagger={0.06}
          />
          <BlurText
            text="Bold, atmospheric, and meticulously tailored. Explore evening silhouettes and botanical essentials directly from the Moises catalog."
            as="p"
            className="moises-midnight__subtitle"
            triggerOnScroll
            delay={0.1}
          />
          <div className="moises-midnight__cta" style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <AnimatedButton variant="light" onClick={() => scrollToAnchor('#lookbook-editorial')}>
              <span>Read Editorial Story</span>
              <ArrowRight size={16} strokeWidth={1.75} className="moises-cta-arrow" />
            </AnimatedButton>
            <Button variant="outline" size="md" className="moises-lookbook__ghost-btn" onClick={() => navigate('/fashion')}>
              Shop The Campaign
            </Button>
          </div>
        </div>
      </section>

      {/* PART B: FEATURED CAMPAIGN CHAPTERS — 100% AUTHENTIC MOISES CATALOG ITEMS */}
      <section id="lookbook-editorial" className="moises-editorial" aria-label="Featured Campaign">
        <div className="moises-editorial__grid">
          {/* Sticky Desktop Narrative Column */}
          <div className="moises-editorial__sticky-col">
            <div className="moises-editorial__narrative">
              <div className="moises-editorial__meta">
                <span>Featured Campaign</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {currentStory.index} / {String(chaptersWithProducts.length).padStart(2, '0')}
                </span>
              </div>

              <p className="moises-editorial__chapter-label">{currentStory.season}</p>

              <h3 className="moises-editorial__title">
                {currentStory.title || 'Curating from Moises Catalog'}
              </h3>

              <p className="moises-editorial__copy">
                {currentStory.caption || 'Refined seasonal silhouettes and formulations tailored for everyday luxury.'}
              </p>

              {/* Chapter Jump Selectors */}
              <div className="moises-editorial__index-list" role="tablist" aria-label="Featured campaign chapters">
                {chaptersWithProducts.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={activeChapter === idx}
                    onClick={() => scrollToAnchor(`#${item.id}`)}
                    className={`moises-editorial__index-btn ${activeChapter === idx ? 'is-active' : ''}`}
                  >
                    <span className="tabular-nums">{item.index}.</span>
                    <span>{item.season}</span>
                  </button>
                ))}
              </div>

              <div className="moises-editorial__cta-group">
                <Button variant="primary" size="md" onClick={() => navigate('/fashion')}>
                  <span>Shop Fashion Edit</span>
                  <ArrowRight size={15} strokeWidth={1.75} className="moises-cta-arrow" />
                </Button>
                <Link to="/beauty" className="moises-editorial__text-link">
                  <span>Explore Beauty Rituals</span>
                  <ArrowRight size={14} className="moises-cta-arrow" />
                </Link>
              </div>
            </div>
          </div>

          {/* Asymmetric Right Photography Stack using live Moises catalog photography & names */}
          <div className="moises-editorial__plates">
            {loading && !hasLoadedProducts ? (
              <LoadingSkeleton variant="grid" count={3} />
            ) : (
              chaptersWithProducts.map((chapter) => {
                const product = chapter.product;
                const hasError = Boolean(plateImgErrors[chapter.id]);
                const imgSrc = chapter.image;

                return (
                  <article
                    key={chapter.id}
                    id={chapter.id}
                    className={`moises-lookbook-plate ${chapter.layoutClass}`}
                  >
                    <Link
                      to={product ? `/product/${product._id}` : '/shop'}
                      className="moises-lookbook-plate__media"
                      aria-label={product ? `View ${product.name}` : chapter.season}
                    >
                      {imgSrc && !hasError ? (
                        <img
                          src={imgSrc}
                          alt={chapter.alt}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          onError={() =>
                            setPlateImgErrors((prev) => ({ ...prev, [chapter.id]: true }))
                          }
                          className="moises-lookbook-plate__img"
                        />
                      ) : (
                        <div className="moises-product-card__fallback">
                          <span className="moises-product-card__fallback-cat">
                            {product?.category || chapter.season}
                          </span>
                          <span className="moises-product-card__fallback-title">
                            {chapter.title || chapter.season}
                          </span>
                        </div>
                      )}
                    </Link>

                    <div className="moises-lookbook-plate__caption-row">
                      <div className="moises-lookbook-plate__note">
                        <span className="moises-lookbook-plate__num tabular-nums">
                          Look {chapter.index} · {chapter.season}
                        </span>
                        <h4 className="moises-lookbook-plate__heading">
                          {chapter.title || chapter.season}
                        </h4>
                      </div>

                      {product && (
                        <div className="moises-lookbook-plate__shop">
                          <Link
                            to={`/product/${product._id}`}
                            className="moises-lookbook-plate__product-link"
                          >
                            <span className="moises-lookbook-plate__product-name">
                              {product.name}
                            </span>
                            <span className="moises-lookbook-plate__product-price tabular-nums">
                              ₹{Number(product.price || 0).toLocaleString()}
                            </span>
                          </Link>

                          <div className="moises-lookbook-plate__shop-actions">
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={product.stock === 0}
                              onClick={() => handleQuickAddLook(product)}
                              leftIcon={<ShoppingBag size={13} strokeWidth={1.75} />}
                            >
                              {product.stock === 0 ? 'Sold Out' : 'Add to Bag'}
                            </Button>

                            <Link
                              to={`/product/${product._id}`}
                              className="moises-lookbook-plate__view"
                            >
                              <span>Shop Look</span>
                              <ArrowRight size={13} />
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default LookbookSection;
