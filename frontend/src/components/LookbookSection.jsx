import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { toast } from 'react-toastify';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import lookbookWomanImg from '../assets/images/lookbook_real_model_midnight_1796650548681.jpg';
import midnightBannerImg from '../assets/images/midnight_lookbook_banner_1796568932546.jpg';
import lookbookPortraitImg from '../assets/images/lookbook_real_model_twilight_1796650550464.jpg';
import lookbookDetailImg from '../assets/images/lookbook_detail_tailoring_1796648509147.jpg';

import { addToCart } from '../redux/cartSlice';
import { scrollToAnchor } from '../hooks/useLenisScroll';
import VantaBackground from './VantaBackground';
import SplitText from './reactbits/SplitText';
import BlurText from './reactbits/BlurText';
import ShinyText from './reactbits/ShinyText';
import AnimatedButton from './AnimatedButton';
import { Button } from './ui';

gsap.registerPlugin(ScrollTrigger);

const EDITORIAL_CHAPTERS = [
  {
    id: 'plate-01',
    index: '01',
    season: 'Midnight Tailoring',
    title: 'Architectural Drape & Charcoal Wool',
    caption:
      'Clean-shouldered outerwear cut in heavyweight wool-cashmere blends, layered effortlessly over fluid evening tailoring.',
    image: midnightBannerImg,
    alt: 'Model wearing tailored midnight charcoal coat in moody studio architecture',
    layoutClass: 'is-wide-left',
    preferredCategory: 'fashion',
    preferredIndex: 0,
  },
  {
    id: 'plate-02',
    index: '02',
    season: 'Golden Hour Knitwear',
    title: 'Cream Cashmere & Espresso Wool',
    caption:
      'Brushed merino-cashmere knitwear paired with relaxed pleated wool trousers—effortless proportion built for warm late-afternoon light.',
    image: lookbookPortraitImg,
    alt: 'Natural woman model walking past sunlit travertine steps in cream cashmere sweater and espresso brown wool trousers',
    layoutClass: 'is-tall-right',
    preferredCategory: 'fashion',
    preferredIndex: 1,
  },
  {
    id: 'plate-03',
    index: '03',
    season: 'Sensory Rituals',
    title: 'Espresso Cashmere & Smoked Vetiver',
    caption:
      'Tactile knits finished with botanical skincare and deep nocturnal fragrance notes built to linger from dusk until midnight.',
    image: lookbookDetailImg,
    alt: 'Folded espresso cashmere knitwear beside matte obsidian perfume flacon and brass cuff on stone',
    layoutClass: 'is-still-left',
    preferredCategory: 'beauty',
    preferredIndex: 0,
  },
];

function LookbookSection({ products = [] }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [activeChapter, setActiveChapter] = useState(0);

  const rootRef = useRef(null);
  const backdropSectionRef = useRef(null);
  const backdropMediaRef = useRef(null);
  const backdropContentRef = useRef(null);

  const chaptersWithProducts = useMemo(() => {
    const fashionPool = products.filter((p) => p.category === 'fashion');
    const beautyPool = products.filter((p) => p.category === 'beauty');

    return EDITORIAL_CHAPTERS.map((chapter, idx) => {
      const pool =
        chapter.preferredCategory === 'beauty'
          ? beautyPool.length
            ? beautyPool
            : products
          : fashionPool.length
            ? fashionPool
            : products;

      const matched =
        pool[chapter.preferredIndex % Math.max(1, pool.length)] || products[idx] || null;

      return { ...chapter, product: matched };
    });
  }, [products]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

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
            { scale: 1.1 },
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
  }, [chaptersWithProducts.length]);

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

  return (
    <div id="lookbook" ref={rootRef} className="moises-lookbook-wrap">
      {/* PART A: FULL-BLEED EDITORIAL LOOKBOOK BACKDROP WITH WOMAN PORTRAIT */}
      <section ref={backdropSectionRef} className="moises-midnight moises-lookbook">
        <VantaBackground preset="midnight" style={{ opacity: 0.55 }} />
        <img
          ref={backdropMediaRef}
          src={lookbookWomanImg}
          alt="Woman model walking naturally beneath warm limestone colonnade arches in charcoal wool blazer and black silk slip dress"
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
            text="Bold, atmospheric, and meticulously tailored. Explore evening silhouettes designed to make a quiet statement after dark."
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

      {/* PART B: ASYMMETRIC STICKY EDITORIAL STORYTELLING -> SHOPPING */}
      <section id="lookbook-editorial" className="moises-editorial" aria-label="Midnight Collection Lookbook">
        <div className="moises-editorial__grid">
          {/* Sticky Desktop Narrative Column (naturally static on mobile/tablet) */}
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

              <h3 className="moises-editorial__title">{currentStory.title}</h3>

              <p className="moises-editorial__copy">{currentStory.caption}</p>

              {/* Chapter Jump Selectors */}
              <div className="moises-editorial__index-list" role="tablist" aria-label="Lookbook chapters">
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

          {/* Asymmetric Right Photography Stack with Scroll Reveals & Direct Shop Routes */}
          <div className="moises-editorial__plates">
            {chaptersWithProducts.map((chapter) => (
              <article
                key={chapter.id}
                id={chapter.id}
                className={`moises-lookbook-plate ${chapter.layoutClass}`}
              >
                <div className="moises-lookbook-plate__media">
                  <img
                    src={chapter.image}
                    alt={chapter.alt}
                    loading="lazy"
                    className="moises-lookbook-plate__img"
                  />
                </div>

                <div className="moises-lookbook-plate__caption-row">
                  <div className="moises-lookbook-plate__note">
                    <span className="moises-lookbook-plate__num tabular-nums">
                      Look {chapter.index} · {chapter.season}
                    </span>
                    <h4 className="moises-lookbook-plate__heading">{chapter.title}</h4>
                  </div>

                  {chapter.product && (
                    <div className="moises-lookbook-plate__shop">
                      <Link
                        to={`/product/${chapter.product._id}`}
                        className="moises-lookbook-plate__product-link"
                      >
                        <span className="moises-lookbook-plate__product-name">
                          {chapter.product.name}
                        </span>
                        <span className="moises-lookbook-plate__product-price tabular-nums">
                          ₹{Number(chapter.product.price || 0).toLocaleString()}
                        </span>
                      </Link>

                      <div className="moises-lookbook-plate__shop-actions">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={chapter.product.stock === 0}
                          onClick={() => handleQuickAddLook(chapter.product)}
                          leftIcon={<ShoppingBag size={13} strokeWidth={1.75} />}
                        >
                          {chapter.product.stock === 0 ? 'Sold Out' : 'Add to Bag'}
                        </Button>

                        <Link
                          to={`/product/${chapter.product._id}`}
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
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default LookbookSection;
