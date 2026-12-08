import ProtectedRoute from './components/ProtectedRoute';
import 'react-toastify/dist/ReactToastify.css';
import Checkout from './components/Checkout';
import Wishlist from './components/Wishlist';
import Home from './components/Home';
import Account from './components/Account'; 
import ProductList from './components/ProductList';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import OrderSuccessPage from './components/OrderSuccessPage';

import ProductDetails from './components/ProductDetails';
import Cart from './components/Cart';
import Login from './components/Login';
import Register from './components/Register'; 
import './App.css';
import ScrollToTop from './components/ScrollToTop';

import AdminRoute from './components/AdminRoute';
import AdminDashboard from './admin/AdminDashboard';

// 👉 1. IMPORT YOUR NEW AI STYLIST COMPONENT
import AiStylist from './components/AiStylist';
import { useLenisScroll } from './hooks/useLenisScroll';
import { AppToastContainer } from './components/ui';

function App() {
  useLenisScroll();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <div>
      <AppToastContainer />
      <ScrollToTop />
      {!isAdminRoute && <Navbar />}

      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/shop" element={<ProductList category="all" />} />
          <Route path="/fashion" element={<ProductList category="fashion" />} />
          <Route path="/beauty" element={<ProductList category="beauty" />} />

          <Route path="/ai-stylist" element={<AiStylist />} />

          <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
          <Route path="/wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
          <Route path="/order-success" element={<OrderSuccessPage />} />

          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
        </Routes>
      </main>

      {!isAdminRoute && <Footer />}
    </div>
  );
}

export default App;