import ProtectedRoute from './components/ProtectedRoute';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Checkout from './components/Checkout';
import Wishlist from './components/Wishlist';
import Home from './components/Home';
import Account from './components/Account'; 
import ProductList from './components/ProductList';
import { Routes, Route } from 'react-router-dom';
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

function App() {
  return (
    <div>
      <ToastContainer position="top-right" autoClose={3000} theme="dark" />
      {/* 1. Paste the ScrollToTop component right here! */}
      <ScrollToTop />
      {/* Navbar stays OUTSIDE the Routes so it appears on every page */}
      <Navbar />
      
      <main>
        {/* The Routes act as a switchboard, showing components based on the URL */}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/shop" element={<ProductList category="all" />} />
          <Route path="/fashion" element={<ProductList category="fashion" />} />
          <Route path="/beauty" element={<ProductList category="beauty" />} />
          
          {/* 👉 2. ADD THE AI STYLIST ROUTE */}
          <Route path="/ai-stylist" element={<AiStylist />} />
          
          {/* YOUR LOGGED-IN CUSTOMER ROUTES */}
          <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
          <Route path="/wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
          <Route path="/order-success" element={<OrderSuccessPage />} />

          {/* 👉 THE NEW ADMIN-ONLY ROUTE BLOCK */}
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
          
        </Routes>
      </main>

      {/* Footer also stays OUTSIDE the Routes */}
      <Footer />
    </div>
  );
}

export default App;