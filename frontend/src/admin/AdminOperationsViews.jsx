import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Users,
  UserCheck,
  MessageSquare,
  Trash2,
  Star,
  Search,
  Download,
  ExternalLink,
  Check,
  Shield,
} from 'lucide-react';
import { LoadingSkeleton, EmptyState } from '../components/ui';
import { RevenueChart, OrdersChart, CategoryShareChart } from './AdminCharts';

/* =========================================
   ORDERS MANAGEMENT PAGE
   ========================================= */
export function AdminOrdersView({
  orders = [],
  loading,
  pages,
  currentPage,
  onPageChange,
  searchQuery,
  onStatusChange,
  onInspectOrder,
  onExportOrdersCsv,
}) {
  const [statusTab, setStatusTab] = useState('All');
  const [localSearch, setLocalSearch] = useState('');

  const effectiveQuery = (localSearch || searchQuery || '').trim().toLowerCase();

  const filtered = useMemo(() => {
    return orders.filter((order) => {
      const status = order.orderStatus || 'Pending';
      if (statusTab !== 'All' && status !== statusTab) return false;
      if (effectiveQuery) {
        const hay = `${order._id} ${order.user?.name || ''} ${order.user?.email || ''} ${
          order.shippingAddress?.fullName || ''
        } ${order.shippingAddress?.city || ''}`.toLowerCase();
        return hay.includes(effectiveQuery);
      }
      return true;
    });
  }, [orders, statusTab, effectiveQuery]);

  return (
    <div className="moises-admin-stack">
      <div className="moises-admin-page-head">
        <div>
          <h1 className="moises-admin-page-head__title">Orders</h1>
          <p className="moises-admin-page-head__sub tabular-nums">
            {filtered.length} orders shown · Click any order ID to inspect line items &amp; shipping
          </p>
        </div>

        <button
          type="button"
          onClick={onExportOrdersCsv}
          className="moises-admin-btn moises-admin-btn--ghost"
        >
          <Download size={15} aria-hidden="true" />
          <span>Export Orders</span>
        </button>
      </div>

      <div className="moises-admin-toolbar">
        <div className="moises-admin-toolbar__search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search order ID, customer, email, or city..."
            aria-label="Search orders"
          />
        </div>

        <div className="moises-admin-segmented" role="tablist" aria-label="Order status filter">
          {['All', 'Pending', 'Processing', 'Shipped', 'Delivered'].map((st) => (
            <button
              key={st}
              type="button"
              role="tab"
              aria-selected={statusTab === st}
              onClick={() => setStatusTab(st)}
              className={`moises-admin-segmented__btn ${statusTab === st ? 'is-active' : ''}`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <section className="moises-admin-pane">
        {loading ? (
          <LoadingSkeleton variant="table" lines={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No orders match this filter"
            description="Try another fulfillment tab or clear your search query."
          />
        ) : (
          <>
            <div className="moises-admin-table-wrap moises-admin-desktop-only">
              <table className="moises-admin-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Placed</th>
                    <th>Payment</th>
                    <th>Fulfillment</th>
                    <th className="is-right">Total</th>
                    <th className="is-right">Inspect</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((order) => (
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
                          {order.user?.email || order.shippingAddress?.city || '—'}
                        </div>
                      </td>
                      <td className="tabular-nums moises-admin-cell-sub">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </td>
                      <td>
                        <span
                          className={`moises-admin-status-tag ${
                            order.isPaid ? 'is-success' : 'is-warn'
                          }`}
                        >
                          <span className="moises-admin-status-dot" aria-hidden="true" />
                          <span>{order.isPaid ? 'Paid' : 'Unpaid'}</span>
                        </span>
                      </td>
                      <td>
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
                      </td>
                      <td className="is-right tabular-nums moises-admin-cell-strong">
                        ₹{Number(order.totalPrice || 0).toLocaleString()}
                      </td>
                      <td className="is-right">
                        <button
                          type="button"
                          onClick={() => onInspectOrder(order)}
                          className="moises-admin-mini-btn"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="moises-admin-mobile-cards">
              {filtered.map((order) => (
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
                  <div className="moises-admin-cell-primary">
                    {order.user?.name || order.shippingAddress?.fullName || 'Guest'}
                  </div>
                  <div className="moises-admin-cell-sub tabular-nums">
                    {new Date(order.createdAt).toLocaleDateString()} ·{' '}
                    {order.isPaid ? 'Paid' : 'Unpaid'}
                  </div>
                  <div className="moises-admin-mobile-card__foot">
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
                    <button
                      type="button"
                      onClick={() => onInspectOrder(order)}
                      className="moises-admin-mini-btn"
                    >
                      Details
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      {pages > 1 && (
        <div className="moises-admin-pagination" role="navigation" aria-label="Order pages">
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
   CUSTOMERS DIRECTORY PAGE
   ========================================= */
export function AdminCustomersView({ customers = [], loading, searchQuery }) {
  const [segment, setSegment] = useState('all');
  const [localSearch, setLocalSearch] = useState('');

  const effectiveQuery = (localSearch || searchQuery || '').trim().toLowerCase();

  const filtered = useMemo(() => {
    return customers
      .filter((c) => {
        if (segment === 'buyers' && c.ordersCount <= 0) return false;
        if (segment === 'prospects' && c.ordersCount > 0) return false;
        if (effectiveQuery) {
          return (
            (c.name || '').toLowerCase().includes(effectiveQuery) ||
            (c.email || '').toLowerCase().includes(effectiveQuery)
          );
        }
        return true;
      })
      .sort((a, b) => b.totalSpent - a.totalSpent || b.ordersCount - a.ordersCount);
  }, [customers, segment, effectiveQuery]);

  return (
    <div className="moises-admin-stack">
      <div className="moises-admin-page-head">
        <div>
          <h1 className="moises-admin-page-head__title">Customers</h1>
          <p className="moises-admin-page-head__sub tabular-nums">
            {customers.length} registered profiles · Order counts and lifetime spend aggregated from checkout records
          </p>
        </div>
      </div>

      <div className="moises-admin-toolbar">
        <div className="moises-admin-toolbar__search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search customer name or email..."
            aria-label="Search customers"
          />
        </div>

        <div className="moises-admin-segmented" role="group" aria-label="Customer segment">
          {[
            { id: 'all', label: 'All' },
            { id: 'buyers', label: 'With Orders' },
            { id: 'prospects', label: 'No Orders Yet' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSegment(s.id)}
              className={`moises-admin-segmented__btn ${segment === s.id ? 'is-active' : ''}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <section className="moises-admin-pane">
        {loading ? (
          <LoadingSkeleton variant="table" lines={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title="No customer profiles found"
            description="Registered storefront customers and their purchase activity appear here."
          />
        ) : (
          <>
            <div className="moises-admin-table-wrap moises-admin-desktop-only">
              <table className="moises-admin-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Role</th>
                    <th className="is-right">Orders</th>
                    <th className="is-right">Total Spent</th>
                    <th>Last Order</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c._id}>
                      <td>
                        <div className="moises-admin-cell-primary">{c.name}</div>
                        <div className="moises-admin-cell-sub">{c.email}</div>
                      </td>
                      <td className="moises-admin-cap">{c.role}</td>
                      <td className="is-right tabular-nums">{c.ordersCount}</td>
                      <td className="is-right tabular-nums moises-admin-cell-strong">
                        ₹{Math.round(c.totalSpent || 0).toLocaleString()}
                      </td>
                      <td className="tabular-nums moises-admin-cell-sub">
                        {c.lastOrderDate ? new Date(c.lastOrderDate).toLocaleDateString() : '—'}
                      </td>
                      <td className="tabular-nums moises-admin-cell-sub">
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="moises-admin-mobile-cards">
              {filtered.map((c) => (
                <article key={c._id} className="moises-admin-mobile-card">
                  <div className="moises-admin-mobile-card__top">
                    <div>
                      <div className="moises-admin-cell-primary">{c.name}</div>
                      <div className="moises-admin-cell-sub">{c.email}</div>
                    </div>
                    <strong className="tabular-nums">
                      ₹{Math.round(c.totalSpent || 0).toLocaleString()}
                    </strong>
                  </div>
                  <div className="moises-admin-mobile-card__foot">
                    <span className="moises-admin-cell-sub tabular-nums">
                      {c.ordersCount} orders
                    </span>
                    <span className="moises-admin-cell-sub tabular-nums">
                      Joined {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

/* =========================================
   USERS & ROLES MANAGEMENT PAGE
   ========================================= */
export function AdminUsersView({
  users = [],
  loading,
  pages,
  currentPage,
  onPageChange,
  currentAdminId,
  searchQuery,
  onUpdateRole,
  onDeleteUser,
}) {
  const [localSearch, setLocalSearch] = useState('');
  const effectiveQuery = (localSearch || searchQuery || '').trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!effectiveQuery) return users;
    return users.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(effectiveQuery) ||
        (u.email || '').toLowerCase().includes(effectiveQuery) ||
        (u.role || '').toLowerCase().includes(effectiveQuery)
    );
  }, [users, effectiveQuery]);

  return (
    <div className="moises-admin-stack">
      <div className="moises-admin-page-head">
        <div>
          <h1 className="moises-admin-page-head__title">Users &amp; Access</h1>
          <p className="moises-admin-page-head__sub">
            Manage console permissions and registered accounts
          </p>
        </div>
      </div>

      <div className="moises-admin-toolbar">
        <div className="moises-admin-toolbar__search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search user name, email, or role..."
            aria-label="Search users"
          />
        </div>
      </div>

      <section className="moises-admin-pane">
        {loading ? (
          <LoadingSkeleton variant="table" lines={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No user accounts found"
            description="Accounts registered through the storefront will appear here."
          />
        ) : (
          <>
            <div className="moises-admin-table-wrap moises-admin-desktop-only">
              <table className="moises-admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Account</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th className="is-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((user) => {
                    const isSelf = String(user._id) === String(currentAdminId);
                    return (
                      <tr key={user._id}>
                        <td className="tabular-nums moises-admin-cell-sub">
                          #{String(user._id).slice(-6).toUpperCase()}
                        </td>
                        <td>
                          <div className="moises-admin-cell-primary">
                            {user.name} {isSelf && <span className="moises-admin-you-tag">You</span>}
                          </div>
                          <div className="moises-admin-cell-sub">{user.email}</div>
                        </td>
                        <td>
                          <select
                            aria-label={`Role for ${user.name}`}
                            value={user.role || 'customer'}
                            disabled={isSelf}
                            onChange={(e) => onUpdateRole(user._id, e.target.value)}
                            className="moises-admin-select"
                          >
                            <option value="customer">Customer</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="tabular-nums moises-admin-cell-sub">
                          {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
                        </td>
                        <td className="is-right">
                          <button
                            type="button"
                            onClick={() => onDeleteUser(user._id)}
                            disabled={user.role === 'admin'}
                            aria-label={`Delete ${user.name}`}
                            title={
                              user.role === 'admin'
                                ? 'Demote admin role before deleting'
                                : 'Delete user'
                            }
                            className="moises-admin-icon-action is-danger"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="moises-admin-mobile-cards">
              {filtered.map((user) => {
                const isSelf = String(user._id) === String(currentAdminId);
                return (
                  <article key={user._id} className="moises-admin-mobile-card">
                    <div className="moises-admin-mobile-card__top">
                      <div>
                        <div className="moises-admin-cell-primary">
                          {user.name} {isSelf && <span className="moises-admin-you-tag">You</span>}
                        </div>
                        <div className="moises-admin-cell-sub">{user.email}</div>
                      </div>
                      <Shield size={15} aria-hidden="true" />
                    </div>
                    <div className="moises-admin-mobile-card__foot">
                      <select
                        aria-label={`Role for ${user.name}`}
                        value={user.role || 'customer'}
                        disabled={isSelf}
                        onChange={(e) => onUpdateRole(user._id, e.target.value)}
                        className="moises-admin-select"
                      >
                        <option value="customer">Customer</option>
                        <option value="admin">Admin</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => onDeleteUser(user._id)}
                        disabled={user.role === 'admin'}
                        className="moises-admin-mini-btn is-danger"
                      >
                        Remove
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      {pages > 1 && (
        <div className="moises-admin-pagination" role="navigation" aria-label="User pages">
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
   REVIEWS MODERATION PAGE
   ========================================= */
export function AdminReviewsView({
  reviews = [],
  averageRating = 0,
  loading,
  searchQuery,
  onDeleteReview,
}) {
  const [ratingFilter, setRatingFilter] = useState('all');
  const [localSearch, setLocalSearch] = useState('');

  const effectiveQuery = (localSearch || searchQuery || '').trim().toLowerCase();

  const filtered = useMemo(() => {
    return reviews.filter((rev) => {
      if (ratingFilter === '5' && rev.rating !== 5) return false;
      if (ratingFilter === '4' && rev.rating !== 4) return false;
      if (ratingFilter === 'low' && rev.rating > 3) return false;
      if (effectiveQuery) {
        return (
          (rev.productName || '').toLowerCase().includes(effectiveQuery) ||
          (rev.reviewerName || '').toLowerCase().includes(effectiveQuery) ||
          (rev.comment || '').toLowerCase().includes(effectiveQuery)
        );
      }
      return true;
    });
  }, [reviews, ratingFilter, effectiveQuery]);

  return (
    <div className="moises-admin-stack">
      <div className="moises-admin-page-head">
        <div>
          <h1 className="moises-admin-page-head__title">Reviews</h1>
          <p className="moises-admin-page-head__sub tabular-nums">
            {reviews.length} total customer reviews · {averageRating} average rating
          </p>
        </div>
      </div>

      <div className="moises-admin-toolbar">
        <div className="moises-admin-toolbar__search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search reviews by product, reviewer, or comment..."
            aria-label="Search reviews"
          />
        </div>

        <div className="moises-admin-segmented" role="group" aria-label="Rating filter">
          {[
            { id: 'all', label: 'All' },
            { id: '5', label: '5 Stars' },
            { id: '4', label: '4 Stars' },
            { id: 'low', label: '3 & Below' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setRatingFilter(f.id)}
              className={`moises-admin-segmented__btn ${ratingFilter === f.id ? 'is-active' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <section className="moises-admin-pane">
        {loading ? (
          <LoadingSkeleton variant="table" lines={5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No reviews to moderate"
            description="Customer ratings and product feedback submitted on product pages appear here."
          />
        ) : (
          <ul className="moises-admin-review-list">
            {filtered.map((rev) => (
              <li
                key={`${rev.productId}-${rev.reviewId || rev.createdAt}`}
                className="moises-admin-review-row"
              >
                <div className="moises-admin-review-row__main">
                  <div className="moises-admin-review-row__head">
                    <span className="moises-admin-cell-primary">{rev.reviewerName}</span>
                    <span className="moises-admin-cell-sub" aria-hidden="true">
                      ·
                    </span>
                    <span className="moises-admin-review-stars tabular-nums" aria-label={`${rev.rating} out of 5 stars`}>
                      <Star size={13} fill="#C69749" color="#C69749" />
                      <span>{rev.rating}.0</span>
                    </span>
                    <span className="moises-admin-cell-sub" aria-hidden="true">
                      ·
                    </span>
                    <span className="moises-admin-cell-sub tabular-nums">
                      {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : '—'}
                    </span>
                  </div>

                  <p className="moises-admin-review-row__comment">{rev.comment}</p>

                  <Link
                    to={`/product/${rev.productId}`}
                    className="moises-admin-review-row__product"
                  >
                    <span>{rev.productName}</span>
                    <ExternalLink size={12} aria-hidden="true" />
                  </Link>
                </div>

                {rev.reviewId && (
                  <button
                    type="button"
                    onClick={() => onDeleteReview(rev.productId, rev.reviewId)}
                    className="moises-admin-mini-btn is-danger"
                  >
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* =========================================
   ANALYTICS PAGE
   ========================================= */
export function AdminAnalyticsView({
  overview,
  loading,
  period,
  onPeriodChange,
  onExportCsv,
}) {
  const metrics = overview?.metrics || {};
  const revenueSeries = overview?.revenueSeries || [];
  const statusBreakdown = overview?.orderStatusBreakdown || [];
  const categories = overview?.categoryBreakdown || [];
  const bestSelling = overview?.bestSellingProducts || [];

  const totalOrdersCount = Math.max(1, metrics.totalOrders || 0);
  const periodLabel =
    period === '7d'
      ? 'Last 7 Days'
      : period === '90d'
      ? 'Last 90 Days'
      : period === 'all'
      ? 'All Time'
      : 'Last 30 Days';

  return (
    <div className="moises-admin-stack">
      <div className="moises-admin-page-head">
        <div>
          <h1 className="moises-admin-page-head__title">Analytics</h1>
          <p className="moises-admin-page-head__sub">
            Revenue velocity, order status distribution, and category share
          </p>
        </div>

        <div className="moises-admin-welcome__actions">
          <div className="moises-admin-segmented" role="tablist" aria-label="Analytics period">
            {[
              { id: '7d', label: '7D' },
              { id: '30d', label: '30D' },
              { id: '90d', label: '90D' },
              { id: 'all', label: 'All' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={period === p.id}
                onClick={() => onPeriodChange(p.id)}
                className={`moises-admin-segmented__btn ${period === p.id ? 'is-active' : ''}`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="moises-admin-btn moises-admin-btn--ghost"
          >
            <Download size={15} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Summary Ratios */}
      <div className="moises-admin-analytics-strip">
        <div className="moises-admin-pane">
          <span className="moises-admin-kpi-card__label">Average Order Value</span>
          <strong className="moises-admin-kpi-card__value tabular-nums">
            ₹{Math.round(metrics.averageOrderValue || 0).toLocaleString()}
          </strong>
        </div>
        <div className="moises-admin-pane">
          <span className="moises-admin-kpi-card__label">Paid Orders</span>
          <strong className="moises-admin-kpi-card__value tabular-nums">
            {metrics.paidOrdersCount || 0} / {metrics.totalOrders || 0}
          </strong>
        </div>
        <div className="moises-admin-pane">
          <span className="moises-admin-kpi-card__label">Fulfillment Rate</span>
          <strong className="moises-admin-kpi-card__value tabular-nums">
            {metrics.fulfillmentRate || 0}%
          </strong>
        </div>
        <div className="moises-admin-pane">
          <span className="moises-admin-kpi-card__label">Catalog Rating</span>
          <strong className="moises-admin-kpi-card__value tabular-nums">
            {metrics.averageRating || 0} ★ ({metrics.totalReviews || 0})
          </strong>
        </div>
      </div>

      <div className="moises-admin-chart-grid">
        <div className="moises-admin-chart-grid__wide">
          <RevenueChart data={revenueSeries} loading={loading} periodLabel={periodLabel} />
        </div>
        <div className="moises-admin-chart-grid__side">
          <OrdersChart data={revenueSeries} loading={loading} periodLabel={periodLabel} />
        </div>
      </div>

      <div className="moises-admin-chart-grid">
        <section className="moises-admin-pane moises-admin-chart-grid__wide">
          <div className="moises-admin-pane__head">
            <div>
              <h2 className="moises-admin-pane__title">Category Mix</h2>
              <p className="moises-admin-pane__sub">Share across catalog and period revenue</p>
            </div>
          </div>
          <CategoryShareChart categories={categories} />
        </section>

        <section className="moises-admin-pane moises-admin-chart-grid__side">
          <div className="moises-admin-pane__head">
            <div>
              <h2 className="moises-admin-pane__title">Fulfillment Funnel</h2>
              <p className="moises-admin-pane__sub">Order counts by current stage</p>
            </div>
          </div>

          <div className="moises-admin-funnel">
            {statusBreakdown.map((row) => {
              const pct =
                (metrics.totalOrders || 0) > 0
                  ? Math.round((row.count / totalOrdersCount) * 100)
                  : 0;
              return (
                <div key={row.status} className="moises-admin-funnel__row">
                  <div className="moises-admin-funnel__label">
                    <span>{row.status}</span>
                    <span className="tabular-nums">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="moises-admin-funnel__track">
                    <div
                      className="moises-admin-funnel__bar"
                      style={{ width: `${Math.max(pct, row.count > 0 ? 6 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {bestSelling.length > 0 && (
        <section className="moises-admin-pane">
          <div className="moises-admin-pane__head">
            <div>
              <h2 className="moises-admin-pane__title">Product Revenue Leaders</h2>
              <p className="moises-admin-pane__sub">Recorded unit volume and gross sales</p>
            </div>
          </div>
          <div className="moises-admin-table-wrap">
            <table className="moises-admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th className="is-right">Unit Price</th>
                  <th className="is-right">Units Sold</th>
                  <th className="is-right">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {bestSelling.map((p) => (
                  <tr key={p._id}>
                    <td className="moises-admin-cell-primary">{p.name}</td>
                    <td className="moises-admin-cap">{p.category}</td>
                    <td className="is-right tabular-nums">
                      ₹{Number(p.price || 0).toLocaleString()}
                    </td>
                    <td className="is-right tabular-nums">{p.unitsSold}</td>
                    <td className="is-right tabular-nums moises-admin-cell-strong">
                      ₹{Math.round(p.revenue || 0).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

/* =========================================
   SETTINGS PAGE (CORBEL SetCard LAYOUT)
   ========================================= */
export function AdminSettingsView({
  userInfo,
  settings,
  onSaveSettings,
  onSaveProfile,
}) {
  const [profileForm, setProfileForm] = useState({
    name: userInfo?.name || '',
    email: userInfo?.email || '',
    phone: userInfo?.phone || '',
  });
  const [storeForm, setStoreForm] = useState(settings);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedPrefs, setSavedPrefs] = useState(false);

  const submitProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    await onSaveProfile(profileForm);
    setSavingProfile(false);
  };

  const submitStore = (e) => {
    e.preventDefault();
    onSaveSettings({
      ...storeForm,
      lowStockThreshold: Math.max(1, Number(storeForm.lowStockThreshold) || 10),
    });
    setSavedPrefs(true);
    window.setTimeout(() => setSavedPrefs(false), 1600);
  };

  return (
    <div className="moises-admin-stack">
      <div className="moises-admin-page-head">
        <div>
          <h1 className="moises-admin-page-head__title">Settings</h1>
          <p className="moises-admin-page-head__sub">
            Admin profile, inventory alert thresholds, and reporting defaults
          </p>
        </div>
      </div>

      <div className="moises-admin-settings-grid">
        <form onSubmit={submitProfile} className="moises-admin-pane moises-admin-set-card">
          <div className="moises-admin-set-card__head">
            <h2 className="moises-admin-pane__title">Admin Profile</h2>
            <p className="moises-admin-pane__sub">
              Synced directly with your MongoDB / user account record
            </p>
          </div>

          <div className="moises-admin-field">
            <label htmlFor="admin-prof-name">Full Name</label>
            <input
              id="admin-prof-name"
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>

          <div className="moises-admin-field">
            <label htmlFor="admin-prof-email">Email Address</label>
            <input
              id="admin-prof-email"
              type="email"
              value={profileForm.email}
              onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
              required
            />
          </div>

          <div className="moises-admin-field">
            <label htmlFor="admin-prof-phone">Contact Phone</label>
            <input
              id="admin-prof-phone"
              type="tel"
              value={profileForm.phone}
              onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+91 98000 00000"
            />
          </div>

          <div className="moises-admin-set-card__foot">
            <button
              type="submit"
              disabled={savingProfile}
              className="moises-admin-btn moises-admin-btn--primary"
            >
              <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>

        <form onSubmit={submitStore} className="moises-admin-pane moises-admin-set-card">
          <div className="moises-admin-set-card__head">
            <h2 className="moises-admin-pane__title">Console &amp; Alert Preferences</h2>
            <p className="moises-admin-pane__sub">
              Controls low-stock warnings and default reporting windows
            </p>
          </div>

          <div className="moises-admin-field">
            <label htmlFor="admin-store-name">Store Display Name</label>
            <input
              id="admin-store-name"
              type="text"
              value={storeForm.storeName}
              onChange={(e) => setStoreForm((p) => ({ ...p, storeName: e.target.value }))}
              required
            />
          </div>

          <div className="moises-admin-field-row">
            <div className="moises-admin-field">
              <label htmlFor="admin-low-stock">Low-Stock Alert Threshold</label>
              <input
                id="admin-low-stock"
                type="number"
                min="1"
                max="100"
                value={storeForm.lowStockThreshold}
                onChange={(e) =>
                  setStoreForm((p) => ({ ...p, lowStockThreshold: e.target.value }))
                }
                required
              />
            </div>

            <div className="moises-admin-field">
              <label htmlFor="admin-default-period">Default Period</label>
              <select
                id="admin-default-period"
                value={storeForm.defaultPeriod}
                onChange={(e) =>
                  setStoreForm((p) => ({ ...p, defaultPeriod: e.target.value }))
                }
              >
                <option value="7d">7 Days</option>
                <option value="30d">30 Days</option>
                <option value="90d">90 Days</option>
                <option value="all">All Time</option>
              </select>
            </div>
          </div>

          <div className="moises-admin-toggles">
            <label className="moises-admin-toggle-row">
              <div>
                <strong>Low-stock warnings</strong>
                <span>Highlight SKUs at or below threshold on overview</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(storeForm.lowStockAlerts)}
                onChange={(e) =>
                  setStoreForm((p) => ({ ...p, lowStockAlerts: e.target.checked }))
                }
              />
            </label>

            <label className="moises-admin-toggle-row">
              <div>
                <strong>Order status confirmations</strong>
                <span>Display toast notifications when updating fulfillment</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(storeForm.orderToasts)}
                onChange={(e) =>
                  setStoreForm((p) => ({ ...p, orderToasts: e.target.checked }))
                }
              />
            </label>
          </div>

          <div className="moises-admin-set-card__foot">
            <button type="submit" className="moises-admin-btn moises-admin-btn--primary">
              {savedPrefs && <Check size={15} aria-hidden="true" />}
              <span>{savedPrefs ? 'Preferences Saved' : 'Save Preferences'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
