import { Heart, User, ShoppingBag, LogOut, Sparkles } from 'lucide-react'; 
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux'; 
import { logout } from '../redux/authSlice'; 
import { clearCart } from '../redux/cartSlice'; // 👉 1. IMPORTED THE CART WIPER
import SearchBox from './SearchBox'; 

function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Peek into the Redux store
  const cartItems = useSelector((state) => state.cart.cartItems);
  const cartItemCount = cartItems ? cartItems.length : 0;
  
  // Read the user's data from the Auth Vault
  const userInfo = useSelector((state) => state.auth.userInfo);

  // The function to handle logging out
  const logoutHandler = () => {
    dispatch(logout()); // Destroys the VIP pass in Redux and LocalStorage
    dispatch(clearCart()); // 👉 2. INSTANTLY TERMINATES THE CART MEMORY LEAK!
    navigate('/login'); // Teleports the user back to the login screen
  };

  return (
    <nav className="global-navbar glass-panel">
      
      {/* Left: Logo */}
      <div className="nav-logo">
        <Link to="/">
          <h2>Moises.</h2>
        </Link>
      </div>

      {/* Center: Navigation links */}
      <ul className="nav-links" style={{ display: 'flex', alignItems: 'center', gap: '30px', listStyle: 'none', margin: 0, padding: 0 }}>
        <li><Link to="/shop">Shop</Link></li>
        <li><Link to="/">Home</Link></li>
        <li><Link to="/fashion">Fashion</Link></li>
        <li><Link to="/beauty">Beauty</Link></li>
        
        {/* AI Stylist Nav Button */}
        <li>
          <Link to="/ai-stylist" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#D1A354', fontWeight: '600' }}>
            <Sparkles size={16} />
            AI Stylist
          </Link>
        </li>
      </ul>

      {/* Right Side: Icons */}
      <div className="nav-icons" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        
        <SearchBox />
        
        <Link to="/wishlist" style={{ color: 'inherit', display: 'flex', alignItems: 'center' }}>
          <Heart size={22} strokeWidth={1.5} />
        </Link>
        
        {/* Conditional User Greeting or Login Icon */}
        {userInfo ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <Link to="/account" style={{ textDecoration: 'none', color: '#111', fontWeight: '600', fontSize: '14px', textTransform: 'capitalize' }}>
              Hi, {userInfo.name.split(' ')[0]}
            </Link>
            <button 
              onClick={logoutHandler} 
              style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: '#666' }}
              title="Logout"
            >
              <LogOut size={20} strokeWidth={1.5} />
            </button>
          </div>
        ) : (
          <Link to="/login" style={{ color: 'inherit', display: 'flex', alignItems: 'center' }}>
            <User size={22} strokeWidth={1.5} />
          </Link>
        )}
        
        {/* Cart Icon with Dynamic Badge */}
        <Link to="/cart" className="cart-icon-wrapper" style={{ position: 'relative' }}>
          <ShoppingBag size={22} strokeWidth={1.5} />
          {cartItemCount > 0 && (
            <span className="cart-badge">{cartItemCount}</span>
          )}
        </Link>
      </div>
    </nav>
  );
}

export default Navbar;