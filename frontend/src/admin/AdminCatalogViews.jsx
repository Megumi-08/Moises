import { useState, useMemo } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  Package,
  Layers,
  AlertTriangle,
  ArrowUpRight,
  Check,
  Search,
} from 'lucide-react';
import { LoadingSkeleton, EmptyState } from '../components/ui';
import AdminErrorBanner from './AdminErrorBanner';

function Thumb({ src, name }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="moises-admin-thumb moises-admin-thumb--fallback" aria-hidden="true">
        {(name || 'M').slice(0, 1).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="moises-admin-thumb"
    />
  );
}

/* =========================================
   PRODUCTS MANAGEMENT PAGE
   ========================================= */
export function AdminProductsView({
  products = [],
  loading,
  error,
  isAuthError,
  onRetry,
  onReauth,
  pages,
  currentPage,
  onPageChange,
  searchQuery,
  onOpenCreate,
  onEditProduct,
  onDeleteProduct,
  lowStockThreshold = 10,
  initialCategory = 'all',
}) {
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [stockFilter, setStockFilter] = useState('all');
  const [localSearch, setLocalSearch] = useState('');

  const categories = useMemo(() => {
    const set = new Set(['fashion', 'beauty']);
    products.forEach((p) => {
      if (p.category) set.add(String(p.category).toLowerCase());
    });
    return ['all', ...Array.from(set)];
  }, [products]);

  const effectiveQuery = (localSearch || searchQuery || '').trim().toLowerCase();

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const cat = String(p.category || '').toLowerCase();
      if (categoryFilter !== 'all' && cat !== categoryFilter) return false;
      const stock = Number(p.stock || 0);
      if (stockFilter === 'out' && stock > 0) return false;
      if (stockFilter === 'low' && (stock <= 0 || stock > lowStockThreshold)) return false;
      if (stockFilter === 'in' && stock <= 0) return false;
      if (effectiveQuery) {
        return (
          (p.name || '').toLowerCase().includes(effectiveQuery) ||
          cat.includes(effectiveQuery) ||
          String(p._id || '').toLowerCase().includes(effectiveQuery)
        );
      }
      return true;
    });
  }, [products, categoryFilter, stockFilter, effectiveQuery, lowStockThreshold]);

  return (
    <div className="moises-admin-stack">
      <div className="moises-admin-page-head">
        <div>
          <h1 className="moises-admin-page-head__title">Products</h1>
          <p className="moises-admin-page-head__sub tabular-nums">
            Showing {filtered.length} of {products.length} items on page {currentPage}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenCreate()}
          className="moises-admin-btn moises-admin-btn--primary"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Add Product</span>
        </button>
      </div>

      <AdminErrorBanner
        error={error}
        isAuthError={isAuthError}
        onRetry={onRetry}
        onReauth={onReauth}
      />

      {/* Filters Toolbar */}
      <div className="moises-admin-toolbar">
        <div className="moises-admin-toolbar__search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filter products by name, category, or ID..."
            aria-label="Filter products"
          />
        </div>

        <div className="moises-admin-toolbar__filters">
          <div className="moises-admin-segmented" role="group" aria-label="Category filter">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`moises-admin-segmented__btn ${
                  categoryFilter === cat ? 'is-active' : ''
                }`}
              >
                {cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}
              </button>
            ))}
          </div>

          <select
            aria-label="Stock status filter"
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="moises-admin-select"
          >
            <option value="all">All Stock</option>
            <option value="in">In Stock</option>
            <option value="low">Low Stock (≤{lowStockThreshold})</option>
            <option value="out">Out of Stock</option>
          </select>
        </div>
      </div>

      <section className="moises-admin-pane">
        {loading ? (
          <LoadingSkeleton count={6} height="34px" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No matching products"
            description="Adjust your search or filters, or create a new catalog item."
            actionLabel="Add Product"
            onAction={() => onOpenCreate()}
          />
        ) : (
          <>
            <div className="moises-admin-table-wrap moises-admin-desktop-only">
              <table className="moises-admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th className="is-right">Price</th>
                    <th>Stock</th>
                    <th className="is-right">Rating</th>
                    <th className="is-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((product) => {
                    const img =
                      product.images && product.images.length > 0
                        ? product.images[0]
                        : product.image;
                    const stock = Number(product.stock || 0);
                    return (
                      <tr key={product._id}>
                        <td>
                          <div className="moises-admin-product-cell">
                            <Thumb src={img} name={product.name} />
                            <div>
                              <div className="moises-admin-cell-primary">{product.name}</div>
                              <div className="moises-admin-cell-sub tabular-nums">
                                #{String(product._id).slice(-6).toUpperCase()}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="moises-admin-cap">{product.category}</td>
                        <td className="is-right tabular-nums moises-admin-cell-strong">
                          ₹{Number(product.price || 0).toLocaleString()}
                        </td>
                        <td>
                          <span
                            className={`moises-admin-status-tag ${
                              stock <= 0
                                ? 'is-danger'
                                : stock <= lowStockThreshold
                                ? 'is-warn'
                                : 'is-success'
                            }`}
                          >
                            <span className="moises-admin-status-dot" aria-hidden="true" />
                            <span className="tabular-nums">
                              {stock <= 0 ? 'Out of stock' : `${stock} units`}
                            </span>
                          </span>
                        </td>
                        <td className="is-right tabular-nums moises-admin-cell-sub">
                          {product.numReviews > 0
                            ? `${Number(product.ratings || 0).toFixed(1)} (${product.numReviews})`
                            : 'No reviews'}
                        </td>
                        <td className="is-right">
                          <div className="moises-admin-row-actions">
                            <button
                              type="button"
                              onClick={() => onEditProduct(product)}
                              className="moises-admin-icon-action"
                              aria-label={`Edit ${product.name}`}
                            >
                              <Edit size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteProduct(product._id)}
                              className="moises-admin-icon-action is-danger"
                              aria-label={`Delete ${product.name}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="moises-admin-mobile-cards">
              {filtered.map((product) => {
                const img =
                  product.images && product.images.length > 0
                    ? product.images[0]
                    : product.image;
                const stock = Number(product.stock || 0);
                return (
                  <article key={product._id} className="moises-admin-mobile-card">
                    <div className="moises-admin-product-cell">
                      <Thumb src={img} name={product.name} />
                      <div className="moises-admin-list__info">
                        <div className="moises-admin-cell-primary">{product.name}</div>
                        <div className="moises-admin-cell-sub moises-admin-cap tabular-nums">
                          {product.category} · ₹{Number(product.price || 0).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="moises-admin-mobile-card__foot">
                      <span
                        className={`moises-admin-status-tag ${
                          stock <= 0
                            ? 'is-danger'
                            : stock <= lowStockThreshold
                            ? 'is-warn'
                            : 'is-success'
                        }`}
                      >
                        <span className="moises-admin-status-dot" aria-hidden="true" />
                        <span className="tabular-nums">
                          {stock <= 0 ? 'Out of stock' : `${stock} in stock`}
                        </span>
                      </span>
                      <div className="moises-admin-row-actions">
                        <button
                          type="button"
                          onClick={() => onEditProduct(product)}
                          className="moises-admin-mini-btn"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProduct(product._id)}
                          className="moises-admin-mini-btn is-danger"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      {pages > 1 && (
        <div className="moises-admin-pagination" role="navigation" aria-label="Product pages">
          {Array.from({ length: pages }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => onPageChange(num)}
              className={`moises-admin-page-btn ${currentPage === num ? 'is-active' : ''}`}
            >
              {num}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================
   CATEGORIES MANAGEMENT PAGE
   ========================================= */
export function AdminCategoriesView({
  categories = [],
  fallbackProducts = [],
  lowStockThreshold = 10,
  loading,
  error,
  isAuthError,
  onRetry,
  onReauth,
  onCreateInCategory,
  onOpenProductsForCategory,
}) {
  const displayCategories = useMemo(() => {
    if (categories.length > 0) return categories;
    if (!fallbackProducts.length) return [];
    const grouped = new Map();
    fallbackProducts.forEach((p) => {
      const cat = String(p.category || 'general').toLowerCase();
      if (!grouped.has(cat)) {
        grouped.set(cat, {
          category: cat,
          productCount: 0,
          totalStock: 0,
          inventoryValue: 0,
          revenue: 0,
          unitsSold: 0,
          lowStockCount: 0,
        });
      }
      const entry = grouped.get(cat);
      const stock = Number(p.stock || 0);
      const price = Number(p.price || 0);
      entry.productCount += 1;
      entry.totalStock += stock;
      entry.inventoryValue += stock * price;
      if (stock <= lowStockThreshold) entry.lowStockCount += 1;
    });
    return Array.from(grouped.values());
  }, [categories, fallbackProducts, lowStockThreshold]);

  return (
    <div className="moises-admin-stack">
      <div className="moises-admin-page-head">
        <div>
          <h1 className="moises-admin-page-head__title">Categories</h1>
          <p className="moises-admin-page-head__sub">
            Catalog distribution, stock valuation, and sales performance by department
          </p>
        </div>
        <button
          type="button"
          onClick={() => onCreateInCategory('fashion')}
          className="moises-admin-btn moises-admin-btn--primary"
        >
          <Plus size={16} aria-hidden="true" />
          <span>New Product</span>
        </button>
      </div>

      <AdminErrorBanner
        error={error}
        isAuthError={isAuthError}
        onRetry={onRetry}
        onReauth={onReauth}
      />

      {loading && displayCategories.length === 0 ? (
        <div className="moises-admin-cat-grid">
          {[1, 2].map((i) => (
            <div key={i} className="moises-admin-pane">
              <LoadingSkeleton count={4} height="22px" />
            </div>
          ))}
        </div>
      ) : displayCategories.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No categories found"
          description="Categories appear automatically when products are added to the catalog."
          actionLabel="Add First Product"
          onAction={() => onCreateInCategory('fashion')}
        />
      ) : (
        <>
          <div className="moises-admin-cat-grid">
            {displayCategories.map((cat) => (
              <article key={cat.category} className="moises-admin-pane moises-admin-cat-card">
                <div className="moises-admin-cat-card__top">
                  <div>
                    <p className="moises-admin-cell-sub">Department</p>
                    <h2 className="moises-admin-cat-card__title">{cat.category}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenProductsForCategory(cat.category)}
                    className="moises-admin-text-btn"
                  >
                    <span>Browse SKUs</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                </div>

                <dl className="moises-admin-cat-stats">
                  <div>
                    <dt>Active SKUs</dt>
                    <dd className="tabular-nums">{cat.productCount}</dd>
                  </div>
                  <div>
                    <dt>Stock Units</dt>
                    <dd className="tabular-nums">{cat.totalStock.toLocaleString()}</dd>
                  </div>
                  <div>
                    <dt>Inventory Value</dt>
                    <dd className="tabular-nums">
                      ₹{Math.round(cat.inventoryValue || 0).toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt>Period Revenue</dt>
                    <dd className="tabular-nums">
                      ₹{Math.round(cat.revenue || 0).toLocaleString()}
                    </dd>
                  </div>
                </dl>

                <div className="moises-admin-cat-card__foot">
                  <span className="moises-admin-cell-sub tabular-nums">
                    {cat.unitsSold} units sold · {cat.lowStockCount} low-stock alerts
                  </span>
                  <button
                    type="button"
                    onClick={() => onCreateInCategory(cat.category)}
                    className="moises-admin-mini-btn"
                  >
                    + Add to {cat.category}
                  </button>
                </div>
              </article>
            ))}
          </div>

          <section className="moises-admin-pane">
            <div className="moises-admin-pane__head">
              <div>
                <h2 className="moises-admin-pane__title">Department Ledger</h2>
                <p className="moises-admin-pane__sub">Inventory depth and revenue summary</p>
              </div>
            </div>
            <div className="moises-admin-table-wrap">
              <table className="moises-admin-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th className="is-right">SKUs</th>
                    <th className="is-right">Stock Units</th>
                    <th className="is-right">Low Stock</th>
                    <th className="is-right">Units Sold</th>
                    <th className="is-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {displayCategories.map((cat) => (
                    <tr key={cat.category}>
                      <td className="moises-admin-cap moises-admin-cell-strong">
                        {cat.category}
                      </td>
                      <td className="is-right tabular-nums">{cat.productCount}</td>
                      <td className="is-right tabular-nums">{cat.totalStock}</td>
                      <td className="is-right tabular-nums">{cat.lowStockCount}</td>
                      <td className="is-right tabular-nums">{cat.unitsSold}</td>
                      <td className="is-right tabular-nums moises-admin-cell-strong">
                        ₹{Math.round(cat.revenue || 0).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

/* =========================================
   INVENTORY MANAGEMENT PAGE
   ========================================= */
export function AdminInventoryView({
  products = [],
  loading,
  error,
  isAuthError,
  onRetry,
  onReauth,
  searchQuery,
  lowStockThreshold = 10,
  onUpdateStock,
  onEditProduct,
}) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [localSearch, setLocalSearch] = useState('');
  const [draftStocks, setDraftStocks] = useState({});
  const [savingId, setSavingId] = useState(null);

  const effectiveQuery = (localSearch || searchQuery || '').trim().toLowerCase();

  const summary = useMemo(() => {
    const totalUnits = products.reduce((sum, p) => sum + Number(p.stock || 0), 0);
    const totalValue = products.reduce(
      (sum, p) => sum + Number(p.stock || 0) * Number(p.price || 0),
      0
    );
    const lowCount = products.filter(
      (p) => Number(p.stock || 0) > 0 && Number(p.stock || 0) <= lowStockThreshold
    ).length;
    const outCount = products.filter((p) => Number(p.stock || 0) <= 0).length;
    return { totalUnits, totalValue, lowCount, outCount };
  }, [products, lowStockThreshold]);

  const filtered = useMemo(() => {
    return products
      .filter((p) => {
        const s = Number(p.stock || 0);
        if (statusFilter === 'healthy' && s <= lowStockThreshold) return false;
        if (statusFilter === 'low' && (s <= 0 || s > lowStockThreshold)) return false;
        if (statusFilter === 'out' && s > 0) return false;
        if (effectiveQuery) {
          return (
            (p.name || '').toLowerCase().includes(effectiveQuery) ||
            (p.category || '').toLowerCase().includes(effectiveQuery)
          );
        }
        return true;
      })
      .sort((a, b) => Number(a.stock || 0) - Number(b.stock || 0));
  }, [products, statusFilter, effectiveQuery, lowStockThreshold]);

  const commitStock = async (product, nextValue) => {
    const clamped = Math.max(0, Number(nextValue) || 0);
    setSavingId(product._id);
    await onUpdateStock(product, clamped);
    setDraftStocks((prev) => {
      const next = { ...prev };
      delete next[product._id];
      return next;
    });
    setSavingId(null);
  };

  return (
    <div className="moises-admin-stack">
      <div className="moises-admin-page-head">
        <div>
          <h1 className="moises-admin-page-head__title">Inventory</h1>
          <p className="moises-admin-page-head__sub tabular-nums">
            {summary.totalUnits.toLocaleString()} total units · ₹
            {Math.round(summary.totalValue).toLocaleString()} valuation · {summary.lowCount} low ·{' '}
            {summary.outCount} out of stock
          </p>
        </div>
      </div>

      <AdminErrorBanner
        error={error}
        isAuthError={isAuthError}
        onRetry={onRetry}
        onReauth={onReauth}
      />

      <div className="moises-admin-toolbar">
        <div className="moises-admin-toolbar__search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search SKU or category..."
            aria-label="Search inventory"
          />
        </div>

        <div className="moises-admin-segmented" role="group" aria-label="Inventory health filter">
          {[
            { id: 'all', label: 'All' },
            { id: 'out', label: 'Out of Stock' },
            { id: 'low', label: 'Low Stock' },
            { id: 'healthy', label: 'Healthy' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`moises-admin-segmented__btn ${
                statusFilter === tab.id ? 'is-active' : ''
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <section className="moises-admin-pane">
        {loading ? (
          <LoadingSkeleton count={6} height="34px" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="No matching stock records"
            description="Try switching your stock filter or clearing the search query."
          />
        ) : (
          <>
            <div className="moises-admin-table-wrap moises-admin-desktop-only">
              <table className="moises-admin-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Category</th>
                    <th className="is-right">Unit Price</th>
                    <th>Health</th>
                    <th>Stock Control</th>
                    <th className="is-right">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((product) => {
                    const currentStock = Number(product.stock || 0);
                    const draft =
                      draftStocks[product._id] !== undefined
                        ? draftStocks[product._id]
                        : currentStock;
                    const isDirty = Number(draft) !== currentStock;
                    const img =
                      product.images && product.images.length > 0
                        ? product.images[0]
                        : product.image;

                    return (
                      <tr key={product._id}>
                        <td>
                          <div className="moises-admin-product-cell">
                            <Thumb src={img} name={product.name} />
                            <div className="moises-admin-cell-primary">{product.name}</div>
                          </div>
                        </td>
                        <td className="moises-admin-cap">{product.category}</td>
                        <td className="is-right tabular-nums">
                          ₹{Number(product.price || 0).toLocaleString()}
                        </td>
                        <td>
                          <span
                            className={`moises-admin-status-tag ${
                              currentStock <= 0
                                ? 'is-danger'
                                : currentStock <= lowStockThreshold
                                ? 'is-warn'
                                : 'is-success'
                            }`}
                          >
                            <span className="moises-admin-status-dot" aria-hidden="true" />
                            <span>
                              {currentStock <= 0
                                ? 'Out'
                                : currentStock <= lowStockThreshold
                                ? 'Low'
                                : 'Healthy'}
                            </span>
                          </span>
                        </td>
                        <td>
                          <div className="moises-admin-stock-control">
                            <input
                              type="number"
                              min="0"
                              aria-label={`Stock for ${product.name}`}
                              value={draft}
                              onChange={(e) =>
                                setDraftStocks((prev) => ({
                                  ...prev,
                                  [product._id]: e.target.value,
                                }))
                              }
                              className="moises-admin-stock-input tabular-nums"
                            />
                            <button
                              type="button"
                              disabled={savingId === product._id}
                              onClick={() => commitStock(product, currentStock + 5)}
                              className="moises-admin-mini-btn"
                            >
                              +5
                            </button>
                            {isDirty && (
                              <button
                                type="button"
                                disabled={savingId === product._id}
                                onClick={() => commitStock(product, draft)}
                                className="moises-admin-mini-btn is-solid"
                              >
                                <Check size={13} aria-hidden="true" />
                                <span>Save</span>
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="is-right">
                          <button
                            type="button"
                            onClick={() => onEditProduct(product)}
                            className="moises-admin-mini-btn"
                          >
                            Edit Item
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="moises-admin-mobile-cards">
              {filtered.map((product) => {
                const currentStock = Number(product.stock || 0);
                const draft =
                  draftStocks[product._id] !== undefined
                    ? draftStocks[product._id]
                    : currentStock;
                const isDirty = Number(draft) !== currentStock;
                const img =
                  product.images && product.images.length > 0
                    ? product.images[0]
                    : product.image;

                return (
                  <article key={product._id} className="moises-admin-mobile-card">
                    <div className="moises-admin-product-cell">
                      <Thumb src={img} name={product.name} />
                      <div className="moises-admin-list__info">
                        <div className="moises-admin-cell-primary">{product.name}</div>
                        <div className="moises-admin-cell-sub moises-admin-cap tabular-nums">
                          {product.category} · ₹{Number(product.price || 0).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="moises-admin-mobile-card__foot">
                      <div className="moises-admin-stock-control">
                        <input
                          type="number"
                          min="0"
                          aria-label={`Stock for ${product.name}`}
                          value={draft}
                          onChange={(e) =>
                            setDraftStocks((prev) => ({
                              ...prev,
                              [product._id]: e.target.value,
                            }))
                          }
                          className="moises-admin-stock-input tabular-nums"
                        />
                        <button
                          type="button"
                          disabled={savingId === product._id}
                          onClick={() => commitStock(product, currentStock + 5)}
                          className="moises-admin-mini-btn"
                        >
                          +5
                        </button>
                        {isDirty && (
                          <button
                            type="button"
                            disabled={savingId === product._id}
                            onClick={() => commitStock(product, draft)}
                            className="moises-admin-mini-btn is-solid"
                          >
                            Save
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onEditProduct(product)}
                        className="moises-admin-mini-btn"
                      >
                        Edit
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
