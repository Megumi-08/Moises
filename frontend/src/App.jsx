import { lazy, Suspense } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import Home from './components/Home';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import Loader from './components/Loader';
import './App.css';
import { useLenisScroll } from './hooks/useLenisScroll';
import { AppToastContainer } from './components/ui';
import { SizeGuideProvider } from './context/SizeGuideContext';
import { AiProviderProvider } from './context/AiProviderContext';

const ProductList = lazy(() => import('./components/ProductList'));
const ProductDetails = lazy(() => import('./components/ProductDetails'));
const Cart = lazy(() => import('./components/Cart'));
const Checkout = lazy(() => import('./components/Checkout'));
const Wishlist = lazy(() => import('./components/Wishlist'));
const Account = lazy(() => import('./components/Account'));
const Login = lazy(() => import('./components/Login'));
const Register = lazy(() => import('./components/Register'));
const OrderSuccessPage = lazy(() => import('./components/OrderSuccessPage'));
const AdminDashboard = lazy(() => import('./admin/AdminDashboard'));
const AiStylist = lazy(() => import('./components/AiStylist'));
const AiStylistWidget = lazy(() => import('./components/AiStylistWidget'));

function App() {
  useLenisScroll();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <SizeGuideProvider>
      <AiProviderProvider>
        <div>
          <AppToastContainer />
          <ScrollToTop />
          {!isAdminRoute && <Navbar />}

          <main>
            <Suspense fallback={<Loader />}>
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
                  <Route path="/admin/*" element={<AdminDashboard />} />
                </Route>
              </Routes>
            </Suspense>
          </main>

          <Suspense fallback={null}>
            <AiStylistWidget />
          </Suspense>
          {!isAdminRoute && <Footer />}
        </div>
      </AiProviderProvider>
    </SizeGuideProvider>
  );
}

export default App;