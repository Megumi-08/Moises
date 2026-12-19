import { lazy, Suspense, useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowRight,
  ArrowLeft,
  ArrowDown,
  ShoppingBag,
  Sparkles,
  Star,
  Ruler,
} from 'lucide-react';
import { toast } from '../lib/notify';
import { useSizeGuide } from '../context/useSizeGuide';
import {
  gsap,
  ScrollTrigger,
  initAnimationEngine,
  isReducedMotionPreferred,
  registerTickerTask,
  getGalleryMotionConfig,
  shouldMountHeroVanta,
} from '../lib/animationEngine';
import { selectCuratedShowcaseItems } from '../lib/catalogLayout';

import heroEditorialImg from '../assets/images/hero_real_model_editorial_1796650549926.jpg';

import { addToCart } from '../redux/cartSlice';
import { addToCloudWishlist, removeFromCloudWishlist } from '../redux/wishlistSlice';
import { getLenisInstance, scrollToAnchor } from '../hooks/useLenisScroll';

import SplitText from './reactbits/SplitText';
import BlurText from './reactbits/BlurText';
import ShinyText from './reactbits/ShinyText';
import SpotlightCard from './reactbits/SpotlightCard';
import AnimatedButton from './AnimatedButton';
import ProductCard from './ProductCard';
import LookbookSection from './LookbookSection';
import { SectionHeading, LoadingSkeleton, WishlistHeartButton } from './ui';

const LazyVantaBackground = lazy(() => import('./VantaBackground'));

initAnimationEngine();

const TOP_OFFSETS = [-16, 12, 26, -6, -24, 6, 18, -10];
const BOTTOM_OFFSETS = [10, -14, -26, -6, 18, 22, -16, 4];

const SECTION_ANCHORS = [
  { id: 'hero', label: 'Top' },
  { id: 'curated-wardrobe', label: 'Wardrobe' },
  { id: 'lookbook', label: 'Lookbook' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'featured-piece', label: 'Spotlight' },
];

function TrackTile({ product, verticalOffset, onQuickAdd }) {
  const [imgError, setImgError] = useState(false);
  const [secImgError, setSecImgError] = useState(false);
  const primarySrc = product.images && product.images.length > 0 ? product.images[0] : '';
  const secondarySrc = product.images && product.images.length > 1 ? product.images[1] : '';

  return (
    <div
      className="moises-track__card"
      style={{ '--tile-y': `${verticalOffset}px` }}
    >
      <div className="moises-track__inner">
        <Link
          to={`/product/${product._id}`}
          className="moises-track__link"
          aria-label={`${product.name} — ₹${Number(product.price || 0).toLocaleString()}`}
        >
          {primarySrc && !imgError ? (
            <>
              <img
                src={primarySrc}
                alt={product.name}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setImgError(true)}
                className={`moises-track__img ${secondarySrc && !secImgError ? 'has-secondary' : ''}`}
              />
              {secondarySrc && !secImgError && (
                <img
                  src={secondarySrc}
                  alt={`${product.name} alternate view`}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => setSecImgError(true)}
                  className="moises-track__img moises-track__img--secondary"
                />
              )}
            </>
          ) : (
            <div className="moises-track__fallback">
              <span>{product.category}</span>
              <strong>{product.name}</strong>
            </div>
          )}
          <div className="moises-track__caption">
            <span className="moises-track__name">{product.name}</span>
            <span className="moises-track__price tabular-nums">
              ₹{Number(product.price || 0).toLocaleString()}
            </span>
          </div>
        </Link>

        {product.stock > 0 && (
          <button
            type="button"
            aria-label={`Quick add ${product.name} to bag`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (onQuickAdd) onQuickAdd(product);
            }}
            className="moises-track__quick-add"
            title="Quick Add to Bag"
          >
            <ShoppingBag size={13} strokeWidth={1.75} />
          </button>
        )}
      </div>
    </div>
  );
}

function Home() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { openSizeGuide } = useSizeGuide();

  const [catalog, setCatalog] = useState([]);
  const [fashionCatalog, setFashionCatalog] = useState([]);
  const [beautyCatalog, setBeautyCatalog] = useState([]);
  const [feedConfig, setFeedConfig] = useState(null);
  const [activeCuratedTab, setActiveCuratedTab] = useState('all');
  const [isMobileCurated, setIsMobileCurated] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [loading, setLoading] = useState(true);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('M');
  const [featuredImgError, setFeaturedImgError] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');
  const [enableVanta] = useState(() => shouldMountHeroVanta());

  const pageRef = useRef(null);
  const heroCopyRef = useRef(null);
  const heroVisualRef = useRef(null);
  const heroImgRef = useRef(null);
  const heroActionsRef = useRef(null);
  const heroBottomRef = useRef(null);
  const topTrackRef = useRef(null);
  const bottomTrackRef = useRef(null);
  const galleryCenterRef = useRef(null);
  const curatedGridRef = useRef(null);
  const featuredSectionRef = useRef(null);
  const hoverSlowRef = useRef({ top: false, bottom: false });

  const { userInfo } = useSelector((state) => state.auth);
  const wishlistItems = useSelector((state) => state.wishlist.wishlistItems) || [];

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 767px)');
    const syncCuratedCount = () => setIsMobileCurated(mq.matches);
    syncCuratedCount();
    mq.addEventListener('change', syncCuratedCount);
    return () => mq.removeEventListener('change', syncCuratedCount);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const fetchPageWithRetry = async (url, retries = 3) => {
      let lastError;
      for (let attempt = 0; attempt <= retries; attempt += 1) {
        if (controller.signal.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
        try {
          const res = await fetch(url, { signal: controller.signal });
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          return await res.json();
        } catch (err) {
          if (err?.name === 'AbortError' || controller.signal.aborted) {
            throw err;
          }
          lastError = err;
          if (attempt < retries) {
            await new Promise((resolve) => setTimeout(resolve, 450 * (attempt + 1)));
          }
        }
      }
      throw lastError;
    };

    const fetchHomeData = async () => {
      try {
        const [data1, data2, fashionData, beautyData, feedData] = await Promise.all([
          fetchPageWithRetry('/api/products?keyword=&pageNumber=1'),
          fetchPageWithRetry('/api/products?keyword=&pageNumber=2').catch((err) => {
            if (err?.name === 'AbortError') throw err;
            return { products: [] };
          }),
          fetchPageWithRetry('/api/products?category=fashion&pageNumber=1&pageSize=24').catch(
            (err) => {
              if (err?.name === 'AbortError') throw err;
              return { products: [] };
            }
          ),
          fetchPageWithRetry('/api/products?category=beauty&pageNumber=1&pageSize=12').catch(
            (err) => {
              if (err?.name === 'AbortError') throw err;
              return { products: [] };
            }
          ),
          fetchPageWithRetry('/api/feed-customize', 1).catch((err) => {
            if (err?.name === 'AbortError') throw err;
            return null;
          }),
        ]);

        if (!active) return;
        const merged = [...(data1?.products || []), ...(data2?.products || [])];
        setCatalog(merged);
        setFashionCatalog(fashionData?.products || []);
        setBeautyCatalog(beautyData?.products || []);
        setFeedConfig(feedData || null);
      } catch (error) {
        if (error?.name === 'AbortError' || !active) return;
        console.warn('Unable to load home products after retries:', error?.message || error);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchHomeData();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const curatedCount = isMobileCurated ? 6 : 5;

  const curatedItems = useMemo(
    () =>
      selectCuratedShowcaseItems({
        allProducts: catalog,
        fashionProducts: fashionCatalog,
        beautyProducts: beautyCatalog,
        tab: activeCuratedTab,
        count: curatedCount,
      }),
    [catalog, fashionCatalog, beautyCatalog, activeCuratedTab, curatedCount]
  );

  const topRowItems = useMemo(() => {
    if (!catalog.length) return [];
    const slice = catalog.slice(0, 8);
    return slice.length < 6 ? [...slice, ...catalog.slice(0, 6)] : slice;
  }, [catalog]);

  const bottomRowItems = useMemo(() => {
    if (!catalog.length) return [];
    const secondHalf = catalog.slice(8, 16);
    if (secondHalf.length >= 6) return secondHalf;
    return [...catalog].reverse().slice(0, 8);
  }, [catalog]);

  const lookbookProductsPool = useMemo(() => {
    const combined = [...catalog, ...fashionCatalog, ...beautyCatalog];
    const seen = new Set();
    return combined.filter((item) => {
      if (!item?._id || seen.has(item._id)) return false;
      seen.add(item._id);
      return true;
    });
  }, [catalog, fashionCatalog, beautyCatalog]);

  const featuredPool = useMemo(() => {
    const customFeatured = Array.isArray(feedConfig?.featuredPieces)
      ? feedConfig.featuredPieces.map((slot) => slot?.product).filter((p) => p && p.name)
      : [];
    if (customFeatured.length > 0) {
      return customFeatured.slice(0, 6);
    }
    if (!catalog.length) return [];
    const inStock = catalog.filter((item) => item.stock > 0);
    return (inStock.length ? inStock : catalog).slice(0, 6);
  }, [catalog, feedConfig]);

  const featuredProduct = featuredPool[featuredIndex] || featuredPool[0] || null;
  const isFeaturedWishlisted = featuredProduct
    ? wishlistItems.some((item) => item._id === featuredProduct._id)
    : false;

  // Immediate, restrained Hero entrance + scroll-linked parallax & section tracking
  useEffect(() => {
    if (isReducedMotionPreferred()) return undefined;

    const ctx = gsap.context(() => {
      if (heroActionsRef.current) {
        gsap.fromTo(
          heroActionsRef.current,
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            delay: 0.36,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      if (heroBottomRef.current) {
        gsap.fromTo(
          heroBottomRef.current,
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            delay: 0.48,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      if (heroVisualRef.current) {
        gsap.fromTo(
          heroVisualRef.current,
          { opacity: 0, y: 20, scale: 0.985 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.85,
            delay: 0.12,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      if (heroImgRef.current) {
        gsap.fromTo(
          heroImgRef.current,
          { scale: 1.07, yPercent: -2 },
          {
            scale: 1.02,
            yPercent: 5,
            ease: 'none',
            scrollTrigger: {
              trigger: '.moises-hero',
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      if (heroCopyRef.current) {
        gsap.to(heroCopyRef.current, {
          y: -18,
          opacity: 0.88,
          ease: 'none',
          scrollTrigger: {
            trigger: '.moises-hero',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      // Track active section smoothly for scroll progress indicator rail
      SECTION_ANCHORS.forEach(({ id }) => {
        const el = document.getElementById(id);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: 'top 45%',
          end: 'bottom 45%',
          onEnter: () => setActiveSection(id),
          onEnterBack: () => setActiveSection(id),
        });
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  // Scroll reveals & dual opposing gallery tracks once catalog data renders
  useEffect(() => {
    if (loading) return undefined;

    const prefersReducedMotion = isReducedMotionPreferred();
    if (prefersReducedMotion) return undefined;

    const ctx = gsap.context(() => {
      const grids = gsap.utils.toArray('.moises-home-grid');
      grids.forEach((grid) => {
        const cards = grid.querySelectorAll('.moises-product-card');
        if (!cards.length) return;
        gsap.fromTo(
          cards,
          { opacity: 0, y: 26 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: grid,
              start: 'top 84%',
              once: true,
            },
          }
        );
      });

      if (galleryCenterRef.current) {
        gsap.fromTo(
          galleryCenterRef.current,
          { opacity: 0.48, y: 24, scale: 0.96 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: galleryCenterRef.current,
              start: 'top 88%',
              end: 'top 42%',
              scrub: 0.5,
            },
          }
        );

        gsap.to(galleryCenterRef.current, {
          opacity: 0.5,
          y: -18,
          scale: 0.965,
          ease: 'none',
          scrollTrigger: {
            trigger: '#gallery',
            start: 'bottom 58%',
            end: 'bottom 12%',
            scrub: 0.5,
          },
        });
      }

      if (featuredSectionRef.current) {
        gsap.fromTo(
          featuredSectionRef.current,
          { opacity: 0, y: 30 },
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: featuredSectionRef.current,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }

      ScrollTrigger.refresh();
    }, pageRef);

    const topEl = topTrackRef.current;
    const bottomEl = bottomTrackRef.current;
    if (!topEl || !bottomEl || !topRowItems.length || !bottomRowItems.length) {
      return () => ctx.revert();
    }

    const topCards = Array.from(topEl.children);
    const bottomCards = Array.from(bottomEl.children);

    let topHalfWidth = topEl.scrollWidth / 2 || 1600;
    let bottomHalfWidth = bottomEl.scrollWidth / 2 || 1600;
    let topStride = topCards.length ? topEl.scrollWidth / topCards.length : 204;
    let bottomStride = bottomCards.length ? bottomEl.scrollWidth / bottomCards.length : 204;
    let viewportWidth = window.innerWidth || 1440;

    let topX = -topHalfWidth * 0.25;
    let bottomX = -bottomHalfWidth * 0.5;
    let lastScrollY = window.scrollY || 0;
    let scrollTargetBoost = 0;
    let scrollEasedBoost = 0;

    const handleResize = () => {
      viewportWidth = window.innerWidth || 1440;
      topHalfWidth = topEl.scrollWidth / 2 || 1600;
      bottomHalfWidth = bottomEl.scrollWidth / 2 || 1600;
      topStride = topCards.length ? topEl.scrollWidth / topCards.length : 204;
      bottomStride = bottomCards.length ? bottomEl.scrollWidth / bottomCards.length : 204;
    };
    window.addEventListener('resize', handleResize);

    const applyHarmonicWave = (cards, trackX, stride, directionSign, timeSec) => {
      const halfCard = stride * 0.5;
      const isCompact = viewportWidth < 768;
      const amp = prefersReducedMotion ? 0 : isCompact ? 8 : 18;
      const archAmp = prefersReducedMotion ? 0 : isCompact ? 4 : 9;

      for (let i = 0; i < cards.length; i += 1) {
        const screenCenter = trackX + i * stride + halfCard;
        if (screenCenter < -stride * 1.5 || screenCenter > viewportWidth + stride * 1.5) {
          continue;
        }
        const norm = (screenCenter / viewportWidth) * 2 - 1;
        const clamped = Math.max(-1.25, Math.min(1.25, norm));

        const wave =
          Math.sin(clamped * Math.PI * 1.05 + timeSec * 0.34 * directionSign) * amp;
        const arch = Math.cos(clamped * Math.PI * 0.55) * archAmp * directionSign;
        const y = (wave - arch) * directionSign;

        const slope =
          Math.cos(clamped * Math.PI * 1.05 + timeSec * 0.34 * directionSign) * directionSign;
        const tiltZ = prefersReducedMotion ? 0 : slope * (isCompact ? 1.25 : 2.5);
        const depthFactor = 1 - Math.min(1, Math.abs(clamped)) * (isCompact ? 0.045 : 0.075);
        const yawY = prefersReducedMotion ? 0 : clamped * (isCompact ? 2.2 : 5.2);

        cards[i].style.transform =
          `perspective(920px) translate3d(0, ${y.toFixed(2)}px, 0) rotateY(${yawY.toFixed(2)}deg) rotateZ(${tiltZ.toFixed(2)}deg) scale(${depthFactor.toFixed(3)})`;
      }
    };

    const tick = (time, deltaRatio) => {
      const dt = Math.min(deltaRatio || 1, 2.2);
      const lenis = getLenisInstance();
      const currentScrollY = lenis ? lenis.scroll : window.scrollY || 0;
      const rawDelta = currentScrollY - lastScrollY;
      lastScrollY = currentScrollY;

      const motion = getGalleryMotionConfig(viewportWidth);

      // Clamp single-frame scroll spikes while preserving smooth ease-in/out motion across all viewports
      const clampedDelta = Math.max(-28, Math.min(28, rawDelta));
      const maxScrollBoost = motion.maxScrollBoost;

      scrollTargetBoost = Math.max(
        -maxScrollBoost,
        Math.min(
          maxScrollBoost,
          scrollTargetBoost * Math.pow(0.91, dt) + clampedDelta * motion.scrollSensitivity
        )
      );

      // Ease-in / ease-out envelope for smooth acceleration and silky deceleration
      scrollEasedBoost += (scrollTargetBoost - scrollEasedBoost) * Math.min(1, 0.085 * dt);

      const baseAmbient = motion.baseAmbient;
      const hoverAmbient = motion.hoverAmbient;
      const topAmbient = hoverSlowRef.current.top ? hoverAmbient : baseAmbient;
      const bottomAmbient = hoverSlowRef.current.bottom ? hoverAmbient : baseAmbient;

      topX += (topAmbient + scrollEasedBoost) * dt;
      topX = gsap.utils.wrap(-topHalfWidth, 0, topX);

      bottomX -= (bottomAmbient + scrollEasedBoost) * dt;
      bottomX = gsap.utils.wrap(-bottomHalfWidth, 0, bottomX);

      topEl.style.transform = `translate3d(${topX.toFixed(2)}px, 0, 0)`;
      bottomEl.style.transform = `translate3d(${bottomX.toFixed(2)}px, 0, 0)`;

      applyHarmonicWave(topCards, topX, topStride, 1, time);
      applyHarmonicWave(bottomCards, bottomX, bottomStride, -1, time);
    };

    const unregisterTicker = registerTickerTask(tick);

    return () => {
      unregisterTicker();
      window.removeEventListener('resize', handleResize);
      ctx.revert();
    };
  }, [loading, curatedItems.length, topRowItems.length, bottomRowItems.length]);

  useEffect(() => {
    if (loading || !curatedGridRef.current || isReducedMotionPreferred()) return undefined;
    const ctx = gsap.context(() => {
      const cards = curatedGridRef.current.querySelectorAll('.moises-product-card');
      if (!cards.length) return;
      gsap.fromTo(
        cards,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.36,
          stagger: 0.045,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
      );
    }, curatedGridRef);
    return () => ctx.revert();
  }, [activeCuratedTab, loading]);

  const handleQuickAddTrack = (product) => {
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

  const handleFeaturedAddToCart = () => {
    if (!featuredProduct || featuredProduct.stock === 0) return;

    dispatch(
      addToCart({
        ...featuredProduct,
        cartQuantity: 1,
        size: featuredProduct.category === 'fashion' ? selectedSize : 'Standard',
      })
    );
    toast.success(`${featuredProduct.name} added to bag`);
  };

  const handleFeaturedWishlist = () => {
    if (!featuredProduct) return;

    if (!userInfo) {
      toast.info('Please log in to save items to your wishlist.');
      navigate('/login');
      return;
    }

    if (isFeaturedWishlisted) {
      dispatch(removeFromCloudWishlist(featuredProduct));
    } else {
      dispatch(addToCloudWishlist(featuredProduct));
    }
  };

  const handleCycleFeatured = (direction) => {
    if (!featuredPool.length) return;
    setFeaturedImgError(false);
    setFeaturedIndex((prev) => (prev + direction + featuredPool.length) % featuredPool.length);
  };

  const featuredImageSrc =
    featuredProduct && featuredProduct.images && featuredProduct.images.length > 0
      ? featuredProduct.images[0]
      : '';

  return (
    <div ref={pageRef} className="moises-home">
      {/* Subtle Desktop Section Scroll Progress Indicator */}
      <nav className="moises-scroll-rail" aria-label="Page sections">
        {SECTION_ANCHORS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => scrollToAnchor(`#${sec.id}`)}
            aria-label={`Jump to ${sec.label}`}
            className={`moises-scroll-rail__item ${activeSection === sec.id ? 'is-active' : ''}`}
          >
            <span className="moises-scroll-rail__label">{sec.label}</span>
            <span className="moises-scroll-rail__dot" aria-hidden="true" />
          </button>
        ))}
      </nav>

      {/* 1. HERO SECTION (HERO IMAGE & IDENTITY PRESERVED) */}
      <section id="hero" className="moises-hero">
        {enableVanta ? (
          <Suspense fallback={<div className="vanta-bg-layer is-static-fallback" aria-hidden="true" />}>
            <LazyVantaBackground preset="hero" />
          </Suspense>
        ) : (
          <div className="vanta-bg-layer is-static-fallback" aria-hidden="true" />
        )}

        <div className="moises-hero__container">
          <div ref={heroCopyRef} className="moises-hero__copy">
            <ShinyText text="Autumn / Winter Collection" className="moises-hero__kicker" />

            <SplitText
              text="Elevate Your Everyday Style."
              as="h1"
              className="moises-hero__title"
              delay={0.04}
              stagger={0.065}
            />

            <BlurText
              text="Discover tailored silhouettes, luminous skincare essentials, and timeless wardrobe pieces crafted for modern living."
              as="p"
              className="moises-hero__subtitle"
              delay={0.24}
            />

            <div ref={heroActionsRef} className="moises-hero__actions">
              <AnimatedButton variant="primary" onClick={() => navigate('/shop')}>
                <span>Shop The Collection</span>
                <ArrowRight size={16} strokeWidth={1.75} className="moises-cta-arrow" />
              </AnimatedButton>

              <Link to="/ai-stylist" className="moises-hero__stylist-link">
                <Sparkles size={15} strokeWidth={1.75} />
                <span>Consult AI Stylist</span>
                <ArrowRight size={14} strokeWidth={1.75} className="moises-cta-arrow" />
              </Link>
            </div>
          </div>

          <div className="moises-hero__media-col">
            <div ref={heroVisualRef} className="moises-hero__frame">
              <img
                ref={heroImgRef}
                src={heroEditorialImg}
                alt="Natural woman model in tailored sand-beige linen trench coat standing beside sunlit travertine doorway"
                width="900"
                height="1125"
                decoding="async"
                fetchPriority="high"
                className="moises-hero__img"
              />
            </div>
          </div>
        </div>

        {/* Smooth Anchor Navigation & Natural Section Handoff */}
        <div ref={heroBottomRef} className="moises-hero__footer">
          <div className="moises-hero__anchors" role="navigation" aria-label="Section shortcuts">
            {SECTION_ANCHORS.slice(1).map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToAnchor(`#${sec.id}`)}
                className="moises-hero__anchor-btn"
              >
                {sec.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => scrollToAnchor('#curated-wardrobe')}
            className="moises-hero__scroll-cue"
            aria-label="Scroll to Curated Wardrobe"
          >
            <span>Scroll to explore</span>
            <ArrowDown size={14} strokeWidth={1.75} className="moises-hero__scroll-arrow" />
          </button>
        </div>

        <div className="moises-hero__transition-veil" aria-hidden="true" />
      </section>

      {/* 2. CURATED COLLECTION SHOWCASE WITH INTERACTIVE CATEGORY TABS */}
      <section id="curated-wardrobe" className="moises-section">
        <SectionHeading
          eyebrow="Curated Wardrobe"
          title="Signature Essentials"
          action={
            <div className="moises-home-heading-controls">
              <div className="moises-segmented" role="tablist" aria-label="Curated collection categories">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'fashion', label: 'Fashion' },
                  { id: 'beauty', label: 'Beauty' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeCuratedTab === tab.id}
                    onClick={() => setActiveCuratedTab(tab.id)}
                    className={`moises-segmented__btn ${activeCuratedTab === tab.id ? 'is-active' : ''}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <Link
                to={
                  activeCuratedTab === 'fashion'
                    ? '/fashion'
                    : activeCuratedTab === 'beauty'
                      ? '/beauty'
                      : '/shop'
                }
                className="moises-section__link"
              >
                <span>
                  {activeCuratedTab === 'fashion'
                    ? 'View All Fashion'
                    : activeCuratedTab === 'beauty'
                      ? 'View All Beauty'
                      : 'View All Pieces'}
                </span>
                <ArrowRight size={15} className="moises-cta-arrow" />
              </Link>
            </div>
          }
        />

        {loading ? (
          <LoadingSkeleton variant="grid" count={curatedCount} />
        ) : (
          <div ref={curatedGridRef} className="moises-home-grid">
            {curatedItems.map((product) => (
              <ProductCard key={`${activeCuratedTab}-${product._id}`} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 3. DEDICATED LOOKBOOK & EDITORIAL STORYTELLING -> SHOPPING */}
      <LookbookSection
        products={lookbookProductsPool}
        campaignSlots={feedConfig?.featuredCampaign || []}
        loading={loading}
      />

      {/* 4. POST-LOOKBOOK DUAL OPPOSING SCROLL PRODUCT TRACKS (L->R & R->L) */}
      <section id="gallery" className="moises-showcase" aria-label="Curated products in motion">
        {!loading && topRowItems.length > 0 && (
          <div
            className="moises-track-viewport"
            onMouseEnter={() => {
              hoverSlowRef.current.top = true;
            }}
            onMouseLeave={() => {
              hoverSlowRef.current.top = false;
            }}
          >
            <div ref={topTrackRef} className="moises-track">
              {[...topRowItems, ...topRowItems].map((product, idx) => (
                <TrackTile
                  key={`top-${product._id}-${idx}`}
                  product={product}
                  verticalOffset={TOP_OFFSETS[idx % TOP_OFFSETS.length]}
                  onQuickAdd={handleQuickAddTrack}
                />
              ))}
            </div>
          </div>
        )}

        {/* Centered Editorial Bridge */}
        <div ref={galleryCenterRef} className="moises-gallery-bridge">
          <div className="moises-gallery-bridge__emblem" aria-hidden="true">
            <span />
          </div>

          <SplitText
            text="You will find your signature style"
            as="h2"
            className="moises-gallery-bridge__title"
            triggerOnScroll
            stagger={0.05}
          />

          <BlurText
            text="Dive into a living gallery of fashion silhouettes and luminous beauty essentials gliding seamlessly across seasons."
            as="p"
            className="moises-gallery-bridge__subtitle"
            triggerOnScroll
            delay={0.12}
          />

          <div className="moises-gallery-bridge__actions">
            <AnimatedButton variant="primary" onClick={() => navigate('/shop')}>
              <span>Explore All Pieces</span>
              <ArrowRight size={16} strokeWidth={1.75} className="moises-cta-arrow" />
            </AnimatedButton>
          </div>
        </div>

        {!loading && bottomRowItems.length > 0 && (
          <div
            className="moises-track-viewport"
            onMouseEnter={() => {
              hoverSlowRef.current.bottom = true;
            }}
            onMouseLeave={() => {
              hoverSlowRef.current.bottom = false;
            }}
          >
            <div ref={bottomTrackRef} className="moises-track">
              {[...bottomRowItems, ...bottomRowItems].map((product, idx) => (
                <TrackTile
                  key={`bottom-${product._id}-${idx}`}
                  product={product}
                  verticalOffset={BOTTOM_OFFSETS[idx % BOTTOM_OFFSETS.length]}
                  onQuickAdd={handleQuickAddTrack}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 5. BOTTOM FEATURED ONE PRODUCT SPOTLIGHT */}
      <section id="featured-piece" ref={featuredSectionRef} className="moises-featured-section">
        {loading ? (
          <LoadingSkeleton variant="card" />
        ) : (
          featuredProduct && (
            <>
              <div className="moises-featured-section__header">
                <div>
                  <p className="moises-section__eyebrow">Seasonal Spotlight</p>
                  <SplitText
                    text="Featured Piece"
                    as="h2"
                    className="moises-section__title"
                    triggerOnScroll
                    stagger={0.05}
                  />
                </div>

                <div className="moises-featured-switcher">
                  <span className="moises-featured-switcher__count tabular-nums">
                    {String(featuredIndex + 1).padStart(2, '0')} /{' '}
                    {String(featuredPool.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    aria-label="Previous featured piece"
                    onClick={() => handleCycleFeatured(-1)}
                    className="moises-circle-btn"
                  >
                    <ArrowLeft size={16} strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next featured piece"
                    onClick={() => handleCycleFeatured(1)}
                    className="moises-circle-btn"
                  >
                    <ArrowRight size={16} strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              <div className="moises-featured-card">
                <SpotlightCard className="moises-featured-card__media">
                  <Link
                    to={`/product/${featuredProduct._id}`}
                    className="moises-featured-card__img-link"
                  >
                    {featuredImageSrc && !featuredImgError ? (
                      <img
                        key={featuredProduct._id}
                        src={featuredImageSrc}
                        alt={featuredProduct.name}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => setFeaturedImgError(true)}
                        className="moises-featured-card__img"
                      />
                    ) : (
                      <div className="moises-product-card__fallback">
                        <span className="moises-product-card__fallback-cat">
                          {featuredProduct.category}
                        </span>
                        <span className="moises-product-card__fallback-title">
                          {featuredProduct.name}
                        </span>
                      </div>
                    )}
                  </Link>
                </SpotlightCard>

                <div className="moises-featured-card__details">
                  <div className="moises-featured-card__meta">
                    <span>{featuredProduct.category}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        featuredProduct.stock <= 0
                          ? 'is-out-of-stock'
                          : featuredProduct.stock <= 5
                            ? 'is-low-stock'
                            : ''
                      }
                    >
                      {featuredProduct.stock <= 0
                        ? 'Out of Stock'
                        : featuredProduct.stock <= 5
                          ? `Low Stock — Only ${featuredProduct.stock} left`
                          : `${featuredProduct.stock} in stock`}
                    </span>
                  </div>

                  <h3 className="moises-featured-card__title">{featuredProduct.name}</h3>

                  <div className="moises-featured-card__price-row">
                    <span className="moises-featured-card__price tabular-nums">
                      ₹{Number(featuredProduct.price || 0).toLocaleString()}
                    </span>

                    {featuredProduct.numReviews > 0 && (
                      <span className="moises-featured-card__rating tabular-nums">
                        <Star size={14} fill="#B68A45" color="#B68A45" />
                        <span>{Number(featuredProduct.ratings || 0).toFixed(1)}</span>
                        <span className="moises-product-card__reviews">
                          ({featuredProduct.numReviews} reviews)
                        </span>
                      </span>
                    )}
                  </div>

                  <p className="moises-featured-card__desc">{featuredProduct.description}</p>

                  {featuredProduct.category === 'fashion' && (
                    <div className="moises-featured-card__sizes">
                      <div className="moises-featured-card__size-header">
                        <span className="moises-featured-card__size-label">Size</span>
                        <button
                          type="button"
                          onClick={() =>
                            openSizeGuide({
                              initialTab: 'clothing',
                              currentSize: selectedSize,
                              productName: featuredProduct.name,
                              onApplySize: (sz) => setSelectedSize(sz),
                            })
                          }
                          className="moises-pdp__fit-trigger"
                        >
                          <Ruler size={13} strokeWidth={1.85} aria-hidden="true" />
                          <span>Fit Guide</span>
                        </button>
                      </div>
                      <div className="moises-featured-card__size-list">
                        {['S', 'M', 'L', 'XL'].map((size) => (
                          <button
                            key={size}
                            type="button"
                            onClick={() => setSelectedSize(size)}
                            className={`moises-size-btn ${selectedSize === size ? 'is-active' : ''}`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="moises-featured-card__actions">
                    <AnimatedButton
                      variant="primary"
                      disabled={featuredProduct.stock === 0}
                      onClick={handleFeaturedAddToCart}
                    >
                      <ShoppingBag size={16} strokeWidth={1.75} />
                      <span>{featuredProduct.stock === 0 ? 'Sold Out' : 'Add to Bag'}</span>
                    </AnimatedButton>

                    <WishlistHeartButton
                      size="lg"
                      checked={isFeaturedWishlisted}
                      ariaLabel={
                        isFeaturedWishlisted ? 'Remove from wishlist' : 'Save to wishlist'
                      }
                      onToggle={handleFeaturedWishlist}
                      className="moises-featured-wish-btn"
                    />
                  </div>

                  <div className="moises-featured-card__footer">
                    <Link
                      to={`/product/${featuredProduct._id}`}
                      className="moises-featured-card__more"
                    >
                      <span>View Full Details</span>
                      <ArrowRight size={15} className="moises-cta-arrow" />
                    </Link>

                    <Link to="/shop" className="moises-featured-card__more">
                      <span>Browse Full Catalog</span>
                      <ArrowRight size={15} className="moises-cta-arrow" />
                    </Link>
                  </div>
                </div>
              </div>
            </>
          )
        )}
      </section>
    </div>
  );
}

export default Home;