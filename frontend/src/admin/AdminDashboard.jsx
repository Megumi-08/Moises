import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from '../lib/notify';
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingBag,
  UserCheck,
  Users,
  Boxes,
  MessageSquare,
  BarChart3,
  Settings,
  Sparkles,
  Search,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import {
  getAdminProducts,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
} from '../redux/productSlice';
import { getAdminOrders, updateOrderStatus } from '../redux/orderSlice';
import { getAdminUsers, deleteAdminUser } from '../redux/adminUserSlice';
import {
  logout,
  setCredentials,
  clearAdminGatewaySession,
  selectAdminUserInfo,
} from '../redux/authSlice';
import { clearCart } from '../redux/cartSlice';
import { parseApiJson } from '../lib/accountValidation';
import { truncateMiddle } from '../lib/textFormat';
import { Modal, Drawer } from '../components/ui';
import AdminOverviewSection from './AdminOverviewSection';
import {
  AdminProductsView,
  AdminCategoriesView,
  AdminInventoryView,
} from './AdminCatalogViews';
import {
  AdminOrdersView,
  AdminCustomersView,
  AdminUsersView,
  AdminReviewsView,
  AdminAnalyticsView,
  AdminFeedCustomizeView,
  AdminSettingsView,
} from './AdminOperationsViews';

const SETTINGS_STORAGE_KEY = 'moises_admin_settings_v1';

const DEFAULT_SETTINGS = {
  storeName: 'Moises',
  lowStockThreshold: 10,
  defaultPeriod: '30d',
  lowStockAlerts: true,
  orderToasts: true,
};

const readStoredSettings = () => {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    if (String(parsed.storeName || '').trim() === 'Moises Atelier') {
      parsed.storeName = 'Moises';
    }
    return parsed;
  } catch {
    return DEFAULT_SETTINGS;
  }
};

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'feed-customize', label: 'Feed Customize', icon: Sparkles },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { id: 'products', label: 'Products', icon: Package },
      { id: 'categories', label: 'Categories', icon: Layers },
      { id: 'inventory', label: 'Inventory', icon: Boxes },
    ],
  },
  {
    label: 'Commerce',
    items: [
      { id: 'orders', label: 'Orders', icon: ShoppingBag },
      { id: 'customers', label: 'Customers', icon: UserCheck },
      { id: 'reviews', label: 'Reviews', icon: MessageSquare },
    ],
  },
  {
    label: 'System',
    items: [
      { id: 'users', label: 'Users', icon: Users },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

const NAV_TITLES = NAV_GROUPS.flatMap((g) => g.items).reduce((acc, item) => {
  acc[item.id] = item.label;
  return acc;
}, {});

const isAuthErrorMessage = (msg) =>
  /authorized|token|expired|sign in|admin|forbidden/i.test(String(msg || ''));

function AdminDashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const userInfo = useSelector((state) => selectAdminUserInfo(state.auth));
  const {
    products,
    loading: productsLoading,
    error: productsError,
    pages: productPages,
  } = useSelector((state) => state.products);
  const {
    orders,
    loading: ordersLoading,
    error: ordersError,
    pages: orderPages,
  } = useSelector((state) => state.order);
  const {
    users,
    loading: usersLoading,
    error: usersError,
    pages: userPages,
  } = useSelector((state) => state.adminUsers);

  const [settings, setSettings] = useState(readStoredSettings);
  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTabState] = useState(
    initialTab && NAV_TITLES[initialTab] ? initialTab : 'overview'
  );
  const [period, setPeriod] = useState(() => readStoredSettings().defaultPeriod || '30d');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryPreset, setCategoryPreset] = useState('all');

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [currentProductPage, setCurrentProductPage] = useState(1);
  const [currentOrderPage, setCurrentOrderPage] = useState(1);
  const [currentUserPage, setCurrentUserPage] = useState(1);

  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState(null);
  const [overviewAuthError, setOverviewAuthError] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [feedConfig, setFeedConfig] = useState(null);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState(null);

  // Create / Edit Product Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editProductId, setEditProductId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    stock: '',
    category: 'fashion',
    description: '',
    image: '',
  });

  // Order Detail Drawer (Corbel OrderSheet)
  const [inspectedOrder, setInspectedOrder] = useState(null);

  const token = userInfo?.token;
  const lowStockThreshold = settings.lowStockThreshold || 10;

  const setActiveTab = useCallback(
    (tabId) => {
      const safeTab = NAV_TITLES[tabId] ? tabId : 'overview';
      setActiveTabState(safeTab);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (safeTab === 'overview') next.delete('tab');
          else next.set('tab', safeTab);
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const fetchOverview = useCallback(async () => {
    if (!token) {
      setOverviewError('Please sign in with an administrator account to load dashboard metrics.');
      setOverviewAuthError(true);
      setOverviewLoading(false);
      return;
    }
    setOverviewLoading(true);
    setOverviewError(null);
    setOverviewAuthError(false);
    try {
      const res = await fetch(
        `/api/admin/overview?period=${encodeURIComponent(period)}&lowStockThreshold=${encodeURIComponent(
          lowStockThreshold
        )}`,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await parseApiJson(res);
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          setOverviewAuthError(true);
        }
        setOverviewError(data.message || `Failed to load dashboard overview (${res.status})`);
        return;
      }
      setOverview(data);
    } catch (error) {
      console.error('Failed to fetch admin overview:', error);
      setOverviewError(error?.message || 'Unable to connect to the server to load overview metrics.');
    } finally {
      setOverviewLoading(false);
    }
  }, [token, period, lowStockThreshold]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      await Promise.resolve();
      if (!cancelled) {
        await fetchOverview();
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [fetchOverview, refreshTick]);

  useEffect(() => {
    dispatch(getAdminProducts(currentProductPage));
  }, [dispatch, currentProductPage]);

  useEffect(() => {
    dispatch(getAdminOrders(currentOrderPage));
  }, [dispatch, currentOrderPage]);

  useEffect(() => {
    dispatch(getAdminUsers(currentUserPage));
  }, [dispatch, currentUserPage]);

  const fetchFeedCustomize = useCallback(async () => {
    if (!token) {
      setFeedLoading(false);
      return;
    }
    setFeedLoading(true);
    setFeedError(null);
    try {
      const res = await fetch('/api/admin/feed-customize', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await parseApiJson(res);
      if (!res.ok) {
        setFeedError(data.message || `Failed to load feed settings (${res.status})`);
        return;
      }
      setFeedConfig(data);
    } catch (error) {
      setFeedError(error?.message || 'Unable to load feed customization.');
    } finally {
      setFeedLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    const loadFeed = async () => {
      await Promise.resolve();
      if (!cancelled) {
        await fetchFeedCustomize();
      }
    };
    loadFeed();
    return () => {
      cancelled = true;
    };
  }, [fetchFeedCustomize, refreshTick]);

  const triggerFullRefresh = () => {
    setOverviewLoading(true);
    setFeedLoading(true);
    setRefreshTick((t) => t + 1);
    dispatch(getAdminProducts(currentProductPage));
    dispatch(getAdminOrders(currentOrderPage));
    dispatch(getAdminUsers(currentUserPage));
  };

  const handleTabSelect = (tabId) => {
    if (tabId !== 'products') {
      setCategoryPreset('all');
    }
    setActiveTab(tabId);
    setMobileNavOpen(false);
  };

  const handlePeriodChange = (nextPeriod) => {
    setOverviewLoading(true);
    setPeriod(nextPeriod);
  };

  // Product modal handlers
  const openCreateModal = (defaultCat = 'fashion') => {
    setIsEditing(false);
    setEditProductId(null);
    setFormData({
      name: '',
      price: '',
      stock: '',
      category: defaultCat || 'fashion',
      description: '',
      image: '',
    });
    setIsModalOpen(true);
  };

  const handleEditClick = (product) => {
    setIsEditing(true);
    setEditProductId(product._id);
    setFormData({
      name: product.name || '',
      price: product.price ?? '',
      stock: product.stock ?? '',
      category: product.category || 'fashion',
      description: product.description || '',
      image:
        product.images && product.images.length > 0
          ? product.images[0]
          : product.image || '',
    });
    setIsModalOpen(true);
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Delete this product from the catalog?')) return;
    try {
      await dispatch(deleteAdminProduct(id)).unwrap();
      toast.success('Product deleted');
      triggerFullRefresh();
    } catch (error) {
      toast.error(error || 'Failed to delete product');
    }
  };

  const handleSubmitProduct = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: formData.name,
        price: Number(formData.price),
        stock: Number(formData.stock),
        category: formData.category.trim().toLowerCase() || 'fashion',
        description: formData.description,
        images: [formData.image],
      };

      if (isEditing) {
        await dispatch(updateAdminProduct({ id: editProductId, productData: payload })).unwrap();
        toast.success('Product updated');
      } else {
        await dispatch(createAdminProduct(payload)).unwrap();
        toast.success('Product created');
      }

      setIsModalOpen(false);
      triggerFullRefresh();
    } catch (error) {
      toast.error(error || `Failed to ${isEditing ? 'update' : 'create'} product`);
    }
  };

  const handleQuickStockUpdate = async (product, nextStock) => {
    try {
      await dispatch(
        updateAdminProduct({
          id: product._id,
          productData: { stock: nextStock },
        })
      ).unwrap();
      toast.success(`Updated stock for ${product.name}`);
      triggerFullRefresh();
    } catch (error) {
      toast.error(error || 'Failed to update stock');
    }
  };

  // Order status handler
  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await dispatch(updateOrderStatus({ id: orderId, status: newStatus })).unwrap();
      if (settings.orderToasts) {
        toast.success(`Order updated to ${newStatus}`);
      }
      if (inspectedOrder && inspectedOrder._id === orderId) {
        setInspectedOrder((prev) => (prev ? { ...prev, orderStatus: newStatus } : prev));
      }
      triggerFullRefresh();
    } catch {
      toast.error('Failed to update order status');
    }
  };

  // User management handlers
  const handleUpdateUserRole = async (userId, nextRole) => {
    try {
      const res = await fetch(`/api/users/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo?.token}`,
        },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await parseApiJson(res);
      if (!res.ok) {
        toast.error(data.message || 'Could not update role');
        return;
      }
      toast.success(`Role updated to ${nextRole}`);
      triggerFullRefresh();
    } catch {
      toast.error('Failed to update user role');
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this user account?')) return;
    try {
      await dispatch(deleteAdminUser(id)).unwrap();
      toast.success('User deleted');
      triggerFullRefresh();
    } catch (error) {
      toast.error(error || 'Failed to delete user');
    }
  };

  // Review moderation handler
  const handleDeleteReview = async (productId, reviewId) => {
    if (!window.confirm('Remove this customer review?')) return;
    try {
      const res = await fetch(`/api/products/${productId}/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${userInfo?.token}`,
        },
      });
      const data = await parseApiJson(res);
      if (!res.ok) {
        toast.error(data.message || 'Failed to remove review');
        return;
      }
      toast.success('Review removed');
      triggerFullRefresh();
    } catch {
      toast.error('Failed to remove review');
    }
  };

  // Settings handlers
  const handleSaveSettings = (nextSettings) => {
    setSettings(nextSettings);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(nextSettings));
    } catch {
      // Ignore storage quota errors
    }
    setOverviewLoading(true);
    setRefreshTick((t) => t + 1);
    toast.success('Console preferences saved');
  };

  const handleSaveFeedCustomize = async (draftPayload) => {
    try {
      const res = await fetch('/api/admin/feed-customize', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draftPayload),
      });
      const data = await parseApiJson(res);
      if (!res.ok) {
        toast.error(data.message || 'Failed to publish feed customization');
        return { ok: false, message: data.message };
      }
      setFeedConfig(data);
      toast.success('Featured Campaign & Spotlight published to Home and Shop.');
      triggerFullRefresh();
      return { ok: true };
    } catch {
      toast.error('Failed to publish feed customization');
      return { ok: false, message: 'Network error while saving feed customization.' };
    }
  };

  const handleResetFeedCustomize = async () => {
    try {
      const res = await fetch('/api/admin/feed-customize', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reset: true }),
      });
      const data = await parseApiJson(res);
      if (!res.ok) {
        toast.error(data.message || 'Failed to restore feed defaults');
        return;
      }
      setFeedConfig(data);
      toast.info('Feed restored to default Moises curation.');
      triggerFullRefresh();
    } catch {
      toast.error('Failed to restore feed defaults');
    }
  };

  const handleSaveAdminProfile = async (profileForm) => {
    try {
      const res = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo?.token}`,
        },
        body: JSON.stringify({
          action: 'updateProfile',
          name: profileForm.name,
          email: profileForm.email,
          phone: profileForm.phone,
        }),
      });
      const data = await parseApiJson(res);
      if (!res.ok) {
        toast.error(data.message || 'Failed to update profile');
        return;
      }
      if (userInfo?.isGatewaySession) {
        toast.info('Profile editing is only available for permanent admin accounts.');
        return;
      }
      dispatch(
        setCredentials({
          ...userInfo,
          name: data.name,
          email: data.email,
        })
      );
      toast.success('Admin profile saved');
      triggerFullRefresh();
    } catch {
      toast.error('Failed to save profile');
    }
  };

  // CSV Exports
  const downloadCsv = (filename, rows) => {
    const csvContent = rows
      .map((row) =>
        row
          .map((cell) => {
            const s = String(cell ?? '');
            return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(',')
      )
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportOverviewCsv = () => {
    const m = overview?.metrics || {};
    const series = overview?.revenueSeries || [];
    const rows = [
      [settings.storeName, `Overview Report (${period})`],
      [],
      ['Metric', 'Value'],
      ['Total Revenue', m.totalRevenue || 0],
      ['Total Orders', m.totalOrders || 0],
      ['Total Customers', m.totalCustomers || 0],
      ['Total Products', m.totalProducts || 0],
      ['Pending Orders', m.pendingOrders || 0],
      ['Low Stock Products', m.lowStockProducts || 0],
      [],
      ['Interval', 'Revenue (INR)', 'Orders'],
      ...series.map((pt) => [pt.label, Math.round(pt.revenue || 0), pt.orders || 0]),
    ];
    const filename = `moises-overview-${period}.csv`;
    downloadCsv(filename, rows);
    toast.success(`Exported ${truncateMiddle(filename, 26)}`);
  };

  const handleExportOrdersCsv = () => {
    const rows = [
      ['Order ID', 'Customer', 'Email', 'Placed', 'Paid', 'Status', 'Total (INR)'],
      ...(orders || []).map((o) => [
        o._id,
        o.user?.name || o.shippingAddress?.fullName || 'Guest',
        o.user?.email || '',
        new Date(o.createdAt).toISOString().slice(0, 10),
        o.isPaid ? 'Paid' : 'Pending',
        o.orderStatus || 'Pending',
        o.totalPrice || 0,
      ]),
    ];
    const filename = 'moises-orders.csv';
    downloadCsv(filename, rows);
    toast.success(`Exported ${truncateMiddle(filename, 26)}`);
  };

  const handleSignOut = () => {
    if (userInfo?.isGatewaySession) {
      dispatch(clearAdminGatewaySession());
      navigate('/');
      return;
    }
    dispatch(logout());
    dispatch(clearCart());
    navigate('/login');
  };

  const initials = (userInfo?.name || 'AD')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderSidebarNav = (isCollapsed = false) => (
    <div className="moises-admin-sidebar__inner">
      <div className="moises-admin-sidebar__brand">
        <Link to="/" className="moises-admin-brand-link" title="Return to storefront">
          <span className="moises-admin-brand-mark" aria-hidden="true">
            M
          </span>
          {!isCollapsed && (
            <div className="moises-admin-brand-copy">
              <strong>{settings.storeName || 'Moises'}</strong>
              <span>Admin Console</span>
            </div>
          )}
        </Link>
      </div>

      <nav className="moises-admin-nav" aria-label="Admin navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="moises-admin-nav__group">
            {!isCollapsed && <p className="moises-admin-nav__heading">{group.label}</p>}
            <ul className="moises-admin-nav__list">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const badgeCount =
                  item.id === 'orders'
                    ? overview?.metrics?.pendingOrders
                    : item.id === 'inventory' && settings.lowStockAlerts
                    ? overview?.metrics?.lowStockProducts
                    : 0;

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleTabSelect(item.id)}
                      title={isCollapsed ? item.label : undefined}
                      aria-current={isActive ? 'page' : undefined}
                      className={`moises-admin-nav__item ${isActive ? 'is-active' : ''}`}
                    >
                      <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                      {!isCollapsed && (
                        <>
                          <span className="moises-admin-nav__label">{item.label}</span>
                          {badgeCount > 0 && (
                            <span className="moises-admin-nav__count tabular-nums">
                              {badgeCount}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="moises-admin-sidebar__foot">
        <Link
          to="/"
          className="moises-admin-nav__item"
          title={isCollapsed ? 'View Storefront' : undefined}
        >
          <ExternalLink size={17} strokeWidth={1.8} aria-hidden="true" />
          {!isCollapsed && <span className="moises-admin-nav__label">View Storefront</span>}
        </Link>
      </div>
    </div>
  );

  const catalogProducts = overview?.allProducts?.length ? overview.allProducts : products;

  return (
    <div
      className={`moises-admin-shell ${sidebarCollapsed ? 'is-collapsed' : ''}`}
    >
      {/* Desktop & Collapsible Tablet Sidebar */}
      <aside className="moises-admin-sidebar" aria-label="Admin sidebar">
        {renderSidebarNav(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer Navigation */}
      <Drawer
        isOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        side="left"
        title="Moises Console"
        className="moises-admin-mobile-drawer"
      >
        {renderSidebarNav(false)}
      </Drawer>

      {/* Main Workspace Column */}
      <div className="moises-admin-workspace">
        {/* Top Header: Menu/Collapse + Breadcrumb + Global Search + Account Controls */}
        <header className="moises-admin-topbar">
          <div className="moises-admin-topbar__left">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="moises-admin-topbar__menu-btn"
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="moises-admin-topbar__collapse-btn"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>

            <div className="moises-admin-breadcrumb" aria-label="Breadcrumb">
              <span className="moises-admin-breadcrumb__root">{settings.storeName}</span>
              <span aria-hidden="true">/</span>
              <strong className="moises-admin-breadcrumb__current">
                {NAV_TITLES[activeTab] || 'Overview'}
              </strong>
            </div>
          </div>

          <div className="moises-admin-topbar__right">
            <div className="moises-admin-topbar__search">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (activeTab === 'overview' && val.trim().length > 1) {
                    setActiveTab('products');
                  }
                }}
                placeholder="Search catalog, orders, users..."
                aria-label="Global admin search"
              />
            </div>

            <button
              type="button"
              onClick={triggerFullRefresh}
              className="moises-admin-topbar__icon-btn"
              aria-label="Refresh dashboard data"
              title="Refresh data"
            >
              <RefreshCw
                size={16}
                className={overviewLoading ? 'moises-admin-spin' : ''}
              />
            </button>

            <div className="moises-admin-account-pill">
              <span className="moises-admin-avatar" aria-hidden="true">
                {initials}
              </span>
              <div className="moises-admin-account-copy">
                <strong>{userInfo?.name || 'Admin'}</strong>
                <span>Administrator</span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="moises-admin-topbar__icon-btn"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={15} />
              </button>
            </div>
          </div>
        </header>

        {/* Active View Content */}
        <main className="moises-admin-main">
          <div key={activeTab} className="moises-admin-view-stage">
          {activeTab === 'overview' && (
            <AdminOverviewSection
              userInfo={userInfo}
              storeName={settings.storeName}
              period={period}
              onPeriodChange={handlePeriodChange}
              overview={overview}
              loading={overviewLoading}
              error={overviewError}
              isAuthError={overviewAuthError}
              onRetry={triggerFullRefresh}
              onReauth={handleSignOut}
              onNavigate={handleTabSelect}
              onInspectOrder={setInspectedOrder}
              onStatusChange={handleStatusChange}
              onEditProduct={handleEditClick}
              onExportCsv={handleExportOverviewCsv}
            />
          )}

          {activeTab === 'products' && (
            <AdminProductsView
              key={categoryPreset}
              products={products}
              loading={productsLoading}
              error={productsError}
              isAuthError={isAuthErrorMessage(productsError)}
              onRetry={() => dispatch(getAdminProducts(currentProductPage))}
              onReauth={handleSignOut}
              pages={productPages}
              currentPage={currentProductPage}
              onPageChange={setCurrentProductPage}
              searchQuery={searchQuery}
              onOpenCreate={openCreateModal}
              onEditProduct={handleEditClick}
              onDeleteProduct={handleDeleteProduct}
              lowStockThreshold={Number(settings.lowStockThreshold) || 10}
              initialCategory={categoryPreset}
            />
          )}

          {activeTab === 'categories' && (
            <AdminCategoriesView
              categories={overview?.categoryBreakdown || []}
              fallbackProducts={products}
              lowStockThreshold={Number(settings.lowStockThreshold) || 10}
              loading={overviewLoading}
              error={overviewError}
              isAuthError={overviewAuthError}
              onRetry={triggerFullRefresh}
              onReauth={handleSignOut}
              onCreateInCategory={(cat) => openCreateModal(cat)}
              onOpenProductsForCategory={(cat) => {
                setCategoryPreset(cat);
                setActiveTab('products');
              }}
            />
          )}

          {activeTab === 'inventory' && (
            <AdminInventoryView
              products={catalogProducts}
              loading={overviewLoading && productsLoading}
              error={overviewError || productsError}
              isAuthError={overviewAuthError || isAuthErrorMessage(productsError)}
              onRetry={triggerFullRefresh}
              onReauth={handleSignOut}
              searchQuery={searchQuery}
              lowStockThreshold={Number(settings.lowStockThreshold) || 10}
              onUpdateStock={handleQuickStockUpdate}
              onEditProduct={handleEditClick}
            />
          )}

          {activeTab === 'orders' && (
            <AdminOrdersView
              orders={orders}
              loading={ordersLoading}
              error={ordersError}
              isAuthError={isAuthErrorMessage(ordersError)}
              onRetry={() => dispatch(getAdminOrders(currentOrderPage))}
              onReauth={handleSignOut}
              pages={orderPages}
              currentPage={currentOrderPage}
              onPageChange={setCurrentOrderPage}
              searchQuery={searchQuery}
              onStatusChange={handleStatusChange}
              onInspectOrder={setInspectedOrder}
              onExportOrdersCsv={handleExportOrdersCsv}
            />
          )}

          {activeTab === 'customers' && (
            <AdminCustomersView
              customers={overview?.customers || []}
              loading={overviewLoading}
              error={overviewError}
              isAuthError={overviewAuthError}
              onRetry={triggerFullRefresh}
              onReauth={handleSignOut}
              searchQuery={searchQuery}
            />
          )}

          {activeTab === 'users' && (
            <AdminUsersView
              users={users}
              loading={usersLoading}
              error={usersError}
              isAuthError={isAuthErrorMessage(usersError)}
              onRetry={() => dispatch(getAdminUsers(currentUserPage))}
              onReauth={handleSignOut}
              pages={userPages}
              currentPage={currentUserPage}
              onPageChange={setCurrentUserPage}
              currentAdminId={userInfo?._id}
              searchQuery={searchQuery}
              onUpdateRole={handleUpdateUserRole}
              onDeleteUser={handleDeleteUser}
            />
          )}

          {activeTab === 'reviews' && (
            <AdminReviewsView
              reviews={overview?.reviews || []}
              averageRating={overview?.metrics?.averageRating || 0}
              loading={overviewLoading}
              error={overviewError}
              isAuthError={overviewAuthError}
              onRetry={triggerFullRefresh}
              onReauth={handleSignOut}
              searchQuery={searchQuery}
              onDeleteReview={handleDeleteReview}
            />
          )}

          {activeTab === 'analytics' && (
            <AdminAnalyticsView
              overview={overview}
              loading={overviewLoading}
              error={overviewError}
              isAuthError={overviewAuthError}
              onRetry={triggerFullRefresh}
              onReauth={handleSignOut}
              period={period}
              onPeriodChange={handlePeriodChange}
              onExportCsv={handleExportOverviewCsv}
            />
          )}

          {activeTab === 'feed-customize' && (
            <AdminFeedCustomizeView
              feedConfig={feedConfig}
              catalogProducts={catalogProducts}
              loading={feedLoading}
              error={feedError}
              isAuthError={isAuthErrorMessage(feedError)}
              onRetry={fetchFeedCustomize}
              onReauth={handleSignOut}
              onSaveFeed={handleSaveFeedCustomize}
              onResetFeed={handleResetFeedCustomize}
            />
          )}

          {activeTab === 'settings' && (
            <AdminSettingsView
              userInfo={userInfo}
              settings={settings}
              onSaveSettings={handleSaveSettings}
              onSaveProfile={handleSaveAdminProfile}
            />
          )}
          </div>
        </main>
      </div>

      {/* Create / Edit Product Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEditing ? 'Edit Product' : 'Add New Product'}
        size="md"
      >
        <form onSubmit={handleSubmitProduct} className="moises-admin-modal-form">
          <div className="moises-admin-field">
            <label htmlFor="prod-name">Product Name</label>
            <input
              id="prod-name"
              type="text"
              name="name"
              value={formData.name}
              onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Tailored Linen Trench"
              required
            />
          </div>

          <div className="moises-admin-field-row">
            <div className="moises-admin-field">
              <label htmlFor="prod-price">Price (₹)</label>
              <input
                id="prod-price"
                type="number"
                min="0"
                name="price"
                value={formData.price}
                onChange={(e) => setFormData((p) => ({ ...p, price: e.target.value }))}
                placeholder="2499"
                required
              />
            </div>

            <div className="moises-admin-field">
              <label htmlFor="prod-stock">Stock Units</label>
              <input
                id="prod-stock"
                type="number"
                min="0"
                name="stock"
                value={formData.stock}
                onChange={(e) => setFormData((p) => ({ ...p, stock: e.target.value }))}
                placeholder="25"
                required
              />
            </div>
          </div>

          <div className="moises-admin-field">
            <label htmlFor="prod-category">Category</label>
            <select
              id="prod-category"
              name="category"
              value={formData.category}
              onChange={(e) => setFormData((p) => ({ ...p, category: e.target.value }))}
            >
              <option value="fashion">Fashion</option>
              <option value="beauty">Beauty</option>
            </select>
          </div>

          <div className="moises-admin-field">
            <label htmlFor="prod-image">Image URL</label>
            <input
              id="prod-image"
              type="text"
              name="image"
              value={formData.image}
              onChange={(e) => setFormData((p) => ({ ...p, image: e.target.value }))}
              placeholder="https://..."
              required
            />
          </div>

          <div className="moises-admin-field">
            <label htmlFor="prod-desc">Description</label>
            <textarea
              id="prod-desc"
              name="description"
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
              placeholder="Describe materials, silhouette, and finish..."
              required
            />
          </div>

          <div className="moises-admin-modal-actions">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="moises-admin-btn moises-admin-btn--ghost"
            >
              Cancel
            </button>
            <button type="submit" className="moises-admin-btn moises-admin-btn--primary">
              {isEditing ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Order Details Sheet Drawer (Corbel OrderSheet) */}
      <Drawer
        isOpen={Boolean(inspectedOrder)}
        onClose={() => setInspectedOrder(null)}
        side="right"
        title={
          inspectedOrder
            ? `Order #${String(inspectedOrder._id).slice(-6).toUpperCase()}`
            : 'Order Details'
        }
      >
        {inspectedOrder && (
          <div className="moises-admin-order-sheet">
            <div className="moises-admin-order-sheet__meta">
              <div>
                <span>Placed</span>
                <strong className="tabular-nums">
                  {new Date(inspectedOrder.createdAt).toLocaleString()}
                </strong>
              </div>
              <div>
                <span>Payment</span>
                <strong>{inspectedOrder.isPaid ? 'Paid' : 'Pending'}</strong>
              </div>
              <div>
                <span>Total</span>
                <strong className="tabular-nums">
                  ₹{Number(inspectedOrder.totalPrice || 0).toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="moises-admin-order-sheet__block">
              <h4>Fulfillment Status</h4>
              <select
                aria-label="Update inspected order status"
                value={inspectedOrder.orderStatus || 'Pending'}
                onChange={(e) => handleStatusChange(inspectedOrder._id, e.target.value)}
                className="moises-admin-select moises-admin-select--full"
              >
                <option value="Pending">Pending</option>
                <option value="Processing">Processing</option>
                <option value="Shipped">Shipped</option>
                <option value="Delivered">Delivered</option>
              </select>
            </div>

            <div className="moises-admin-order-sheet__block">
              <h4>Customer &amp; Shipping</h4>
              <p className="moises-admin-cell-primary">
                {inspectedOrder.shippingAddress?.fullName ||
                  inspectedOrder.user?.name ||
                  'Guest'}
              </p>
              {inspectedOrder.user?.email && (
                <p className="moises-admin-cell-sub">{inspectedOrder.user.email}</p>
              )}
              {inspectedOrder.shippingAddress && (
                <p className="moises-admin-cell-sub">
                  {inspectedOrder.shippingAddress.address},{' '}
                  {inspectedOrder.shippingAddress.city}{' '}
                  {inspectedOrder.shippingAddress.postalCode}
                </p>
              )}
            </div>

            <div className="moises-admin-order-sheet__block">
              <h4>Items ({(inspectedOrder.orderItems || []).length})</h4>
              <ul className="moises-admin-list">
                {(inspectedOrder.orderItems || []).map((item, idx) => (
                  <li key={`${item.product}-${idx}`} className="moises-admin-list__row">
                    <div className="moises-admin-list__info">
                      <span className="moises-admin-list__title">{item.name}</span>
                      <span className="moises-admin-list__meta tabular-nums">
                        Qty {item.qty} × ₹{Number(item.price || 0).toLocaleString()}
                      </span>
                    </div>
                    <strong className="tabular-nums">
                      ₹{Number((item.qty || 1) * (item.price || 0)).toLocaleString()}
                    </strong>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}

export default AdminDashboard;