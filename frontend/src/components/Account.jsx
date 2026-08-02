import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { getMyOrders, clearOrders } from '../redux/orderSlice';
import { logout, setCredentials } from '../redux/authSlice';
import { toast } from 'react-toastify';
import { Eye, EyeOff } from 'lucide-react';

const indianStates = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", 
  "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli", "Daman and Diu", "Delhi", "Goa", 
  "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", 
  "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", 
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", 
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"
];

function Account() {
  // 1. Tell React to check the browser's memory first. If it's empty, default to 'personal'.
  const [activeTab, setActiveTab] = useState(sessionStorage.getItem('accountTab') || 'personal');

  // 2. Every time the user clicks a new tab, secretly save that tab's name into the browser's memory!
  useEffect(() => {
    sessionStorage.setItem('accountTab', activeTab);
  }, [activeTab]);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const { userInfo } = useSelector((state) => state.auth);
  const { myOrders, loading: ordersLoading, error: ordersError } = useSelector((state) => state.order);

  const [profile, setProfile] = useState({ firstName: '', lastName: '', email: '', phone: '' });
  const [addresses, setAddresses] = useState([]);
  const [newAddress, setNewAddress] = useState({ firstName: '', lastName: '', streetAddress: '', city: '', state: '', zipCode: '', phone: '' });
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [newCard, setNewCard] = useState({ nameOnCard: '', cardNumber: '', expiryDate: '', cvv: '' });
  
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passError, setPassError] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const response = await fetch('https://moises-backend-1p7d.onrender.com/api/users/profile', {
          headers: { Authorization: `Bearer ${userInfo.token}` }
        });
        const data = await response.json();
        if (response.ok) {
          const names = data.name.split(' ');
          setProfile({
            firstName: names[0] || '',
            lastName: names.slice(1).join(' ') || '',
            email: data.email || '',
            phone: data.phone || ''
          });
          setAddresses(data.addresses || []);
          setPaymentMethods(data.paymentMethods || []);
        }
      } catch (error) { console.error("Failed to load profile data"); }
    };
    if (userInfo) fetchProfileData();
  }, [userInfo]);

  useEffect(() => {
    if (activeTab === 'orders' && userInfo) { dispatch(getMyOrders()); }
  }, [activeTab, userInfo, dispatch]);

  const handleLogout = () => {
    dispatch(logout());
    dispatch(clearOrders());
    toast.success('Logged out successfully!');
    navigate('/login');
  };

  // --- TAB 1: PROFILE LOGIC ---
  const handleProfileChange = (e) => {
    let { name, value } = e.target;
    if (name === 'firstName' || name === 'lastName') value = value.replace(/[^A-Za-z\s]/g, '');
    if (name === 'phone') value = value.replace(/[^\d+]/g, '').substring(0, 13); 
    setProfile(prev => ({ ...prev, [name]: value }));
  };

  const submitProfile = async () => {
    // 🚦 STRICT VALIDATION: Check for empty fields
    if (!profile.firstName || !profile.lastName || !profile.email || !profile.phone) {
      return toast.error("Please fill all Personal Information fields!");
    }

    try {
      const response = await fetch('https://moises-backend-1p7d.onrender.com/api/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userInfo.token}` },
        body: JSON.stringify({ action: 'updateProfile', name: `${profile.firstName} ${profile.lastName}`.trim(), email: profile.email, phone: profile.phone })
      });
      const data = await response.json();
      if (response.ok) {
        dispatch(setCredentials(data));
        toast.success("Personal Information Updated");
      } else { toast.error(data.message); }
    } catch (error) { toast.error("Update failed"); }
  };

  // --- TAB 3: ADDRESS LOGIC ---
  const handleAddressChange = (e) => {
    let { name, value } = e.target;
    if (name === 'firstName' || name === 'lastName' || name === 'city') value = value.replace(/[^A-Za-z\s]/g, '');
    if (name === 'zipCode') value = value.replace(/\D/g, '').substring(0, 6);
    if (name === 'phone') value = value.replace(/[^\d+]/g, '').substring(0, 13);
    setNewAddress(prev => ({ ...prev, [name]: value }));
  };

  const submitAddress = async () => {
    // 🚦 STRICT VALIDATION: Check for empty fields
    if (!newAddress.firstName || !newAddress.lastName || !newAddress.streetAddress || !newAddress.city || !newAddress.state || !newAddress.zipCode || !newAddress.phone) {
      return toast.error("Please fill in all Address fields and select a State!");
    }

    try {
      const response = await fetch('https://moises-backend-1p7d.onrender.com/api/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userInfo.token}` },
        body: JSON.stringify({ action: 'addAddress', address: newAddress })
      });
      if (response.ok) {
        setAddresses(await response.json());
        setNewAddress({ firstName: '', lastName: '', streetAddress: '', city: '', state: '', zipCode: '', phone: '' });
        toast.success("New Address Added");
      } else { toast.error("Failed to add address"); }
    } catch (error) { toast.error("Server connection failed"); }
  };

  const removeAddress = async (id) => {
    const response = await fetch('https://moises-backend-1p7d.onrender.com/api/users/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userInfo.token}` },
      body: JSON.stringify({ action: 'deleteAddress', addressId: id })
    });
    if (response.ok) { setAddresses(await response.json()); toast.info("Address Removed"); }
  };

  // --- TAB 4: CARD LOGIC ---
  const handleCardChange = (e) => {
    let { name, value } = e.target;
    if (name === 'nameOnCard') value = value.replace(/[^A-Za-z\s]/g, '');
    if (name === 'cardNumber') value = value.replace(/\D/g, '').substring(0, 16);
    if (name === 'expiryDate') {
      const d = value.replace(/\D/g, '').substring(0, 4);
      value = d.length >= 3 ? `${d.substring(0, 2)}/${d.substring(2, 4)}` : d;
    }
    if (name === 'cvv') value = value.replace(/\D/g, '').substring(0, 3);
    setNewCard(prev => ({ ...prev, [name]: value }));
  };

  const submitCard = async () => {
    // 🚦 STRICT VALIDATION: Check for empty fields
    if (!newCard.nameOnCard || !newCard.cardNumber || !newCard.expiryDate || !newCard.cvv) {
      return toast.error("Please fill in all Card details!");
    }

    try {
      const response = await fetch('https://moises-backend-1p7d.onrender.com/api/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userInfo.token}` },
        body: JSON.stringify({ action: 'addCard', card: newCard })
      });
      const data = await response.json();
      if (response.ok) {
        setPaymentMethods(data);
        setNewCard({ nameOnCard: '', cardNumber: '', expiryDate: '', cvv: '' });
        toast.success("Card Added");
      } else { toast.error(data.message); } 
    } catch (error) { toast.error("Server connection failed"); }
  };

  const removeCard = async (id) => {
    const response = await fetch('https://moises-backend-1p7d.onrender.com/api/users/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userInfo.token}` },
      body: JSON.stringify({ action: 'deleteCard', cardId: id })
    });
    if (response.ok) { setPaymentMethods(await response.json()); toast.info("Card Removed"); }
  };

  // --- TAB 5: PASSWORD LOGIC ---
  const handlePasswordSubmit = async () => {
    // 🚦 STRICT VALIDATION: Check for empty fields
    if (!passwords.currentPassword || !passwords.newPassword || !passwords.confirmPassword) {
      return toast.error("Please fill in all Password fields!");
    }
    if (passwords.newPassword !== passwords.confirmPassword) return toast.error("New Passwords do not match!");
    setPassError(false); 

    try {
      const response = await fetch('https://moises-backend-1p7d.onrender.com/api/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userInfo.token}` },
        body: JSON.stringify({ action: 'updatePassword', currentPassword: passwords.currentPassword, newPassword: passwords.newPassword })
      });
      const data = await response.json();
      
      if (response.ok) {
        toast.success("Password Updated Successfully");
        setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        if (data.message === 'Wrong Current Password') setPassError(true);
        else toast.error(data.message);
      }
    } catch (error) { toast.error("Failed to update password"); }
  };

  return (
    <div className="account-page-wrapper bg-gradient-account">
      <div className="breadcrumb-header">
        <h1>My Account</h1>
        <p>Home / My Account</p>
      </div>

      <div className="account-layout-container">
        
        {/* LEFT SIDEBAR */}
        <aside className="account-sidebar glass-panel">
          <ul className="account-menu">
            <li className={activeTab === 'personal' ? 'active-menu-item' : ''} onClick={() => setActiveTab('personal')}>Personal Information</li>
            <li className={activeTab === 'orders' ? 'active-menu-item' : ''} onClick={() => setActiveTab('orders')}>My Orders</li>
            <li className={activeTab === 'address' ? 'active-menu-item' : ''} onClick={() => setActiveTab('address')}>Manage Address</li>
            <li className={activeTab === 'payment' ? 'active-menu-item' : ''} onClick={() => setActiveTab('payment')}>Payment Method</li>
            <li className={activeTab === 'password' ? 'active-menu-item' : ''} onClick={() => setActiveTab('password')}>Password Manager</li>
            <li className="logout-text" onClick={handleLogout} style={{ cursor: 'pointer' }}>Logout</li>
          </ul>
        </aside>

        {/* RIGHT CONTENT AREA */}
        <main className="account-content glass-panel">
          
          {/* TAB 1: PERSONAL INFORMATION */}
          {activeTab === 'personal' && (
            <div className="tab-pane-fade">
              <h3>Personal Information</h3>
              <form className="account-form">
                <div className="form-row">
                  <div className="input-group">
                    <label>First Name</label>
                    <input name="firstName" value={profile.firstName} onChange={handleProfileChange} type="text" placeholder="First Name" />
                  </div>
                  <div className="input-group">
                    <label>Last Name</label>
                    <input name="lastName" value={profile.lastName} onChange={handleProfileChange} type="text" placeholder="Last Name" />
                  </div>
                </div>
                <div className="input-group">
                  <label>Email Address</label>
                  <input name="email" value={profile.email} onChange={handleProfileChange} type="email" />
                </div>
                <div className="input-group">
                  <label>Phone Number</label>
                  <input name="phone" value={profile.phone} onChange={handleProfileChange} type="tel" placeholder="+91 0000000000" />
                </div>
                <div style={{ width: '200px', marginTop: '20px' }}>
                  <button type="button" onClick={submitProfile} className="push-btn">
                    <span className="button_top">Save Changes</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: MY ORDERS */}
          {activeTab === 'orders' && (
            <div className="tab-pane-fade">
              <h3>Order History</h3>
              {ordersLoading ? (
                <p style={{ color: '#888', marginTop: '20px' }}>Loading your secure order history...</p>
              ) : ordersError ? (
                <p style={{ color: '#ef4444', marginTop: '20px' }}>{ordersError}</p>
              ) : !myOrders || myOrders.length === 0 ? (
                <p style={{ color: '#888', marginTop: '20px' }}>You haven't placed any orders yet.</p>
              ) : (
                <div className="order-scroll-container" style={{ maxHeight: '450px', overflowY: 'auto', paddingRight: '10px' }}>
                  {myOrders.map((order) => (
                    <div key={order._id} className="order-card" style={{ marginBottom: '15px' }}>
                      <div className="order-header">
                        <span className="order-id">Order #{order._id.substring(0, 8).toUpperCase()}</span>
                        <span className={`status-badge ${order.orderStatus === 'Delivered' ? 'delivered' : 'processing'}`}
                              style={{ 
                                backgroundColor: order.orderStatus === 'Delivered' ? '#d1fae5' : '#fef3c7', 
                                color: order.orderStatus === 'Delivered' ? '#065f46' : '#92400e',
                                padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold'
                              }}>
                          {order.orderStatus || 'Processing'}
                        </span>
                      </div>
                      <p className="order-items" style={{ color: '#555', marginTop: '10px' }}>
                        {order.orderItems.map(item => `${item.qty}x ${item.name}`).join(', ')}
                      </p>
                      <div className="order-footer" style={{ display: 'flex', justifyContent: 'space-between', marginTop: '15px', borderTop: '1px solid #eee', paddingTop: '10px' }}>
                        <span className="order-date" style={{ color: '#888', fontSize: '14px' }}>
                          {new Date(order.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                        </span>
                        <span className="order-total" style={{ fontWeight: 'bold', color: '#111' }}>
                          Total: ₹{order.totalPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MANAGE ADDRESS */}
          {activeTab === 'address' && (
            <div className="tab-pane-fade">
              <div className="saved-addresses">
                {addresses.map(addr => (
                  <div key={addr._id} className="address-card" style={{ display: 'flex', justifyContent: 'space-between', padding: '15px', borderBottom: '1px solid #eee' }}>
                    <div>
                      <h4 style={{ margin: '0 0 5px 0' }}>{addr.firstName} {addr.lastName}</h4>
                      <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>{addr.streetAddress}, {addr.city}, {addr.state} {addr.zipCode}</p>
                      <p style={{ margin: '5px 0 0 0', color: '#888', fontSize: '12px' }}>Ph: {addr.phone}</p>
                    </div>
                    <div>
                      <button onClick={() => removeAddress(addr._id)} className="text-btn danger" style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontWeight: 'bold' }}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="add-address-section" style={{ marginTop: '30px' }}>
                <h3>Add New Address</h3>
                <form className="account-form">
                  <div className="form-row">
                    <div className="input-group"><label>First Name *</label><input name="firstName" value={newAddress.firstName} onChange={handleAddressChange} type="text" /></div>
                    <div className="input-group"><label>Last Name *</label><input name="lastName" value={newAddress.lastName} onChange={handleAddressChange} type="text" /></div>
                  </div>
                  <div className="input-group"><label>Street Address *</label><input name="streetAddress" value={newAddress.streetAddress} onChange={handleAddressChange} type="text" /></div>
                  <div className="form-row">
                    <div className="input-group"><label>City *</label><input name="city" value={newAddress.city} onChange={handleAddressChange} type="text" /></div>
                    <div className="input-group">
                      <label>State *</label>
                      <select name="state" value={newAddress.state} onChange={handleAddressChange} style={{ padding: '10px', borderRadius: '5px', border: '1px solid #ccc', width: '100%' }}>
                        <option value="">Select State</option>
                        {indianStates.map(st => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="input-group"><label>Zip Code *</label><input name="zipCode" value={newAddress.zipCode} onChange={handleAddressChange} type="text" maxLength="6" /></div>
                    <div className="input-group"><label>Phone *</label><input name="phone" value={newAddress.phone} onChange={handleAddressChange} type="text" /></div>
                  </div>
                  <div style={{ width: '200px', marginTop: '20px' }}>
                    <button type="button" onClick={submitAddress} className="push-btn"><span className="button_top">Add Address</span></button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* TAB 4: PAYMENT METHOD */}
          {activeTab === 'payment' && (
            <div className="tab-pane-fade">
              <h3>Saved Payment Methods</h3>
              {paymentMethods.map(card => (
                <div key={card._id} className="payment-card glass-panel" style={{ display: 'flex', justifyContent: 'space-between', padding: '15px', marginBottom: '15px' }}>
                  <div>
                    <div style={{ fontWeight: 'bold', fontSize: '18px', color: '#1d4ed8' }}>VISA</div>
                    <div style={{ letterSpacing: '2px', margin: '10px 0' }}>**** **** **** {card.cardNumber.slice(-4)}</div>
                    <div style={{ fontSize: '12px', color: '#888' }}>Expires {card.expiryDate}</div>
                  </div>
                  <button onClick={() => removeCard(card._id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontWeight: 'bold' }}>Remove</button>
                </div>
              ))}

              <h3 style={{marginTop: '40px'}}>Add New Card</h3>
              <form className="account-form">
                <div className="input-group">
                  <label>Name on Card</label>
                  <input name="nameOnCard" value={newCard.nameOnCard} onChange={handleCardChange} type="text" placeholder="John Doe" />
                </div>
                <div className="input-group">
                  <label>Card Number</label>
                  <input name="cardNumber" value={newCard.cardNumber} onChange={handleCardChange} type="text" placeholder="0000 0000 0000 0000" />
                </div>
                <div className="form-row">
                  <div className="input-group"><label>Expiry Date</label><input name="expiryDate" value={newCard.expiryDate} onChange={handleCardChange} type="text" placeholder="MM/YY" /></div>
                  <div className="input-group"><label>CVV</label><input name="cvv" value={newCard.cvv} onChange={handleCardChange} type="password" placeholder="***" /></div>
                </div>
                <div style={{ width: '200px', marginTop: '20px' }}>
                  <button type="button" onClick={submitCard} className="push-btn"><span className="button_top">Save Card</span></button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 5: PASSWORD MANAGER */}
          {activeTab === 'password' && (
            <div className="tab-pane-fade">
              <h3>Change Password</h3>
              <form className="account-form">
                
                {/* Current Password */}
                <div className="input-group" style={{ position: 'relative' }}>
                  <label>Current Password</label>
                  <input 
                    type={showCurrent ? "text" : "password"} 
                    value={passwords.currentPassword} 
                    onChange={(e) => { setPasswords({...passwords, currentPassword: e.target.value}); setPassError(false); }} 
                    placeholder="Enter current password" 
                    style={{ border: passError ? '2px solid #ef4444' : '1px solid #ccc' }}
                  />
                  <button type="button" onClick={() => setShowCurrent(!showCurrent)} style={{ position: 'absolute', right: '15px', top: '35px', background: 'none', border: 'none', cursor: 'pointer', color: '#666' }}>
                    {showCurrent ? <EyeOff size={18}/> : <Eye size={18}/>}
                  </button>
                  {passError && <span style={{ color: '#ef4444', fontSize: '12px', marginTop: '5px', fontWeight: 'bold' }}>Wrong Current Password</span>}
                </div>

                <div className="input-group" style={{marginTop: '20px', position: 'relative'}}>
                  <label>New Password</label>
                  <input 
                    type={showNew ? "text" : "password"} 
                    value={passwords.newPassword} 
                    onChange={(e) => setPasswords({...passwords, newPassword: e.target.value})} 
                    placeholder="Enter new password" 
                  />
                  <button type="button" onClick={() => setShowNew(!showNew)} style={{ position: 'absolute', right: '15px', top: '35px', background: 'none', border: 'none', cursor: 'pointer', color: '#666' }}>
                    {showNew ? <EyeOff size={18}/> : <Eye size={18}/>}
                  </button>
                </div>

                <div className="input-group" style={{ position: 'relative' }}>
                  <label>Confirm New Password</label>
                  <input 
                    type={showConfirm ? "text" : "password"} 
                    value={passwords.confirmPassword} 
                    onChange={(e) => setPasswords({...passwords, confirmPassword: e.target.value})} 
                    placeholder="Confirm new password" 
                  />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)} style={{ position: 'absolute', right: '15px', top: '35px', background: 'none', border: 'none', cursor: 'pointer', color: '#666' }}>
                    {showConfirm ? <EyeOff size={18}/> : <Eye size={18}/>}
                  </button>
                </div>

                <div style={{ width: '250px', marginTop: '20px' }}>
                  <button type="button" onClick={handlePasswordSubmit} className="push-btn">
                    <span className="button_top">Update Password</span>
                  </button>
                </div>
              </form>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}

export default Account;