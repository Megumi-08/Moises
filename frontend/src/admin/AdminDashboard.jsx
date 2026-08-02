import { useState, useEffect } from 'react';
import { Package, ShoppingBag, Users, Plus, Edit, Trash2, TrendingUp } from 'lucide-react'; 
import { useDispatch, useSelector } from 'react-redux';
import { getAdminProducts, createAdminProduct, updateAdminProduct, deleteAdminProduct } from '../redux/productSlice';
import { getAdminOrders, updateOrderStatus } from '../redux/orderSlice';
import { getAdminUsers, deleteAdminUser } from '../redux/adminUserSlice';
import { toast } from 'react-toastify';

function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('products');
  const dispatch = useDispatch();
  
  // --- AUTH STATE (To securely fetch the stats) ---
  const { userInfo } = useSelector((state) => state.auth);

  // --- PRODUCT STATE ---
  const { products, loading, page, pages } = useSelector((state) => state.products);
  const [currentPage, setCurrentPage] = useState(1); 

  // --- ORDER STATE ---
  const { orders, loading: ordersLoading, page: orderPage, pages: orderPages } = useSelector((state) => state.order);
  const [currentOrderPage, setCurrentOrderPage] = useState(1);

  // --- USER STATE ---
  const { users, loading: usersLoading, page: userPage, pages: userPages } = useSelector((state) => state.adminUsers);
  const [currentUserPage, setCurrentUserPage] = useState(1);

  // --- MODAL & FORM STATE ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editProductId, setEditProductId] = useState(null);

  const [formData, setFormData] = useState({
    name: '', price: '', stock: '', category: 'fashion', description: '', image: '' 
  });

  // 👉 THE NEW GLOBAL STATS STATE
  const [globalStats, setGlobalStats] = useState({
    totalRevenue: 0,
    capturedOrders: 0,
    activeProducts: 0,
    registeredUsers: 0
  });

  // 👉 FETCH THE LIVE GLOBAL DATA DIRECTLY FROM YOUR NEW MONGODB ROUTE!
  useEffect(() => {
    const fetchGlobalStats = async () => {
      try {
        const res = await fetch('https://moises-backend-1p7d.onrender.com/api/admin/stats', {
          headers: { 
            'Content-Type': 'application/json',
            Authorization: `Bearer ${userInfo?.token}` 
          }
        });
        const data = await res.json();
        if (res.ok) {
          setGlobalStats(data);
        }
      } catch (error) {
        console.error("Failed to fetch global stats", error);
      }
    };
    
    if (userInfo?.token) {
      fetchGlobalStats();
    }
  }, [userInfo, activeTab]); // Refreshing on 'activeTab' change guarantees live data as you navigate!

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // --- PRODUCT HANDLERS ---
  const openCreateModal = () => {
    setIsEditing(false);
    setEditProductId(null);
    setFormData({ name: '', price: '', stock: '', category: 'fashion', description: '', image: '' });
    setIsModalOpen(true);
  };

  const handleEditClick = (product) => {
    setIsEditing(true);
    setEditProductId(product._id);
    setFormData({
      name: product.name, price: product.price, stock: product.stock, category: product.category,
      description: product.description, image: product.images && product.images.length > 0 ? product.images[0] : '' 
    });
    setIsModalOpen(true);
  };

  const handleDeleteProduct = async (id) => {
    if (window.confirm('Are you absolutely sure you want to delete this product?')) {
      try {
        await dispatch(deleteAdminProduct(id)).unwrap();
        toast.success('Product deleted successfully!');
        dispatch(getAdminProducts(currentPage)); 
      } catch (error) {
        toast.error(error || 'Failed to delete product');
      }
    }
  };

  const handleSubmitProduct = async (e) => {
    e.preventDefault(); 
    try {
      const formattedData = {
        name: formData.name, price: formData.price, stock: formData.stock, category: formData.category,
        description: formData.description, images: [formData.image] 
      };
      if (isEditing) {
        await dispatch(updateAdminProduct({ id: editProductId, productData: formattedData })).unwrap();
        toast.success('Product updated successfully!');
      } else {
        await dispatch(createAdminProduct(formattedData)).unwrap();
        toast.success('Product created successfully!');
      }
      setIsModalOpen(false);
      dispatch(getAdminProducts(currentPage)); 
    } catch (error) {
      toast.error(error || `Failed to ${isEditing ? 'update' : 'create'} product`);
    }
  };

  // --- ORDER HANDLERS ---
  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await dispatch(updateOrderStatus({ id: orderId, status: newStatus })).unwrap();
      toast.success('Order status updated!');
      dispatch(getAdminOrders(currentOrderPage)); 
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  // --- USER HANDLERS ---
  const handleDeleteUser = async (id) => {
    if (window.confirm('Are you sure you want to delete this user account?')) {
      try {
        await dispatch(deleteAdminUser(id)).unwrap();
        toast.success('User deleted successfully!');
        dispatch(getAdminUsers(currentUserPage)); 
      } catch (error) {
        toast.error(error || 'Failed to delete user');
      }
    }
  };

  useEffect(() => {
    dispatch(getAdminProducts(currentPage));
  }, [dispatch, currentPage]);

  useEffect(() => {
    dispatch(getAdminOrders(currentOrderPage));
  }, [dispatch, currentOrderPage]);

  useEffect(() => {
    dispatch(getAdminUsers(currentUserPage));
  }, [dispatch, currentUserPage]);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f4f4f5' }}>
      
      {/* --- LEFT SIDEBAR --- */}
      <div style={{ width: '260px', backgroundColor: '#111', color: '#fff', padding: '40px 20px' }}>
        <h2 style={{ fontSize: '22px', marginBottom: '50px', letterSpacing: '2px', color: '#10B981', textAlign: 'center' }}>
          GOD MODE
        </h2>
        
        <button 
          onClick={() => setActiveTab('products')}
          style={{ width: '100%', padding: '15px', textAlign: 'left', background: activeTab === 'products' ? '#333' : 'transparent', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px', fontWeight: '600', transition: '0.2s' }}>
          <Package size={20} /> Products
        </button>

        <button 
          onClick={() => setActiveTab('orders')}
          style={{ width: '100%', padding: '15px', textAlign: 'left', background: activeTab === 'orders' ? '#333' : 'transparent', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px', fontWeight: '600', transition: '0.2s' }}>
          <ShoppingBag size={20} /> Orders
        </button>

        <button 
          onClick={() => setActiveTab('users')}
          style={{ width: '100%', padding: '15px', textAlign: 'left', background: activeTab === 'users' ? '#333' : 'transparent', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '15px', fontWeight: '600', transition: '0.2s' }}>
          <Users size={20} /> Users
        </button>
      </div>

      {/* --- RIGHT MAIN CONTENT AREA --- */}
      <div style={{ flex: 1, padding: '50px' }}>
        
        {/* 👉 THE NEW OVERVIEW DASHBOARD CARDS POWERED BY MONGODB */}
        <div className="admin-overview-grid">
          
          <div className="admin-stat-card">
            <div className="stat-icon-wrapper" style={{ background: '#ecfdf5', color: '#10B981' }}>
              <TrendingUp size={18} />
            </div>
            <span className="stat-title">Total Revenue</span>
            <h3 className="stat-value">₹{globalStats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon-wrapper" style={{ background: '#eff6ff', color: '#3b82f6' }}>
              <ShoppingBag size={18} />
            </div>
            <span className="stat-title">Captured Orders</span>
            <h3 className="stat-value">{globalStats.capturedOrders}</h3>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon-wrapper" style={{ background: '#f5f3ff', color: '#6366f1' }}>
              <Package size={18} />
            </div>
            <span className="stat-title">Active Products</span>
            <h3 className="stat-value">{globalStats.activeProducts}</h3>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon-wrapper" style={{ background: '#fffbeb', color: '#8b5cf6' }}>
              <Users size={18} />
            </div>
            <span className="stat-title">Registered Clients</span>
            <h3 className="stat-value">{globalStats.registeredUsers}</h3>
          </div>

        </div>

        {/* === PRODUCTS SCREEN === */}
        {activeTab === 'products' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
              <h1 style={{ margin: 0, color: '#111', fontSize: '32px' }}>Product Management</h1>
              <button onClick={openCreateModal} style={{ background: '#111', color: '#fff', padding: '12px 24px', border: 'none', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontWeight: 'bold', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                <Plus size={18} /> Create Product
              </button>
            </div>
            
            <div style={{ background: '#fff', padding: '0', borderRadius: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)', maxHeight: '600px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead style={{ position: 'sticky', top: 0, backgroundColor: '#fff', zIndex: 1, boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                  <tr style={{ color: '#888' }}>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee' }}>ID</th>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee' }}>NAME</th>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee' }}>PRICE</th>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee' }}>STOCK</th>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee', textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: '#aaa' }}>Loading inventory...</td></tr>
                  ) : products.length === 0 ? (
                    <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: '#aaa' }}>No products found in MongoDB.</td></tr>
                  ) : (
                    products.map((product) => (
                      <tr key={product._id} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: '15px 20px', color: '#666', fontSize: '14px' }}>{product._id.substring(0, 8)}...</td>
                        <td style={{ padding: '15px 20px', fontWeight: '500' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <img src={product.images && product.images.length > 0 ? product.images[0] : product.image} alt={product.name} style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
                            {product.name}
                          </div>
                        </td>
                        <td style={{ padding: '15px 20px' }}>₹{product.price.toLocaleString()}</td>
                        <td style={{ padding: '15px 20px' }}>
                          <span style={{ background: product.stock > 0 ? '#d1fae5' : '#fee2e2', color: product.stock > 0 ? '#065f46' : '#991b1b', padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold' }}>
                            {product.stock > 0 ? `${product.stock} in stock` : 'Out of Stock'}
                          </span>
                        </td>
                        <td style={{ padding: '15px 20px', textAlign: 'right' }}>
                          <button onClick={() => handleEditClick(product)} style={{ background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', marginRight: '15px' }}><Edit size={18} /></button>
                          <button onClick={() => handleDeleteProduct(product._id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={18} /></button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {pages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '30px', gap: '8px' }}>
                {[...Array(pages).keys()].map((x) => (
                  <button key={x + 1} onClick={() => setCurrentPage(x + 1)} style={{ padding: '8px 16px', background: currentPage === x + 1 ? '#111' : '#fff', color: currentPage === x + 1 ? '#fff' : '#111', border: currentPage === x + 1 ? 'none' : '1px solid #ddd', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', boxShadow: currentPage === x + 1 ? '0 4px 6px rgba(0,0,0,0.1)' : 'none', transition: '0.2s' }}>{x + 1}</button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* === ORDERS SCREEN === */}
        {activeTab === 'orders' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
              <h1 style={{ margin: 0, color: '#111', fontSize: '32px' }}>Order Management</h1>
            </div>
            <div style={{ background: '#fff', padding: '0', borderRadius: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)', maxHeight: '600px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead style={{ position: 'sticky', top: 0, backgroundColor: '#fff', zIndex: 1, boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                  <tr style={{ color: '#888' }}>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee' }}>ORDER ID</th>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee' }}>CUSTOMER</th>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee' }}>DATE</th>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee' }}>TOTAL</th>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee' }}>PAID</th>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee' }}>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {ordersLoading ? (
                    <tr><td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: '#aaa' }}>Loading orders...</td></tr>
                  ) : !orders || orders.length === 0 ? (
                    <tr><td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: '#aaa' }}>No orders found.</td></tr>
                  ) : (
                    orders.map((order) => (
                      <tr key={order._id} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: '15px 20px', color: '#666', fontSize: '14px', fontWeight: '500' }}>{order._id.substring(0, 8)}...</td>
                        <td style={{ padding: '15px 20px' }}>
                          <div style={{ fontWeight: 'bold', color: '#333' }}>{order.user?.name || 'Guest'}</div>
                          <div style={{ fontSize: '12px', color: '#888' }}>{order.user?.email || 'N/A'}</div>
                        </td>
                        <td style={{ padding: '15px 20px', color: '#555' }}>{new Date(order.createdAt).toLocaleDateString()}</td>
                        <td style={{ padding: '15px 20px', fontWeight: 'bold' }}>₹{order.totalPrice.toLocaleString()}</td>
                        <td style={{ padding: '15px 20px' }}>
                          <span style={{ background: order.isPaid ? '#d1fae5' : '#fee2e2', color: order.isPaid ? '#065f46' : '#991b1b', padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold' }}>{order.isPaid ? 'Paid' : 'Pending'}</span>
                        </td>
                        <td style={{ padding: '15px 20px' }}>
                          <select 
                            value={order.orderStatus || 'Pending'} 
                            onChange={(e) => handleStatusChange(order._id, e.target.value)}
                            style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #ddd', backgroundColor: order.orderStatus === 'Delivered' ? '#f0fdf4' : '#fff', fontWeight: '600', color: '#333', cursor: 'pointer' }}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Processing">Processing</option>
                            <option value="Shipped">Shipped</option>
                            <option value="Delivered">Delivered</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {orderPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '30px', gap: '8px' }}>
                {[...Array(orderPages).keys()].map((x) => (
                  <button key={x + 1} onClick={() => setCurrentOrderPage(x + 1)} style={{ padding: '8px 16px', background: currentOrderPage === x + 1 ? '#111' : '#fff', color: currentOrderPage === x + 1 ? '#fff' : '#111', border: currentOrderPage === x + 1 ? 'none' : '1px solid #ddd', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', boxShadow: currentOrderPage === x + 1 ? '0 4px 6px rgba(0,0,0,0.1)' : 'none', transition: '0.2s' }}>{x + 1}</button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* === USERS SCREEN === */}
        {activeTab === 'users' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
              <h1 style={{ margin: 0, color: '#111', fontSize: '32px' }}>User Management</h1>
            </div>

            <div style={{ background: '#fff', padding: '0', borderRadius: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)', maxHeight: '600px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead style={{ position: 'sticky', top: 0, backgroundColor: '#fff', zIndex: 1, boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                  <tr style={{ color: '#888' }}>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee' }}>ID</th>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee' }}>NAME</th>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee' }}>EMAIL</th>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee' }}>ROLE</th>
                    <th style={{ padding: '20px', borderBottom: '2px solid #eee', textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {usersLoading ? (
                    <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: '#aaa' }}>Loading users...</td></tr>
                  ) : !users || users.length === 0 ? (
                    <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: '#aaa' }}>No users found.</td></tr>
                  ) : (
                    users.map((user) => (
                      <tr key={user._id} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: '15px 20px', color: '#666', fontSize: '14px', fontWeight: '500' }}>
                          {user._id.substring(0, 8)}...
                        </td>
                        <td style={{ padding: '15px 20px', fontWeight: 'bold', color: '#333' }}>
                          {user.name}
                        </td>
                        <td style={{ padding: '15px 20px', color: '#555' }}>
                          {user.email}
                        </td>
                        <td style={{ padding: '15px 20px' }}>
                          <span style={{ 
                            background: user.role === 'admin' ? '#d1fae5' : '#f3f4f6', 
                            color: user.role === 'admin' ? '#065f46' : '#4b5563', 
                            padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold' 
                          }}>
                            {user.role === 'admin' ? 'Admin' : 'Customer'}
                          </span>
                        </td>
                        <td style={{ padding: '15px 20px', textAlign: 'right' }}>
                          <button 
                            onClick={() => handleDeleteUser(user._id)}
                            disabled={user.role === 'admin'}
                            title={user.role === 'admin' ? "Cannot delete an Admin" : "Delete User"}
                            style={{ background: 'none', border: 'none', color: user.role === 'admin' ? '#ccc' : '#ef4444', cursor: user.role === 'admin' ? 'not-allowed' : 'pointer' }}>
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {userPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '30px', gap: '8px' }}>
                {[...Array(userPages).keys()].map((x) => (
                  <button
                    key={x + 1}
                    onClick={() => setCurrentUserPage(x + 1)}
                    style={{
                      padding: '8px 16px',
                      background: currentUserPage === x + 1 ? '#111' : '#fff',
                      color: currentUserPage === x + 1 ? '#fff' : '#111',
                      border: currentUserPage === x + 1 ? 'none' : '1px solid #ddd',
                      borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold',
                      boxShadow: currentUserPage === x + 1 ? '0 4px 6px rgba(0,0,0,0.1)' : 'none',
                      transition: '0.2s'
                    }}
                  >
                    {x + 1}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {/* --- DYNAMIC CREATE/EDIT PRODUCT MODAL --- */}
      {isModalOpen && (
        <div style={{ 
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          backgroundColor: 'rgba(0, 0, 0, 0.4)', backdropFilter: 'blur(4px)', 
          zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' 
        }}>
          <div style={{ background: '#fff', padding: '40px', borderRadius: '16px', width: '100%', maxWidth: '500px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            
            <h2 style={{ margin: '0 0 20px 0', fontSize: '24px', color: '#111' }}>
              {isEditing ? 'Edit Product' : 'Add New Product'}
            </h2>
            
            <form onSubmit={handleSubmitProduct} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: 'bold', color: '#555' }}>Product Name</label>
                <input type="text" name="name" value={formData.name} onChange={handleInputChange} placeholder="e.g. Classic White Tee" style={{ width: '100%', padding: '10px 15px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px' }} required />
              </div>
              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: 'bold', color: '#555' }}>Price (₹)</label>
                  <input type="number" name="price" value={formData.price} onChange={handleInputChange} placeholder="999" style={{ width: '100%', padding: '10px 15px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px' }} required />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: 'bold', color: '#555' }}>Stock</label>
                  <input type="number" name="stock" value={formData.stock} onChange={handleInputChange} placeholder="50" style={{ width: '100%', padding: '10px 15px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px' }} required />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: 'bold', color: '#555' }}>Category</label>
                <select name="category" value={formData.category} onChange={handleInputChange} style={{ width: '100%', padding: '10px 15px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px', backgroundColor: '#fff' }}>
                  <option value="fashion">Fashion</option>
                  <option value="beauty">Beauty</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: 'bold', color: '#555' }}>Image URL</label>
                <input type="text" name="image" value={formData.image} onChange={handleInputChange} placeholder="https://example.com/image.jpg" style={{ width: '100%', padding: '10px 15px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px' }} required />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: 'bold', color: '#555' }}>Description</label>
                <textarea name="description" value={formData.description} onChange={handleInputChange} rows="3" placeholder="Describe the product..." style={{ width: '100%', padding: '10px 15px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px', resize: 'none' }} required></textarea>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} style={{ padding: '12px 20px', background: '#f4f4f5', color: '#333', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                  Cancel
                </button>
                <button type="submit" style={{ padding: '12px 20px', background: '#10B981', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                  {isEditing ? 'Save Changes' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;