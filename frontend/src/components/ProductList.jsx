import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  SlidersHorizontal,
  LayoutGrid,
  Columns3,
  List as ListIcon,
  X,
  PackageSearch,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import { gsap, initAnimationEngine, isReducedMotionPreferred } from '../lib/animationEngine';
import { buildPageSequence, computePaginationTrackScrollLeft } from '../lib/pagination';
import { getCatalogViewportConfig, computeSmartGridPlacement } from '../lib/catalogLayout';
import ProductCard from './ProductCard';
import SplitText from './reactbits/SplitText';
import { getLenisInstance } from '../hooks/useLenisScroll';
import {
  LoadingSkeleton,
  EmptyState,
  Button,
  SearchBar,
  Drawer,
} from './ui';

initAnimationEngine();

function ProductList({ category }) {
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  const [searchParams, setSearchParams] = useSearchParams();
  const page = Number(searchParams.get('page')) || 1;
  const searchKeyword = searchParams.get('search') || '';
  const [searchDraft, setSearchDraft] = useState(searchKeyword);
  const [prevSearchKeyword, setPrevSearchKeyword] = useState(searchKeyword);
  const [reloadTick, setReloadTick] = useState(0);

  if (prevSearchKeyword !== searchKeyword) {
    setPrevSearchKeyword(searchKeyword);
    setSearchDraft(searchKeyword);
  }

  const [selectedSubCategory, setSelectedSubCategory] = useState('all');
  const activeCategory = category === 'all' ? selectedSubCategory : category;
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('featured');
  const [viewDensity, setViewDensity] = useState('4col'); // '3col' | '4col' | 'list'
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );

  const gridRef = useRef(null);
  const paginationTrackRef = useRef(null);
  const activePageBtnRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleResize = () => setViewportWidth(window.innerWidth || 1440);
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const trimmedDraft = searchDraft.trim();
    const trimmedActive = searchKeyword.trim();
    if (trimmedDraft === trimmedActive) return undefined;

    const timerId = window.setTimeout(() => {
      const nextParams = new URLSearchParams(searchParams);
      if (trimmedDraft) {
        nextParams.set('search', trimmedDraft);
      } else {
        nextParams.delete('search');
      }
      nextParams.set('page', '1');
      setSearchParams(nextParams, { replace: true });
    }, 260);

    return () => window.clearTimeout(timerId);
  }, [searchDraft, searchKeyword, searchParams, setSearchParams]);

  const viewportConfig = useMemo(
    () => getCatalogViewportConfig({ width: viewportWidth, viewDensity }),
    [viewportWidth, viewDensity]
  );

  useEffect(() => {
    let cancelled = false;

    const loadProducts = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setFetchError('');

      try {
        let apiUrl = `/api/products?pageNumber=${page}&pageSize=${viewportConfig.pageSize}`;
        if (activeCategory !== 'all') {
          apiUrl += `&category=${activeCategory}`;
        }
        if (searchKeyword) {
          apiUrl += `&keyword=${encodeURIComponent(searchKeyword)}`;
        }

        const response = await fetch(apiUrl);
        if (!response.ok) {
          throw new Error('Unable to load catalog right now.');
        }
        const data = await response.json();
        if (cancelled) return;

        setAllProducts(data.products || []);
        setTotalPages(data.pages || 1);
        setTotalProducts(data.totalProducts || (data.products ? data.products.length : 0));
      } catch (error) {
        if (!cancelled) {
          setFetchError(error?.message || 'Failed to load products.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [page, activeCategory, searchKeyword, reloadTick, viewportConfig.pageSize]);

  const handleRetryFetch = useCallback(() => {
    setReloadTick((n) => n + 1);
  }, []);

  const displayedProducts = useMemo(() => {
    const filtered = allProducts.filter((product) => {
      if (minPrice && product.price < Number(minPrice)) return false;
      if (maxPrice && product.price > Number(maxPrice)) return false;
      if (minRating && (product.ratings || 0) < minRating) return false;
      if (inStockOnly && product.stock <= 0) return false;
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'rating') {
      return [...filtered].sort((a, b) => (b.ratings || 0) - (a.ratings || 0));
    }
    return filtered;
  }, [allProducts, minPrice, maxPrice, minRating, inStockOnly, sortBy]);

  const smartPlacements = useMemo(() => {
    if (!viewportConfig.isLargerScreen) return null;
    return computeSmartGridPlacement(displayedProducts.length, viewportConfig.columns);
  }, [viewportConfig.isLargerScreen, viewportConfig.columns, displayedProducts.length]);

  useEffect(() => {
    const track = paginationTrackRef.current;
    const activeBtn = activePageBtnRef.current;
    if (!track || !activeBtn) return;

    const targetLeft = computePaginationTrackScrollLeft({
      itemLeft: activeBtn.offsetLeft,
      itemWidth: activeBtn.offsetWidth,
      trackScrollLeft: track.scrollLeft,
      trackClientWidth: track.clientWidth,
    });

    if (Math.abs(targetLeft - track.scrollLeft) > 1) {
      track.scrollTo({
        left: targetLeft,
        behavior: isReducedMotionPreferred() ? 'auto' : 'smooth',
      });
    }
  }, [page, totalPages, viewportWidth]);

  useEffect(() => {
    if (loading || !gridRef.current || isReducedMotionPreferred()) return undefined;

    const ctx = gsap.context(() => {
      const cards = gridRef.current.querySelectorAll('.moises-product-card');
      if (!cards.length) return;
      gsap.fromTo(
        cards,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.04,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );
    }, gridRef);

    return () => ctx.revert();
  }, [loading, displayedProducts.length, page, activeCategory, sortBy, viewDensity]);

  const handleCategorySwitch = (nextCat) => {
    setSelectedSubCategory(nextCat);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('page', '1');
    setSearchParams(nextParams);
  };

  const handleSearchSubmit = (val) => {
    const trimmed = (val ?? searchDraft).trim();
    const nextParams = new URLSearchParams(searchParams);
    if (trimmed) {
      nextParams.set('search', trimmed);
    } else {
      nextParams.delete('search');
    }
    nextParams.set('page', '1');
    setSearchParams(nextParams);
  };

  const handleClearSearch = () => {
    setSearchDraft('');
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('search');
    nextParams.set('page', '1');
    setSearchParams(nextParams);
  };

  const handleClearFilters = () => {
    setMinPrice('');
    setMaxPrice('');
    setMinRating(0);
    setInStockOnly(false);
    setSortBy('featured');
    if (category === 'all') {
      setSelectedSubCategory('all');
    }
    if (searchKeyword) {
      handleClearSearch();
    }
  };

  const handlePageChange = (targetPage) => {
    if (targetPage < 1 || targetPage > totalPages) return;
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', String(targetPage));
    setSearchParams(newParams);
    const lenis = getLenisInstance();
    if (lenis) {
      lenis.scrollTo(0);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  let pageTitle = 'Shop All';
  let eyebrowText = 'Full Catalog';
  if (searchKeyword) {
    pageTitle = `Results for "${searchKeyword}"`;
    eyebrowText = 'Catalog Search';
  } else if (activeCategory === 'fashion') {
    pageTitle = 'Fashion Collection';
    eyebrowText = 'Tailored Silhouettes & Eveningwear';
  } else if (activeCategory === 'beauty') {
    pageTitle = 'Beauty Essentials';
    eyebrowText = 'Botanical & Clinical Skincare';
  }

  const hasActiveFilters =
    Boolean(minPrice) ||
    Boolean(maxPrice) ||
    minRating > 0 ||
    inStockOnly ||
    Boolean(searchKeyword) ||
    (category === 'all' && activeCategory !== 'all');

  const activeFilterTags = [
    ...(searchKeyword
      ? [{ key: 'search', label: `Search: ${searchKeyword}`, onRemove: handleClearSearch }]
      : []),
    ...(category === 'all' && activeCategory !== 'all'
      ? [
          {
            key: 'cat',
            label: `Category: ${activeCategory}`,
            onRemove: () => handleCategorySwitch('all'),
          },
        ]
      : []),
    ...(minPrice
      ? [{ key: 'min', label: `Min ₹${minPrice}`, onRemove: () => setMinPrice('') }]
      : []),
    ...(maxPrice
      ? [{ key: 'max', label: `Max ₹${maxPrice}`, onRemove: () => setMaxPrice('') }]
      : []),
    ...(minRating > 0
      ? [{ key: 'rating', label: `${minRating}★ & Up`, onRemove: () => setMinRating(0) }]
      : []),
    ...(inStockOnly
      ? [{ key: 'stock', label: 'In Stock Only', onRemove: () => setInStockOnly(false) }]
      : []),
  ];

  const renderFilterGroups = () => (
    <>
      <div className="moises-sidebar__group">
        <h3>Availability</h3>
        <label className="moises-rating-option">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
          />
          <span>In Stock Only</span>
        </label>
      </div>

      <div className="moises-sidebar__group">
        <h3>Price Range (₹)</h3>
        <div className="moises-price-inputs">
          <input
            type="number"
            min="0"
            placeholder="Min"
            aria-label="Minimum price"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="moises-price-field"
          />
          <span className="moises-price-dash">–</span>
          <input
            type="number"
            min="0"
            placeholder="Max"
            aria-label="Maximum price"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="moises-price-field"
          />
        </div>

        <div className="moises-price-presets">
          {[
            { label: 'Under ₹1,500', min: '', max: '1500' },
            { label: '₹1,500 – ₹3,500', min: '1500', max: '3500' },
            { label: '₹3,500+', min: '3500', max: '' },
          ].map((preset) => {
            const isSelected = minPrice === preset.min && maxPrice === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                className={isSelected ? 'is-active' : ''}
                onClick={() => {
                  setMinPrice(preset.min);
                  setMaxPrice(preset.max);
                }}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="moises-sidebar__group">
        <h3>Customer Reviews</h3>
        <div className="moises-rating-options">
          {[
            { value: 4, label: '4★ & Up' },
            { value: 3, label: '3★ & Up' },
            { value: 0, label: 'Any Rating' },
          ].map((opt) => (
            <label key={opt.value} className="moises-rating-option">
              <input
                type="radio"
                name="rating"
                checked={minRating === opt.value}
                onChange={() => setMinRating(opt.value)}
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      <Button
        variant="secondary"
        size="md"
        fullWidth
        onClick={handleClearFilters}
        disabled={!hasActiveFilters && sortBy === 'featured'}
      >
        Clear All Filters
      </Button>
    </>
  );

  return (
    <div className="moises-catalog">
      {/* EDITORIAL CATALOG HEADER */}
      <header className="moises-catalog__banner">
        <div className="vanta-bg-layer is-static-fallback" aria-hidden="true" />
        <div className="moises-catalog__banner-inner">
          <p className="moises-section__eyebrow">{eyebrowText}</p>
          <SplitText
            text={pageTitle}
            as="h1"
            className="moises-catalog__title"
            stagger={0.05}
          />
          <p className="moises-catalog__count">
            Showing <span className="tabular-nums">{displayedProducts.length}</span> of{' '}
            <span className="tabular-nums">{totalProducts}</span> curated pieces
          </p>
        </div>
      </header>

      <div className="moises-catalog__shell">
        {/* TOP TOOLBAR */}
        <div className="moises-toolbar">
          <div className="moises-toolbar__left">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="moises-toolbar__filter-toggle"
            >
              <SlidersHorizontal size={15} />
              <span>Filters{activeFilterTags.length > 0 ? ` (${activeFilterTags.length})` : ''}</span>
            </button>

            {category === 'all' && (
              <div className="moises-segmented" role="tablist" aria-label="Category filter">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'fashion', label: 'Fashion' },
                  { id: 'beauty', label: 'Beauty' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === tab.id}
                    onClick={() => handleCategorySwitch(tab.id)}
                    className={`moises-segmented__btn ${activeCategory === tab.id ? 'is-active' : ''}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setInStockOnly((prev) => !prev)}
              className={`moises-stock-toggle ${inStockOnly ? 'is-active' : ''}`}
            >
              In Stock Only
            </button>
          </div>

          <div className="moises-toolbar__right">
            <div className="moises-toolbar__search">
              <SearchBar
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                onSubmit={handleSearchSubmit}
                onClear={handleClearSearch}
                placeholder="Search catalog..."
              />
            </div>

            <label className="moises-sort-label">
              <span>Sort</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="moises-sort-select"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </label>

            <div className="moises-density-switch" aria-label="Grid layout">
              <button
                type="button"
                aria-label="3 column grid"
                title="3 Column Grid"
                onClick={() => setViewDensity('3col')}
                className={`moises-density-btn ${viewDensity === '3col' ? 'is-active' : ''}`}
              >
                <Columns3 size={16} />
              </button>
              <button
                type="button"
                aria-label="4 column grid"
                title="4 Column Grid"
                onClick={() => setViewDensity('4col')}
                className={`moises-density-btn ${viewDensity === '4col' ? 'is-active' : ''}`}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                aria-label="List view"
                title="List View"
                onClick={() => setViewDensity('list')}
                className={`moises-density-btn ${viewDensity === 'list' ? 'is-active' : ''}`}
              >
                <ListIcon size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* ACTIVE FILTER SUMMARY STRIP */}
        {activeFilterTags.length > 0 && (
          <div className="moises-active-filters" aria-label="Active filters">
            <span className="moises-active-filters__label">Active:</span>
            {activeFilterTags.map((tag) => (
              <button
                key={tag.key}
                type="button"
                onClick={tag.onRemove}
                className="moises-active-filter-chip"
              >
                <span>{tag.label}</span>
                <X size={12} strokeWidth={2} aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={handleClearFilters}
              className="moises-active-filters__clear"
            >
              Clear all
            </button>
          </div>
        )}

        <div className="moises-catalog__layout">
          {/* DESKTOP STICKY SIDEBAR FILTERS */}
          <aside className="moises-sidebar" aria-label="Catalog filters">
            <div className="moises-sidebar__header">
              <h2>Refine</h2>
            </div>
            {renderFilterGroups()}
          </aside>

          {/* MOBILE / TABLET FILTER DRAWER */}
          <Drawer
            isOpen={mobileFiltersOpen}
            onClose={() => setMobileFiltersOpen(false)}
            title="Refine Collection"
            side="left"
            footer={
              <Button
                variant="primary"
                size="md"
                fullWidth
                onClick={() => setMobileFiltersOpen(false)}
              >
                View {displayedProducts.length} Pieces
              </Button>
            }
          >
            {renderFilterGroups()}
          </Drawer>

          {/* PRODUCT GRID / LIST */}
          <div className="moises-catalog__main">
            {loading ? (
              <LoadingSkeleton variant="grid" count={6} />
            ) : fetchError ? (
              <EmptyState
                icon={<AlertCircle size={24} strokeWidth={1.6} />}
                title="Unable to load collection"
                description={fetchError}
                action={
                  <Button variant="primary" size="md" onClick={handleRetryFetch}>
                    Try Again
                  </Button>
                }
              />
            ) : displayedProducts.length === 0 ? (
              <EmptyState
                icon={<PackageSearch size={24} strokeWidth={1.6} />}
                title="No pieces match your selection."
                description="Try widening your price range, switching categories, or clearing your active filters."
                action={
                  <Button variant="primary" size="md" onClick={handleClearFilters}>
                    Reset Filters
                  </Button>
                }
              />
            ) : (
              <div
                ref={gridRef}
                className={`moises-product-grid ${
                  viewDensity === 'list'
                    ? 'is-list'
                    : viewDensity === '4col'
                      ? 'is-4col'
                      : 'is-3col'
                }`}
              >
                {displayedProducts.map((product, idx) => {
                  const placement = smartPlacements ? smartPlacements[idx] : null;
                  const useListLayout =
                    viewDensity === 'list' || Boolean(placement?.isWideRow);
                  const rowCols = placement
                    ? Math.max(1, Math.round(60 / placement.colSpan))
                    : undefined;
                  return (
                    <ProductCard
                      key={product._id}
                      product={product}
                      layout={useListLayout ? 'list' : 'grid'}
                      className={placement?.isWideRow ? 'moises-product-card--smart-row' : ''}
                      style={rowCols ? { '--smart-row-cols': rowCols } : undefined}
                    />
                  );
                })}
              </div>
            )}

            {totalPages > 1 && displayedProducts.length > 0 && (
              <nav className="moises-pagination" aria-label="Catalog pagination">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => handlePageChange(page - 1)}
                  className="moises-pagination__btn moises-pagination__arrow"
                >
                  <ChevronLeft size={16} />
                </button>

                <div
                  ref={paginationTrackRef}
                  className="moises-pagination__track"
                  role="group"
                  aria-label="Page numbers"
                >
                  {buildPageSequence(totalPages).map((item) => (
                    <button
                      key={item.key}
                      ref={page === item.page ? activePageBtnRef : null}
                      type="button"
                      onClick={() => handlePageChange(item.page)}
                      aria-current={page === item.page ? 'page' : undefined}
                      className={`moises-pagination__btn ${page === item.page ? 'is-active' : ''}`}
                    >
                      {item.page}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  aria-label="Next page"
                  disabled={page >= totalPages}
                  onClick={() => handlePageChange(page + 1)}
                  className="moises-pagination__btn moises-pagination__arrow"
                >
                  <ChevronRight size={16} />
                </button>
              </nav>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductList;