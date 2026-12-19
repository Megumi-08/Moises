import { useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  Download,
  ShoppingBag,
  AlertTriangle,
  Package,
  Check,
  TrendingUp,
} from 'lucide-react';
import {
  RevenueChart,
  OrdersChart,
  KpiSparkline,
  KpiMiniBars,
  KpiRingGauge,
} from './AdminCharts';
import { LoadingSkeleton, EmptyState } from '../components/ui';
import AdminErrorBanner from './AdminErrorBanner';
import { CountUpNumber, RevealHeadline } from './AdminMotion';

const PERIOD_OPTIONS = [
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: '90d', label: '90 Days' },
  { id: 'all', label: 'All Time' },
];

const STATUS_DOT_MAP = {
  Pending: 'is-warn',
  Processing: 'is-info',
  Shipped: 'is-accent',
  Delivered: 'is-success',
};

function ProductThumb({ src, name }) {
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

export default function AdminOverviewSection({
  userInfo,
  storeName,
  period,
  onPeriodChange,
  overview,
  loading,
  error,
  isAuthError,
  onRetry,
  onReauth,
  onNavigate,
  onInspectOrder,
  onStatusChange,
  onEditProduct,
  onExportCsv,
}) {
  const [exported, setExported] = useState(false);

  const metrics = overview?.metrics || {
    totalRevenue: 0,
    totalOrders: 0,
    totalCustomers: 0,
    totalProducts: 0,
    pendingOrders: 0,
    lowStockProducts: 0,
    outOfStockProducts: 0,
    averageOrderValue: 0,
    fulfillmentRate: 0,
  };

  const revenueSeries = overview?.revenueSeries || [];
  const recentOrders = overview?.recentOrders || [];
  const bestSelling = overview?.bestSellingProducts || [];
  const inventoryAlerts = overview?.inventoryAlerts || [];

  const periodLabel = PERIOD_OPTIONS.find((p) => p.id === period)?.label || '30 Days';
  const revenuePoints = revenueSeries.map((r) => Number(r.revenue || 0));
  const orderPoints = revenueSeries.map((r) => Number(r.orders || 0));

  const healthyRatio =
    metrics.totalProducts > 0
      ? (metrics.totalProducts - metrics.lowStockProducts) / metrics.totalProducts
      : 1;

  const handleExport = () => {
    onExportCsv();
    setExported(true);
    window.setTimeout(() => setExported(false), 1600);
  };

  return (
    <div className="moises-admin-stack">
      {/* Welcome & Period Controls Bar (Corbel Structure) */}
      <section className="moises-admin-welcome" aria-label="Dashboard header">
        <div className="moises-admin-welcome__copy">
          <p className="moises-admin-welcome__kicker">{storeName} · Overview</p>
          <RevealHeadline
            text={`Welcome back, ${userInfo?.name?.split(' ')[0] || 'Admin'}`}
            as="h1"
            className="moises-admin-welcome__title"
          />
          <p className="moises-admin-welcome__sub">
            Live storefront revenue, fulfillment activity, and stock levels across {periodLabel.toLowerCase()}.
          </p>
        </div>

        <div className="moises-admin-welcome__controls">
          <div className="moises-admin-segmented" role="tablist" aria-label="Reporting period">
            <span className="moises-admin-segmented__icon" aria-hidden="true">
              <Calendar size={14} />
            </span>
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={period === opt.id}
                onClick={() => onPeriodChange(opt.id)}
                className={`moises-admin-segmented__btn ${period === opt.id ? 'is-active' : ''}`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="moises-admin-welcome__actions">
            <button
              type="button"
              className="moises-admin-btn moises-admin-btn--ghost"
              onClick={() => onNavigate('orders')}
            >
              <ShoppingBag size={15} aria-hidden="true" />
              <span>Open Orders</span>
            </button>
            <button
              type="button"
              className="moises-admin-btn moises-admin-btn--primary"
              onClick={handleExport}
            >
              {exported ? <Check size={15} aria-hidden="true" /> : <Download size={15} aria-hidden="true" />}
              <span>{exported ? 'Exported' : 'Export CSV'}</span>
            </button>
          </div>
        </div>
      </section>

      <AdminErrorBanner
        error={error}
        isAuthError={isAuthError}
        onRetry={onRetry}
        onReauth={onReauth}
      />

      {error && !overview && !loading ? (
        <section className="moises-admin-pane" aria-label="Overview unavailable">
          <EmptyState
            icon={AlertTriangle}
            title="Unable to load store metrics"
            description={error}
            actionLabel={onRetry ? 'Retry' : undefined}
            onAction={onRetry}
          />
        </section>
      ) : (
        <>
          {/* 6 Summary Metric Cards (Real Backend Data Only) */}
          <section className="moises-admin-kpi-grid" aria-label="Key store metrics">
            {loading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="moises-admin-kpi-card">
                  <LoadingSkeleton count={3} height="15px" />
                </div>
              ))
            ) : (
          <>
            <article className="moises-admin-kpi-card">
              <div className="moises-admin-kpi-card__top">
                <span className="moises-admin-kpi-card__label">Total Revenue</span>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="moises-admin-kpi-card__link"
                >
                  <span>Analytics</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </button>
              </div>
              <div className="moises-admin-kpi-card__body">
                <div>
                  <strong className="moises-admin-kpi-card__value tabular-nums">
                    <CountUpNumber value={Math.round(metrics.totalRevenue || 0)} prefix="₹" />
                  </strong>
                  <p className="moises-admin-kpi-card__meta tabular-nums">
                    Avg order ₹{Math.round(metrics.averageOrderValue || 0).toLocaleString()}
                  </p>
                </div>
                <KpiMiniBars values={revenuePoints} color="#1A1A1A" />
              </div>
            </article>

            <article className="moises-admin-kpi-card">
              <div className="moises-admin-kpi-card__top">
                <span className="moises-admin-kpi-card__label">Total Orders</span>
                <button
                  type="button"
                  onClick={() => onNavigate('orders')}
                  className="moises-admin-kpi-card__link"
                >
                  <span>Orders</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </button>
              </div>
              <div className="moises-admin-kpi-card__body">
                <div>
                  <strong className="moises-admin-kpi-card__value tabular-nums">
                    <CountUpNumber value={metrics.totalOrders} />
                  </strong>
                  <p className="moises-admin-kpi-card__meta tabular-nums">
                    {metrics.fulfillmentRate}% fulfilled
                  </p>
                </div>
                <KpiSparkline values={orderPoints} color="#C69749" />
              </div>
            </article>

            <article className="moises-admin-kpi-card">
              <div className="moises-admin-kpi-card__top">
                <span className="moises-admin-kpi-card__label">Total Customers</span>
                <button
                  type="button"
                  onClick={() => onNavigate('customers')}
                  className="moises-admin-kpi-card__link"
                >
                  <span>Directory</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </button>
              </div>
              <div className="moises-admin-kpi-card__body">
                <div>
                  <strong className="moises-admin-kpi-card__value tabular-nums">
                    <CountUpNumber value={metrics.totalCustomers} />
                  </strong>
                  <p className="moises-admin-kpi-card__meta tabular-nums">
                    {metrics.registeredUsers} total accounts
                  </p>
                </div>
                <KpiRingGauge
                  ratio={
                    metrics.registeredUsers > 0
                      ? metrics.totalCustomers / metrics.registeredUsers
                      : 0
                  }
                  color="#1A1A1A"
                />
              </div>
            </article>

            <article className="moises-admin-kpi-card">
              <div className="moises-admin-kpi-card__top">
                <span className="moises-admin-kpi-card__label">Total Products</span>
                <button
                  type="button"
                  onClick={() => onNavigate('products')}
                  className="moises-admin-kpi-card__link"
                >
                  <span>Catalog</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </button>
              </div>
              <div className="moises-admin-kpi-card__body">
                <div>
                  <strong className="moises-admin-kpi-card__value tabular-nums">
                    <CountUpNumber value={metrics.totalProducts} />
                  </strong>
                  <p className="moises-admin-kpi-card__meta tabular-nums">
                    {(overview?.categoryBreakdown || []).length} categories
                  </p>
                </div>
                <KpiRingGauge ratio={healthyRatio} color="#16A34A" />
              </div>
            </article>

            <article className="moises-admin-kpi-card">
              <div className="moises-admin-kpi-card__top">
                <span className="moises-admin-kpi-card__label">Pending Orders</span>
                <button
                  type="button"
                  onClick={() => onNavigate('orders')}
                  className="moises-admin-kpi-card__link"
                >
                  <span>Queue</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </button>
              </div>
              <div className="moises-admin-kpi-card__body">
                <div>
                  <strong className="moises-admin-kpi-card__value tabular-nums">
                    <CountUpNumber value={metrics.pendingOrders} />
                  </strong>
                  <p className="moises-admin-kpi-card__meta">
                    {metrics.pendingOrders > 0 ? 'Awaiting dispatch' : 'Queue clear'}
                  </p>
                </div>
                <span
                  className={`moises-admin-status-tag ${
                    metrics.pendingOrders > 0 ? 'is-warn' : 'is-success'
                  }`}
                >
                  <span className="moises-admin-status-dot" aria-hidden="true" />
                  <span>{metrics.pendingOrders > 0 ? 'Action' : 'Clear'}</span>
                </span>
              </div>
            </article>

            <article className="moises-admin-kpi-card">
              <div className="moises-admin-kpi-card__top">
                <span className="moises-admin-kpi-card__label">Low Stock Products</span>
                <button
                  type="button"
                  onClick={() => onNavigate('inventory')}
                  className="moises-admin-kpi-card__link"
                >
                  <span>Inventory</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </button>
              </div>
              <div className="moises-admin-kpi-card__body">
                <div>
                  <strong className="moises-admin-kpi-card__value tabular-nums">
                    <CountUpNumber value={metrics.lowStockProducts} />
                  </strong>
                  <p className="moises-admin-kpi-card__meta tabular-nums">
                    {metrics.outOfStockProducts} out of stock
                  </p>
                </div>
                <span
                  className={`moises-admin-status-tag ${
                    metrics.outOfStockProducts > 0
                      ? 'is-danger'
                      : metrics.lowStockProducts > 0
                      ? 'is-warn'
                      : 'is-success'
                  }`}
                >
                  <span className="moises-admin-status-dot" aria-hidden="true" />
                  <span>
                    {metrics.outOfStockProducts > 0
                      ? 'Critical'
                      : metrics.lowStockProducts > 0
                      ? 'Reorder'
                      : 'Healthy'}
                  </span>
                </span>
              </div>
            </article>
          </>
        )}
      </section>

      {/* Charts Row: Revenue + Orders */}
      <div className="moises-admin-chart-grid">
        <div className="moises-admin-chart-grid__wide">
          <RevenueChart
            data={revenueSeries}
            loading={loading}
            periodLabel={periodLabel}
          />
        </div>
        <div className="moises-admin-chart-grid__side">
          <OrdersChart
            data={revenueSeries}
            loading={loading}
            periodLabel={periodLabel}
          />
        </div>
      </div>

      {/* Operational Row: Recent Orders Table + Best Sellers + Inventory Alerts */}
      <div className="moises-admin-ops-grid">
        {/* Recent Orders */}
        <section className="moises-admin-pane moises-admin-ops-grid__orders" aria-label="Recent orders">
          <div className="moises-admin-pane__head">
            <div>
              <h2 className="moises-admin-pane__title">Recent Orders</h2>
              <p className="moises-admin-pane__sub">
                Latest checkouts and live fulfillment states
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="moises-admin-text-btn"
            >
              <span>All Orders</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </div>

          {loading ? (
            <LoadingSkeleton count={5} height="28px" />
          ) : recentOrders.length === 0 ? (
            <EmptyState
              icon={ShoppingBag}
              title="No recent orders"
              description="Customer orders placed during this reporting period will appear here."
            />
          ) : (
            <>
              {/* Desktop / Tablet Table */}
              <div className="moises-admin-table-wrap moises-admin-desktop-only">
                <table className="moises-admin-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th className="is-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr key={order._id}>
                        <td className="tabular-nums">
                          <button
                            type="button"
                            onClick={() => onInspectOrder(order)}
                            className="moises-admin-row-link"
                          >
                            #{String(order._id).slice(-6).toUpperCase()}
                          </button>
                        </td>
                        <td>
                          <div className="moises-admin-cell-primary">
                            {order.user?.name || order.shippingAddress?.fullName || 'Guest'}
                          </div>
                          <div className="moises-admin-cell-sub">
                            {order.user?.email || order.shippingAddress?.city || 'Storefront'}
                          </div>
                        </td>
                        <td className="tabular-nums moises-admin-cell-sub">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td>
                          <select
                            aria-label={`Order ${String(order._id).slice(-6)} status`}
                            value={order.orderStatus || 'Pending'}
                            onChange={(e) => onStatusChange(order._id, e.target.value)}
                            className={`moises-admin-select ${
                              STATUS_DOT_MAP[order.orderStatus || 'Pending'] || 'is-warn'
                            }`}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Processing">Processing</option>
                            <option value="Shipped">Shipped</option>
                            <option value="Delivered">Delivered</option>
                          </select>
                        </td>
                        <td className="is-right tabular-nums moises-admin-cell-strong">
                          ₹{Number(order.totalPrice || 0).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="moises-admin-mobile-cards">
                {recentOrders.map((order) => (
                  <article key={order._id} className="moises-admin-mobile-card">
                    <div className="moises-admin-mobile-card__top">
                      <button
                        type="button"
                        onClick={() => onInspectOrder(order)}
                        className="moises-admin-row-link tabular-nums"
                      >
                        #{String(order._id).slice(-6).toUpperCase()}
                      </button>
                      <strong className="tabular-nums">
                        ₹{Number(order.totalPrice || 0).toLocaleString()}
                      </strong>
                    </div>
                    <p className="moises-admin-cell-primary">
                      {order.user?.name || order.shippingAddress?.fullName || 'Guest'}
                    </p>
                    <div className="moises-admin-mobile-card__foot">
                      <span className="moises-admin-cell-sub tabular-nums">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </span>
                      <select
                        aria-label={`Order ${String(order._id).slice(-6)} status`}
                        value={order.orderStatus || 'Pending'}
                        onChange={(e) => onStatusChange(order._id, e.target.value)}
                        className="moises-admin-select"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Processing">Processing</option>
                        <option value="Shipped">Shipped</option>
                        <option value="Delivered">Delivered</option>
                      </select>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Right Side Column: Best-Selling Products + Inventory Alerts */}
        <div className="moises-admin-ops-grid__aside">
          {/* Best-Selling Products */}
          <section className="moises-admin-pane" aria-label="Best-selling products">
            <div className="moises-admin-pane__head">
              <div>
                <h2 className="moises-admin-pane__title">Best-Selling Products</h2>
                <p className="moises-admin-pane__sub">Ranked by recorded units sold</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('products')}
                className="moises-admin-text-btn"
              >
                <span>Catalog</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </button>
            </div>

            {loading ? (
              <LoadingSkeleton count={5} height="22px" />
            ) : bestSelling.length === 0 ? (
              <EmptyState
                icon={TrendingUp}
                title="No sales data yet"
                description="Top performing pieces will rank here as orders arrive."
              />
            ) : (
              <ul className="moises-admin-list">
                {bestSelling.map((item) => (
                  <li key={item._id} className="moises-admin-list__row">
                    <ProductThumb src={item.image} name={item.name} />
                    <div className="moises-admin-list__info">
                      <span className="moises-admin-list__title">{item.name}</span>
                      <span className="moises-admin-list__meta tabular-nums">
                        {item.category} · ₹{Number(item.price || 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="moises-admin-list__right tabular-nums">
                      <strong>{item.unitsSold} sold</strong>
                      <span>
                        {item.revenue > 0
                          ? `₹${Math.round(item.revenue).toLocaleString()}`
                          : `${item.stock} in stock`}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Inventory Alerts */}
          <section className="moises-admin-pane" aria-label="Inventory alerts">
            <div className="moises-admin-pane__head">
              <div>
                <h2 className="moises-admin-pane__title">Inventory Alerts</h2>
                <p className="moises-admin-pane__sub">
                  Items at or below {overview?.lowStockThreshold || 10} units
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('inventory')}
                className="moises-admin-text-btn"
              >
                <span>Manage</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </button>
            </div>

            {loading ? (
              <LoadingSkeleton count={4} height="22px" />
            ) : inventoryAlerts.length === 0 ? (
              <EmptyState
                icon={Package}
                title="Stock levels healthy"
                description="All active SKUs are currently above the low-stock threshold."
              />
            ) : (
              <ul className="moises-admin-list">
                {inventoryAlerts.slice(0, 6).map((item) => (
                  <li key={item._id} className="moises-admin-list__row">
                    <span
                      className={`moises-admin-alert-icon ${
                        item.stock <= 0 ? 'is-danger' : 'is-warn'
                      }`}
                      aria-hidden="true"
                    >
                      <AlertTriangle size={15} />
                    </span>
                    <div className="moises-admin-list__info">
                      <span className="moises-admin-list__title">{item.name}</span>
                      <span className="moises-admin-list__meta tabular-nums">
                        {item.stock <= 0 ? 'Out of stock' : `${item.stock} units remaining`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEditProduct(item)}
                      className="moises-admin-mini-btn"
                    >
                      Restock
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
        </>
      )}
    </div>
  );
}
