import { useEffect } from 'react';
import { getCloudWishlist, removeFromCloudWishlist, clearLocalWishlist } from '../redux/wishlistSlice';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { addToCart } from '../redux/cartSlice';
import { X } from 'lucide-react';

function Wishlist() {
  const wishlistItems = useSelector((state) => state.wishlist.wishlistItems);
  const userInfo = useSelector((state) => state.auth.userInfo); // 1. Added the Auth selector
  const dispatch = useDispatch();

  // 2. THE NEW BRAIN: Fetch the cloud wishlist when the component loads
  useEffect(() => {
    if (userInfo) {
      dispatch(getCloudWishlist());
    }
  }, [dispatch, userInfo]);

  const handleAddAllToCart = () => {
    wishlistItems.forEach(item => {
      // Add a default quantity of 1 for wishlist transfers
      dispatch(addToCart({ ...item, cartQuantity: 1 })); 
    });
  };

  return (
    <div className="wishlist-wrapper bg-gradient-sunrise" style={{ minHeight: '100vh', padding: '60px 5%' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h1 style={{ fontSize: '36px', fontFamily: 'var(--font-heading)', color: '#111' }}>Wishlist</h1>
          <p style={{ color: '#555' }}>Home / Wishlist</p>
        </div>

        <div className="glass-panel" style={{ padding: '30px', borderRadius: '16px' }}>
          {/* Header Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '0.5fr 2fr 1fr 1fr 1fr 1fr', gap: '15px', paddingBottom: '15px', borderBottom: '2px solid rgba(0,0,0,0.05)', fontWeight: '600', color: '#111', fontSize: '14px' }}>
            <div></div>
            <div>Product</div>
            <div>Price</div>
            <div>Date Added</div>
            <div>Stock Status</div>
            <div></div>
          </div>

          {/* Map through real wishlist items */}
          {wishlistItems.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>Your wishlist is empty. <Link to="/shop">Explore products.</Link></div>
          ) : (
            /* THE UX UPGRADE: The Scrollable Container */
            <div 
              className="wishlist-scroll-container" 
              style={{ 
                maxHeight: '450px', /* Keeps the UI locked in place */
                overflowY: 'auto', 
                paddingRight: '10px' 
              }}
            >
              {wishlistItems.map((item) => (
                <div key={item.id || item._id} style={{ display: 'grid', gridTemplateColumns: '0.5fr 2fr 1fr 1fr 1fr 1fr', gap: '15px', alignItems: 'center', padding: '20px 0', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                  
                  {/* 3. FIXED: Changed to removeFromCloudWishlist */}
                  <button onClick={() => dispatch(removeFromCloudWishlist(item))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888' }}><X size={18} /></button>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                    <img src={item.images ? item.images[0] : item.image} alt={item.name} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px' }} />
                    <div>
                      <h4 style={{ margin: '0 0 5px 0', fontSize: '14px' }}>{item.name}</h4>
                      <p style={{ margin: 0, fontSize: '12px', color: '#666' }}>Color: {item.color} | Size: {item.size}</p>
                    </div>
                  </div>

                  <div style={{ fontWeight: '600', fontSize: '14px' }}>₹{item.price.toLocaleString()}</div>
                  <div style={{ color: '#666', fontSize: '13px' }}>{item.date || 'Just now'}</div>
                  <div style={{ color: '#10B981', fontSize: '13px', fontWeight: '600' }}>In Stock</div>
                  
                  <button 
                    onClick={() => dispatch(addToCart({ ...item, cartQuantity: 1 }))}
                    style={{ border: '1px solid #111', background: 'transparent', padding: '8px 15px', borderRadius: '4px', cursor: 'pointer', fontWeight: '600', fontSize: '12px' }}
                  >
                    Add to Cart
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Footer Actions */}
          {wishlistItems.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '30px', paddingTop: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '14px', fontWeight: '600' }}>Wishlist link:</span>
                <input type="text" readOnly value="https://www.moises.com/wishlist/8392" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '4px', width: '250px', fontSize: '12px', background: '#f9f9f9' }} />
                <button style={{ background: '#111', color: '#fff', border: 'none', padding: '8px 15px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>Copy</button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                {/* 4. FIXED: Changed to clearLocalWishlist */}
                <button onClick={() => dispatch(clearLocalWishlist())} style={{ background: 'none', border: 'none', textDecoration: 'underline', cursor: 'pointer', fontWeight: '600', fontSize: '14px' }}>Clear Wishlist</button>
                <button onClick={handleAddAllToCart} style={{ background: '#111', color: '#fff', border: 'none', padding: '12px 25px', borderRadius: '4px', cursor: 'pointer', fontWeight: '600' }}>Add All to Cart</button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default Wishlist;