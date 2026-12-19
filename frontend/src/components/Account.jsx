import { useState, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  ShoppingBag,
  MapPin,
  CreditCard,
  Lock,
  LogOut,
  Eye,
  EyeOff,
  AlertCircle,
  RefreshCw,
  Trash2,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import { toast } from '../lib/notify';
import { getMyOrders, clearOrders } from '../redux/orderSlice';
import { logout, setCredentials } from '../redux/authSlice';
import { clearCart } from '../redux/cartSlice';
import { Button, Input, EmptyState, LoadingSkeleton } from './ui';
import OrderTrackingTimeline from './OrderTrackingTimeline';
import AiProviderSettingsPanel from './AiProviderSettingsPanel';
import { isOrderActive } from '../lib/orderTracking';
import {
  parseNameParts,
  validateProfileForm,
  validateAddressForm,
  validateCardForm,
  validatePasswordForm,
  parseApiJson,
} from '../lib/accountValidation';

const INDIAN_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli',
  'Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

const ACCOUNT_TABS = [
  { id: 'personal', label: 'Personal Information', shortLabel: 'Profile', icon: User },
  { id: 'orders', label: 'My Orders', shortLabel: 'Orders', icon: ShoppingBag },
  { id: 'address', label: 'Manage Address', shortLabel: 'Addresses', icon: MapPin },
  { id: 'payment', label: 'Payment Method', shortLabel: 'Payments', icon: CreditCard },
  { id: 'ai-provider', label: 'AI Stylist Provider', shortLabel: 'AI Stylist', icon: KeyRound },
  { id: 'password', label: 'Password Manager', shortLabel: 'Password', icon: Lock },
];

function getCardNetwork(cardNumber = '') {
  const digits = String(cardNumber).replace(/\D/g, '');
  if (digits.startsWith('4')) return 'VISA';
  if (/^5[1-5]/.test(digits) || /^2[2-7]/.test(digits)) return 'MASTERCARD';
  if (/^3[47]/.test(digits)) return 'AMEX';
  if (/^6/.test(digits)) return 'RUPAY';
  return 'CARD';
}

function getOrderStatusVariant(status = '') {
  const normalized = String(status).toLowerCase();
  if (normalized === 'delivered') return 'is-success';
  if (normalized === 'shipped') return 'is-info';
  if (normalized === 'cancelled') return 'is-danger';
  return 'is-warn';
}

function Account() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { userInfo } = useSelector((state) => state.auth);
  const { myOrders, loading: ordersLoading, error: ordersError } = useSelector((state) => state.order);

  const [activeTab, setActiveTab] = useState(() => {
    const saved = sessionStorage.getItem('accountTab');
    return ACCOUNT_TABS.some((t) => t.id === saved) ? saved : 'personal';
  });

  useEffect(() => {
    sessionStorage.setItem('accountTab', activeTab);
  }, [activeTab]);

  // Pre-fill profile immediately from signed-in session
  const initialName = parseNameParts(userInfo?.name || '');
  const [profile, setProfile] = useState({
    firstName: initialName.firstName,
    lastName: initialName.lastName,
    email: userInfo?.email || '',
    phone: userInfo?.phone || '',
  });
  const [profileFieldErrors, setProfileFieldErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [profileAuthError, setProfileAuthError] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [newAddress, setNewAddress] = useState({
    firstName: initialName.firstName,
    lastName: initialName.lastName,
    streetAddress: '',
    city: '',
    state: '',
    zipCode: '',
    phone: userInfo?.phone || '',
  });
  const [addressFieldErrors, setAddressFieldErrors] = useState({});
  const [savingAddress, setSavingAddress] = useState(false);
  const [deletingAddressId, setDeletingAddressId] = useState(null);

  const [paymentMethods, setPaymentMethods] = useState([]);
  const [newCard, setNewCard] = useState({
    nameOnCard: userInfo?.name || '',
    cardNumber: '',
    expiryDate: '',
    cvv: '',
  });
  const [cardFieldErrors, setCardFieldErrors] = useState({});
  const [savingCard, setSavingCard] = useState(false);
  const [deletingCardId, setDeletingCardId] = useState(null);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordFieldErrors, setPasswordFieldErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [trackedOrderId, setTrackedOrderId] = useState('');

  const token = userInfo?.token;

  const handleSessionExpired = useCallback(() => {
    dispatch(logout());
    dispatch(clearOrders());
    dispatch(clearCart());
    navigate('/login');
  }, [dispatch, navigate]);

  const fetchProfileData = useCallback(async () => {
    if (!token) {
      setProfileLoading(false);
      setProfileAuthError(true);
      setProfileError('Your session has expired. Please sign in again.');
      return;
    }

    setProfileLoading(true);
    setProfileError('');
    setProfileAuthError(false);

    try {
      const response = await fetch('/api/users/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await parseApiJson(response);

      if (!response.ok) {
        if (response.status === 401) {
          setProfileAuthError(true);
          setProfileError(data.message || 'Your session could not be verified. Please sign in again.');
        } else {
          setProfileError(data.message || 'Could not load your saved profile details.');
        }
        return;
      }

      const parsed = parseNameParts(data.name || userInfo?.name || '');
      setProfile({
        firstName: parsed.firstName,
        lastName: parsed.lastName,
        email: data.email || userInfo?.email || '',
        phone: data.phone || '',
      });
      setAddresses(Array.isArray(data.addresses) ? data.addresses : []);
      setPaymentMethods(Array.isArray(data.paymentMethods) ? data.paymentMethods : []);
    } catch {
      setProfileError('Unable to reach the server. Check your connection and retry.');
    } finally {
      setProfileLoading(false);
    }
  }, [token, userInfo]);

  useEffect(() => {
    let cancelled = false;
    const loadProfile = async () => {
      await Promise.resolve();
      if (!cancelled) {
        await fetchProfileData();
      }
    };
    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [fetchProfileData]);

  useEffect(() => {
    if (activeTab === 'orders' && token) {
      dispatch(getMyOrders());
    }
  }, [activeTab, token, dispatch]);

  const handleLogout = () => {
    dispatch(logout());
    dispatch(clearOrders());
    dispatch(clearCart());
    toast.success('Logged out successfully.');
    navigate('/login');
  };

  // --- TAB 1: PERSONAL INFORMATION ---
  const handleProfileChange = (e) => {
    let { name, value } = e.target;
    if (name === 'firstName' || name === 'lastName') {
      value = value.replace(/[^A-Za-z\s]/g, '');
    }
    if (name === 'phone') {
      value = value.replace(/[^\d+\s-]/g, '').substring(0, 15);
    }
    setProfile((prev) => ({ ...prev, [name]: value }));
    setProfileFieldErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const submitProfile = async (e) => {
    e.preventDefault();
    const check = validateProfileForm(profile);
    if (!check.valid) {
      setProfileFieldErrors(check.errors);
      toast.error(check.message);
      return;
    }

    if (!token) {
      setProfileAuthError(true);
      setProfileError('Your session has expired. Please sign in again.');
      return;
    }

    setSavingProfile(true);
    setProfileFieldErrors({});
    try {
      const response = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'updateProfile',
          name: `${profile.firstName.trim()} ${profile.lastName.trim()}`.trim(),
          email: profile.email.trim(),
          phone: profile.phone.trim(),
        }),
      });
      const data = await parseApiJson(response);

      if (!response.ok) {
        if (response.status === 401) {
          setProfileAuthError(true);
          setProfileError(data.message || 'Session expired. Please sign in again.');
        } else {
          toast.error(data.message || 'Failed to update personal information.');
        }
        return;
      }

      dispatch(setCredentials({ ...userInfo, ...data }));
      toast.success('Personal information saved.');
    } catch {
      toast.error('Network error while saving personal information.');
    } finally {
      setSavingProfile(false);
    }
  };

  // --- TAB 3: ADDRESSES ---
  const handleAddressChange = (e) => {
    let { name, value } = e.target;
    if (name === 'firstName' || name === 'lastName' || name === 'city') {
      value = value.replace(/[^A-Za-z\s]/g, '');
    }
    if (name === 'zipCode') value = value.replace(/\D/g, '').substring(0, 6);
    if (name === 'phone') value = value.replace(/[^\d+\s-]/g, '').substring(0, 15);
    setNewAddress((prev) => ({ ...prev, [name]: value }));
    setAddressFieldErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const submitAddress = async (e) => {
    e.preventDefault();
    const check = validateAddressForm(newAddress);
    if (!check.valid) {
      setAddressFieldErrors(check.errors);
      toast.error(check.message);
      return;
    }

    if (!token) {
      setProfileAuthError(true);
      return;
    }

    setSavingAddress(true);
    setAddressFieldErrors({});
    try {
      const response = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'addAddress',
          address: {
            firstName: newAddress.firstName.trim(),
            lastName: newAddress.lastName.trim(),
            streetAddress: newAddress.streetAddress.trim(),
            city: newAddress.city.trim(),
            state: newAddress.state,
            zipCode: newAddress.zipCode.trim(),
            phone: newAddress.phone.trim(),
          },
        }),
      });
      const data = await parseApiJson(response);

      if (!response.ok) {
        if (response.status === 401) setProfileAuthError(true);
        toast.error(data.message || 'Failed to add address.');
        return;
      }

      setAddresses(Array.isArray(data) ? data : []);
      setNewAddress({
        firstName: '',
        lastName: '',
        streetAddress: '',
        city: '',
        state: '',
        zipCode: '',
        phone: '',
      });
      toast.success('Address added to your directory.');
    } catch {
      toast.error('Server connection failed while saving address.');
    } finally {
      setSavingAddress(false);
    }
  };

  const removeAddress = async (id) => {
    if (!token || deletingAddressId) return;
    setDeletingAddressId(id);
    try {
      const response = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'deleteAddress', addressId: id }),
      });
      const data = await parseApiJson(response);
      if (!response.ok) {
        toast.error(data.message || 'Could not remove address.');
        return;
      }
      setAddresses(Array.isArray(data) ? data : []);
      toast.info('Address removed.');
    } catch {
      toast.error('Unable to reach server while removing address.');
    } finally {
      setDeletingAddressId(null);
    }
  };

  // --- TAB 4: PAYMENT METHODS ---
  const handleCardChange = (e) => {
    let { name, value } = e.target;
    if (name === 'nameOnCard') value = value.replace(/[^A-Za-z\s]/g, '');
    if (name === 'cardNumber') value = value.replace(/\D/g, '').substring(0, 16);
    if (name === 'expiryDate') {
      const d = value.replace(/\D/g, '').substring(0, 4);
      value = d.length >= 3 ? `${d.substring(0, 2)}/${d.substring(2, 4)}` : d;
    }
    if (name === 'cvv') value = value.replace(/\D/g, '').substring(0, 4);
    setNewCard((prev) => ({ ...prev, [name]: value }));
    setCardFieldErrors((prev) => ({ ...prev, [name]: '', limit: '' }));
  };

  const submitCard = async (e) => {
    e.preventDefault();
    const check = validateCardForm(newCard, paymentMethods.length);
    if (!check.valid) {
      setCardFieldErrors(check.errors);
      toast.error(check.message);
      return;
    }

    if (!token) {
      setProfileAuthError(true);
      return;
    }

    setSavingCard(true);
    setCardFieldErrors({});
    try {
      const response = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'addCard',
          card: {
            nameOnCard: newCard.nameOnCard.trim(),
            cardNumber: newCard.cardNumber.replace(/\D/g, ''),
            expiryDate: newCard.expiryDate.trim(),
            cvv: newCard.cvv.trim(),
          },
        }),
      });
      const data = await parseApiJson(response);

      if (!response.ok) {
        if (response.status === 401) setProfileAuthError(true);
        toast.error(data.message || 'Could not save payment method.');
        return;
      }

      setPaymentMethods(Array.isArray(data) ? data : []);
      setNewCard({ nameOnCard: '', cardNumber: '', expiryDate: '', cvv: '' });
      toast.success('Payment method saved.');
    } catch {
      toast.error('Server connection failed while saving card.');
    } finally {
      setSavingCard(false);
    }
  };

  const removeCard = async (id) => {
    if (!token || deletingCardId) return;
    setDeletingCardId(id);
    try {
      const response = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'deleteCard', cardId: id }),
      });
      const data = await parseApiJson(response);
      if (!response.ok) {
        toast.error(data.message || 'Could not remove card.');
        return;
      }
      setPaymentMethods(Array.isArray(data) ? data : []);
      toast.info('Payment method removed.');
    } catch {
      toast.error('Unable to reach server while removing card.');
    } finally {
      setDeletingCardId(null);
    }
  };

  // --- TAB 5: PASSWORD MANAGER ---
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const check = validatePasswordForm(passwords);
    if (!check.valid) {
      setPasswordFieldErrors(check.errors);
      toast.error(check.message);
      return;
    }

    if (!token) {
      setProfileAuthError(true);
      return;
    }

    setSavingPassword(true);
    setPasswordFieldErrors({});
    try {
      const response = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'updatePassword',
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        }),
      });
      const data = await parseApiJson(response);

      if (!response.ok) {
        if (response.status === 401) {
          setProfileAuthError(true);
          toast.error(data.message || 'Session expired. Please sign in again.');
          return;
        }
        if (
          response.status === 400 &&
          String(data.message || '').toLowerCase().includes('wrong current password')
        ) {
          setPasswordFieldErrors({ currentPassword: 'Wrong current password.' });
        } else {
          toast.error(data.message || 'Failed to update password.');
        }
        return;
      }

      toast.success('Password updated successfully.');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch {
      toast.error('Network error while updating password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const displayName =
    `${profile.firstName} ${profile.lastName}`.trim() || userInfo?.name || 'Moises Member';
  const displayEmail = profile.email || userInfo?.email || '';
  const memberInitial = displayName.charAt(0).toUpperCase();

  const ordersLooksAuthError =
    Boolean(ordersError) &&
    /not authorized|token|sign in|session/i.test(String(ordersError));

  return (
    <div className="moises-account-page">
      <div className="ds-container moises-account-container">
        {/* Editorial Page Header */}
        <header className="moises-account-header">
          <div className="moises-account-header__copy">
            <nav className="moises-account-breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">My Account</span>
            </nav>
            <span className="moises-account-eyebrow">Member Profile</span>
            <h1 className="moises-account-title">My Account</h1>
            <p className="moises-account-subtitle">
              Signed in as <strong>{displayName}</strong>
              {displayEmail ? ` · ${displayEmail}` : ''}
            </p>
          </div>

          <div className="moises-account-header__actions">
            {userInfo?.role === 'admin' && (
              <Link to="/admin" className="ds-btn ds-btn--secondary ds-btn--sm">
                <ShieldCheck size={15} aria-hidden="true" />
                <span>Admin Console</span>
              </Link>
            )}
            <Button
              variant="outline"
              size="sm"
              leftIcon={<LogOut size={15} />}
              onClick={handleLogout}
              className="moises-account-header__logout"
            >
              Sign Out
            </Button>
          </div>
        </header>

        {/* Global Profile Fetch / Auth Banner */}
        {profileError && (
          <div className="moises-account-banner is-error" role="alert">
            <div className="moises-account-banner__msg">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{profileError}</span>
            </div>
            <div className="moises-account-banner__actions">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<RefreshCw size={14} />}
                onClick={fetchProfileData}
              >
                Retry
              </Button>
              {profileAuthError && (
                <Button variant="primary" size="sm" onClick={handleSessionExpired}>
                  Sign In Again
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Mobile / Tablet Horizontal Scrollable Tabs */}
        <nav className="moises-account-tabs" aria-label="Account sections">
          {ACCOUNT_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActiveTab(tab.id)}
                className={`moises-account-tab-pill ${isActive ? 'is-active' : ''}`}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{tab.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Desktop 2-Column Editorial Shell */}
        <div className="moises-account-grid">
          <aside className="moises-account-rail" aria-label="Account navigation">
            <div className="moises-account-member">
              <span className="moises-account-member__avatar" aria-hidden="true">
                {memberInitial}
              </span>
              <div className="moises-account-member__meta">
                <strong>{displayName}</strong>
                <span>{displayEmail || 'Registered Client'}</span>
              </div>
            </div>

            <ul className="moises-account-nav">
              {ACCOUNT_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <li key={tab.id}>
                    <button
                      type="button"
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => setActiveTab(tab.id)}
                      className={`moises-account-nav__btn ${isActive ? 'is-active' : ''}`}
                    >
                      <Icon size={17} strokeWidth={1.7} aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="moises-account-rail__foot">
              <button
                type="button"
                onClick={handleLogout}
                className="moises-account-nav__btn is-danger"
              >
                <LogOut size={17} strokeWidth={1.7} aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </aside>

          {/* Active Sub-Section Panel */}
          <main className="moises-account-panel">
            {/* TAB 1: PERSONAL INFORMATION */}
            {activeTab === 'personal' && (
              <section className="moises-account-section" aria-labelledby="acc-personal-heading">
                <div className="moises-account-section__head">
                  <div>
                    <h2 id="acc-personal-heading" className="moises-account-section__title">
                      Personal Information
                    </h2>
                    <p className="moises-account-section__desc">
                      Manage your name, email address, and primary contact number for order updates.
                    </p>
                  </div>
                </div>

                {profileLoading ? (
                  <div className="moises-account-skeleton-stack">
                    <LoadingSkeleton count={4} height="44px" />
                  </div>
                ) : (
                  <form onSubmit={submitProfile} className="moises-account-form" noValidate>
                    <div className="moises-account-form-row">
                      <Input
                        label="First Name"
                        name="firstName"
                        type="text"
                        value={profile.firstName}
                        onChange={handleProfileChange}
                        placeholder="First name"
                        error={profileFieldErrors.firstName}
                        autoComplete="given-name"
                      />
                      <Input
                        label="Last Name"
                        name="lastName"
                        type="text"
                        value={profile.lastName}
                        onChange={handleProfileChange}
                        placeholder="Last name"
                        error={profileFieldErrors.lastName}
                        autoComplete="family-name"
                      />
                    </div>

                    <Input
                      label="Email Address"
                      name="email"
                      type="email"
                      value={profile.email}
                      onChange={handleProfileChange}
                      placeholder="you@example.com"
                      error={profileFieldErrors.email}
                      autoComplete="email"
                    />

                    <Input
                      label="Phone Number"
                      name="phone"
                      type="tel"
                      value={profile.phone}
                      onChange={handleProfileChange}
                      placeholder="+91 9800000000"
                      hint="Used for courier delivery notifications."
                      error={profileFieldErrors.phone}
                      autoComplete="tel"
                    />

                    <div className="moises-account-form__actions">
                      <Button type="submit" variant="primary" size="md" loading={savingProfile}>
                        Save Changes
                      </Button>
                    </div>
                  </form>
                )}
              </section>
            )}

            {/* TAB 2: MY ORDERS */}
            {activeTab === 'orders' && (
              <section className="moises-account-section" aria-labelledby="acc-orders-heading">
                <div className="moises-account-section__head">
                  <div>
                    <h2 id="acc-orders-heading" className="moises-account-section__title">
                      My Orders
                    </h2>
                    <p className="moises-account-section__desc">
                      Track fulfillment status, order summaries, and past purchases.
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<RefreshCw size={14} />}
                    onClick={() => dispatch(getMyOrders())}
                    loading={ordersLoading}
                  >
                    Refresh
                  </Button>
                </div>

                {ordersLoading ? (
                  <div className="moises-account-skeleton-stack">
                    <LoadingSkeleton count={3} height="104px" />
                  </div>
                ) : ordersError ? (
                  <div className="moises-account-banner is-error" role="alert">
                    <div className="moises-account-banner__msg">
                      <AlertCircle size={18} aria-hidden="true" />
                      <span>{ordersError}</span>
                    </div>
                    <div className="moises-account-banner__actions">
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<RefreshCw size={14} />}
                        onClick={() => dispatch(getMyOrders())}
                      >
                        Retry
                      </Button>
                      {ordersLooksAuthError && (
                        <Button variant="primary" size="sm" onClick={handleSessionExpired}>
                          Sign In Again
                        </Button>
                      )}
                    </div>
                  </div>
                ) : !myOrders || myOrders.length === 0 ? (
                  <EmptyState
                    icon={<ShoppingBag size={24} strokeWidth={1.5} />}
                    title="No orders yet"
                    description="When you complete a purchase at Moises, your order receipts and live delivery tracking will appear here."
                    action={
                      <Link to="/shop" className="ds-btn ds-btn--primary ds-btn--sm">
                        Explore Collection
                      </Link>
                    }
                  />
                ) : (
                  <>
                    <OrderTrackingTimeline
                      orders={myOrders}
                      selectedOrderId={trackedOrderId}
                      onSelectOrder={(orderId) => setTrackedOrderId(orderId)}
                    />

                    <div
                      className="moises-account-orders-list"
                      role="region"
                      aria-label="Order history"
                      data-lenis-prevent="true"
                    >
                      {myOrders.map((order) => {
                        const status = order.orderStatus || 'Pending';
                        const items = Array.isArray(order.orderItems) ? order.orderItems : [];
                        const itemSummary =
                          items.length > 0
                            ? items.map((item) => `${item.qty || 1}× ${item.name}`).join(', ')
                            : 'Order items';
                        const activeDefaultId = (myOrders.find(isOrderActive) || {})._id || '';
                        const currentTrackedId = trackedOrderId || String(activeDefaultId);
                        const isCurrentlyTracked = String(order._id) === String(currentTrackedId);

                        return (
                          <article
                            key={order._id}
                            className={`moises-account-order-card ${isCurrentlyTracked ? 'is-tracked' : ''}`}
                          >
                            <div className="moises-account-order-card__top">
                              <div className="moises-account-order-card__id">
                                <span className="moises-account-order-label">Order</span>
                                <strong className="slashed-zero">
                                  #{String(order._id).slice(-8).toUpperCase()}
                                </strong>
                              </div>
                              <span
                                className={`moises-account-status-badge ${getOrderStatusVariant(
                                  status
                                )}`}
                              >
                                <span className="moises-account-status-dot" aria-hidden="true" />
                                <span>{status}</span>
                              </span>
                            </div>

                            <p className="moises-account-order-card__items">{itemSummary}</p>

                            <div className="moises-account-order-card__foot">
                              <div className="moises-account-order-card__meta-group">
                                <span className="moises-account-order-card__date tabular-nums">
                                  Placed{' '}
                                  {order.createdAt
                                    ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                                        year: 'numeric',
                                        month: 'short',
                                        day: 'numeric',
                                      })
                                    : 'Recently'}
                                </span>
                                <span className="moises-account-order-card__total tabular-nums">
                                  Total ₹
                                  {Number(order.totalPrice || 0).toLocaleString('en-IN', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setTrackedOrderId(String(order._id))}
                                className={`moises-account-order-track-btn ${isCurrentlyTracked ? 'is-active' : ''}`}
                              >
                                {isCurrentlyTracked ? 'Viewing Timeline' : 'Track Timeline'}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </>
                )}
              </section>
            )}

            {/* TAB 3: MANAGE ADDRESS */}
            {activeTab === 'address' && (
              <section className="moises-account-section" aria-labelledby="acc-address-heading">
                <div className="moises-account-section__head">
                  <div>
                    <h2 id="acc-address-heading" className="moises-account-section__title">
                      Manage Address
                    </h2>
                    <p className="moises-account-section__desc">
                      Saved shipping destinations for faster checkout across India.
                    </p>
                  </div>
                </div>

                {profileLoading ? (
                  <LoadingSkeleton count={2} height="86px" />
                ) : addresses.length === 0 ? (
                  <EmptyState
                    icon={<MapPin size={24} strokeWidth={1.5} />}
                    title="No saved addresses"
                    description="Add a delivery address below so it is ready at checkout."
                  />
                ) : (
                  <div className="moises-account-cards-grid">
                    {addresses.map((addr) => (
                      <article key={addr._id} className="moises-account-item-card">
                        <div className="moises-account-item-card__body">
                          <h4>
                            {addr.firstName} {addr.lastName}
                          </h4>
                          <p>
                            {addr.streetAddress}, {addr.city}, {addr.state} {addr.zipCode}
                          </p>
                          <span className="moises-account-item-card__meta tabular-nums">
                            Ph: {addr.phone}
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={deletingAddressId === addr._id}
                          leftIcon={<Trash2 size={14} />}
                          onClick={() => removeAddress(addr._id)}
                          className="moises-account-danger-btn"
                        >
                          Remove
                        </Button>
                      </article>
                    ))}
                  </div>
                )}

                <div className="moises-account-divider" />

                <div className="moises-account-subblock">
                  <h3 className="moises-account-subblock__title">Add New Address</h3>
                  <form onSubmit={submitAddress} className="moises-account-form" noValidate>
                    <div className="moises-account-form-row">
                      <Input
                        label="First Name *"
                        name="firstName"
                        type="text"
                        value={newAddress.firstName}
                        onChange={handleAddressChange}
                        placeholder="Recipient first name"
                        error={addressFieldErrors.firstName}
                      />
                      <Input
                        label="Last Name *"
                        name="lastName"
                        type="text"
                        value={newAddress.lastName}
                        onChange={handleAddressChange}
                        placeholder="Recipient last name"
                        error={addressFieldErrors.lastName}
                      />
                    </div>

                    <Input
                      label="Street Address *"
                      name="streetAddress"
                      type="text"
                      value={newAddress.streetAddress}
                      onChange={handleAddressChange}
                      placeholder="House / Flat no., Building, Street"
                      error={addressFieldErrors.streetAddress}
                    />

                    <div className="moises-account-form-row">
                      <Input
                        label="City *"
                        name="city"
                        type="text"
                        value={newAddress.city}
                        onChange={handleAddressChange}
                        placeholder="City"
                        error={addressFieldErrors.city}
                      />

                      <div className="ds-field">
                        <label htmlFor="acc-address-state" className="ds-field__label">
                          State *
                        </label>
                        <select
                          id="acc-address-state"
                          name="state"
                          value={newAddress.state}
                          onChange={handleAddressChange}
                          aria-invalid={Boolean(addressFieldErrors.state) || undefined}
                          className={`ds-input ${addressFieldErrors.state ? 'is-error' : ''}`}
                        >
                          <option value="">Select State</option>
                          {INDIAN_STATES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        {addressFieldErrors.state && (
                          <span className="ds-field__error" role="alert">
                            <AlertCircle size={13} aria-hidden="true" />
                            <span>{addressFieldErrors.state}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="moises-account-form-row">
                      <Input
                        label="Postal / Zip Code *"
                        name="zipCode"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={newAddress.zipCode}
                        onChange={handleAddressChange}
                        placeholder="400001"
                        error={addressFieldErrors.zipCode}
                      />
                      <Input
                        label="Phone *"
                        name="phone"
                        type="tel"
                        value={newAddress.phone}
                        onChange={handleAddressChange}
                        placeholder="+91 9800000000"
                        error={addressFieldErrors.phone}
                      />
                    </div>

                    <div className="moises-account-form__actions">
                      <Button type="submit" variant="primary" size="md" loading={savingAddress}>
                        Add Address
                      </Button>
                    </div>
                  </form>
                </div>
              </section>
            )}

            {/* TAB 4: PAYMENT METHOD */}
            {activeTab === 'payment' && (
              <section className="moises-account-section" aria-labelledby="acc-payment-heading">
                <div className="moises-account-section__head">
                  <div>
                    <h2 id="acc-payment-heading" className="moises-account-section__title">
                      Payment Method
                    </h2>
                    <p className="moises-account-section__desc">
                      Manage up to 2 saved cards for express Moises checkout.
                    </p>
                  </div>
                </div>

                {profileLoading ? (
                  <LoadingSkeleton count={2} height="96px" />
                ) : paymentMethods.length === 0 ? (
                  <EmptyState
                    icon={<CreditCard size={24} strokeWidth={1.5} />}
                    title="No saved cards"
                    description="Save a card below for quick and secure checkout."
                  />
                ) : (
                  <div className="moises-account-cards-grid">
                    {paymentMethods.map((card) => (
                      <article key={card._id} className="moises-account-payment-tile">
                        <div className="moises-account-payment-tile__top">
                          <span className="moises-account-card-brand">
                            {getCardNetwork(card.cardNumber)}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            loading={deletingCardId === card._id}
                            leftIcon={<Trash2 size={14} />}
                            onClick={() => removeCard(card._id)}
                            className="moises-account-danger-btn"
                          >
                            Remove
                          </Button>
                        </div>

                        <div className="moises-account-card-digits slashed-zero">
                          •••• •••• •••• {String(card.cardNumber || '').slice(-4) || '0000'}
                        </div>

                        <div className="moises-account-payment-tile__foot">
                          <span>{card.nameOnCard || displayName}</span>
                          <span className="slashed-zero">Expires {card.expiryDate}</span>
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                <div className="moises-account-divider" />

                <div className="moises-account-subblock">
                  <div className="moises-account-subblock__head">
                    <h3 className="moises-account-subblock__title">Add New Card</h3>
                    <span className="moises-account-limit-note tabular-nums">
                      {paymentMethods.length} / 2 saved
                    </span>
                  </div>

                  {cardFieldErrors.limit && (
                    <div className="moises-account-banner is-error" role="alert">
                      <div className="moises-account-banner__msg">
                        <AlertCircle size={18} aria-hidden="true" />
                        <span>{cardFieldErrors.limit}</span>
                      </div>
                    </div>
                  )}

                  <form onSubmit={submitCard} className="moises-account-form" noValidate>
                    <Input
                      label="Name on Card"
                      name="nameOnCard"
                      type="text"
                      value={newCard.nameOnCard}
                      onChange={handleCardChange}
                      placeholder="Cardholder full name"
                      error={cardFieldErrors.nameOnCard}
                      disabled={paymentMethods.length >= 2}
                    />

                    <Input
                      label="Card Number"
                      name="cardNumber"
                      type="text"
                      inputMode="numeric"
                      value={newCard.cardNumber}
                      onChange={handleCardChange}
                      placeholder="0000 0000 0000 0000"
                      error={cardFieldErrors.cardNumber}
                      disabled={paymentMethods.length >= 2}
                    />

                    <div className="moises-account-form-row">
                      <Input
                        label="Expiry Date"
                        name="expiryDate"
                        type="text"
                        inputMode="numeric"
                        value={newCard.expiryDate}
                        onChange={handleCardChange}
                        placeholder="MM/YY"
                        error={cardFieldErrors.expiryDate}
                        disabled={paymentMethods.length >= 2}
                      />
                      <Input
                        label="CVV"
                        name="cvv"
                        type="password"
                        inputMode="numeric"
                        value={newCard.cvv}
                        onChange={handleCardChange}
                        placeholder="•••"
                        error={cardFieldErrors.cvv}
                        disabled={paymentMethods.length >= 2}
                      />
                    </div>

                    <div className="moises-account-form__actions">
                      <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        loading={savingCard}
                        disabled={paymentMethods.length >= 2}
                      >
                        {paymentMethods.length >= 2 ? 'Maximum 2 Cards Saved' : 'Save Card'}
                      </Button>
                    </div>
                  </form>
                </div>
              </section>
            )}

            {/* TAB 5: PASSWORD MANAGER */}
            {activeTab === 'password' && (
              <section className="moises-account-section" aria-labelledby="acc-password-heading">
                <div className="moises-account-section__head">
                  <div>
                    <h2 id="acc-password-heading" className="moises-account-section__title">
                      Password Manager
                    </h2>
                    <p className="moises-account-section__desc">
                      Use at least 6 characters and avoid reusing passwords from other services.
                    </p>
                  </div>
                </div>

                <form onSubmit={handlePasswordSubmit} className="moises-account-form" noValidate>
                  <Input
                    label="Current Password"
                    name="currentPassword"
                    type={showCurrent ? 'text' : 'password'}
                    value={passwords.currentPassword}
                    onChange={(e) => {
                      setPasswords((p) => ({ ...p, currentPassword: e.target.value }));
                      setPasswordFieldErrors((p) => ({ ...p, currentPassword: '' }));
                    }}
                    placeholder="Enter current password"
                    error={passwordFieldErrors.currentPassword}
                    autoComplete="current-password"
                    rightIcon={
                      <button
                        type="button"
                        onClick={() => setShowCurrent((s) => !s)}
                        className="moises-account-eye-btn"
                        aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                        aria-pressed={showCurrent}
                      >
                        {showCurrent ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    }
                  />

                  <Input
                    label="New Password"
                    name="newPassword"
                    type={showNew ? 'text' : 'password'}
                    value={passwords.newPassword}
                    onChange={(e) => {
                      setPasswords((p) => ({ ...p, newPassword: e.target.value }));
                      setPasswordFieldErrors((p) => ({ ...p, newPassword: '' }));
                    }}
                    placeholder="Minimum 6 characters"
                    error={passwordFieldErrors.newPassword}
                    autoComplete="new-password"
                    rightIcon={
                      <button
                        type="button"
                        onClick={() => setShowNew((s) => !s)}
                        className="moises-account-eye-btn"
                        aria-label={showNew ? 'Hide new password' : 'Show new password'}
                        aria-pressed={showNew}
                      >
                        {showNew ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    }
                  />

                  <Input
                    label="Confirm New Password"
                    name="confirmPassword"
                    type={showConfirm ? 'text' : 'password'}
                    value={passwords.confirmPassword}
                    onChange={(e) => {
                      setPasswords((p) => ({ ...p, confirmPassword: e.target.value }));
                      setPasswordFieldErrors((p) => ({ ...p, confirmPassword: '' }));
                    }}
                    placeholder="Re-enter new password"
                    error={passwordFieldErrors.confirmPassword}
                    autoComplete="new-password"
                    rightIcon={
                      <button
                        type="button"
                        onClick={() => setShowConfirm((s) => !s)}
                        className="moises-account-eye-btn"
                        aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                        aria-pressed={showConfirm}
                      >
                        {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    }
                  />

                  <div className="moises-account-form__actions">
                    <Button type="submit" variant="primary" size="md" loading={savingPassword}>
                      Update Password
                    </Button>
                  </div>
                </form>
              </section>
            )}

            {/* TAB 6: AI STYLIST PROVIDER */}
            {activeTab === 'ai-provider' && (
              <section className="moises-account-section" aria-labelledby="acc-ai-provider-heading">
                <div className="moises-account-section__head">
                  <div>
                    <h2 id="acc-ai-provider-heading" className="moises-account-section__title">
                      AI Stylist Provider
                    </h2>
                    <p className="moises-account-section__desc">
                      Use Moises&apos; default Gemini styling service or connect your own Gemini,
                      OpenAI, Anthropic, or OpenRouter key for this session.
                    </p>
                  </div>
                </div>

                <AiProviderSettingsPanel variant="account" />
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

export default Account;