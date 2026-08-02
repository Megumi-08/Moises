import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createReview } from '../redux/productSlice';
import { toast } from 'react-toastify';
import { Star, X } from 'lucide-react';

const ProductReviews = ({ product }) => {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.auth);

  // --- Modal & Form States ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  // --- Pagination States ---
  const [currentPage, setCurrentPage] = useState(1);
  const reviewsPerPage = 5;

  // --- Smart Math for Progress Bars ---
  const getStarPercentage = (starLevel) => {
    if (!product.reviews || product.numReviews === 0) return 0;
    const count = product.reviews.filter((r) => r.rating === starLevel).length;
    return (count / product.numReviews) * 100;
  };

  // --- Pagination Logic (Newest First) ---
  const sortedReviews = product.reviews 
    ? [...product.reviews].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    : [];
  
  const indexOfLastReview = currentPage * reviewsPerPage;
  const indexOfFirstReview = indexOfLastReview - reviewsPerPage;
  const currentReviews = sortedReviews.slice(indexOfFirstReview, indexOfLastReview);
  const totalPages = Math.ceil(sortedReviews.length / reviewsPerPage);

  // --- Submit Handler ---
  const submitHandler = async (e) => {
    e.preventDefault();
    if (rating === 0) return toast.error('Please select a star rating');
    
    try {
      await dispatch(createReview({ 
        productId: product._id, 
        reviewData: { rating, comment, isAnonymous } 
      })).unwrap();
      
      toast.success('Review submitted successfully!');
      setIsModalOpen(false);
      setRating(0);
      setComment('');
      // In a real app, you'd dispatch a fetchProductDetails action here to refresh the list!
    } catch (err) {
      toast.error(err || 'Failed to submit review');
    }
  };

  return (
    // 👉 UPGRADED: Flexbox layout to handle the two-column design
    <div className="product-reviews-container" style={{ display: 'flex', flexWrap: 'wrap', gap: '40px', alignItems: 'flex-start', marginTop: '20px' }}>
      
      {/* SECTION 1: The Summary Card (LEFT COLUMN) */}
      <div className="review-summary-card" style={{ flex: '0 0 350px', border: '1px solid #eee', padding: '24px', borderRadius: '16px', backgroundColor: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '10px', border: '1px solid #ccc', borderRadius: '50%' }}>
              <Star size={24} color="#666" />
            </div>
            <div>
              <h3 style={{ margin: 0 }}>Rate Our Product</h3>
              <p style={{ margin: 0, fontSize: '14px', color: '#888' }}>Provide us with feedback.</p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '20px' }}>
          <h1 style={{ margin: 0, fontSize: '48px' }}>{product.ratings?.toFixed(1) || '0.0'}</h1>
          <div>
            <div style={{ display: 'flex', color: '#fbbf24' }}>
               {[1, 2, 3, 4, 5].map((star) => (
                 <Star key={star} size={20} fill={star <= Math.round(product.ratings) ? '#fbbf24' : 'none'} stroke={star <= Math.round(product.ratings) ? '#fbbf24' : '#ccc'} />
               ))}
            </div>
            <p style={{ margin: '5px 0 0', fontSize: '14px', color: '#666' }}>
              {product.ratings?.toFixed(1)} • {product.numReviews} Reviews
            </p>
          </div>
        </div>

        {/* Dynamic Progress Bars */}
        <div className="star-bars" style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '25px' }}>
          {[5, 4, 3, 2, 1].map((star) => (
            <div key={star} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px' }}>
              <div style={{ flex: 1, height: '8px', backgroundColor: '#f3f4f6', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${getStarPercentage(star)}%`, height: '100%', backgroundColor: '#fbbf24', borderRadius: '4px' }}></div>
              </div>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#666', width: '40px' }}>{star}.0 <Star size={12} fill="#fbbf24" stroke="none" /></span>
            </div>
          ))}
        </div>

        <button 
          onClick={() => userInfo ? setIsModalOpen(true) : toast.error("Please login to write a review")}
          style={{ width: '100%', padding: '12px', backgroundColor: '#fff', border: '1px solid #ccc', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
        >
          ✎ Write a Review
        </button>
      </div>

      {/* SECTION 2: The Modal Form (Remains centered as a pop-up) */}
      {isModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: '#fff', padding: '30px', borderRadius: '16px', width: '90%', maxWidth: '450px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
               <div>
                 <h3 style={{ margin: 0 }}>Rate Our Product</h3>
                 <p style={{ margin: 0, fontSize: '14px', color: '#888' }}>Provide us with feedback for the product.</p>
               </div>
               <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} color="#666"/></button>
            </div>

            <form onSubmit={submitHandler}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#555' }}>Your Rating</label>
                <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <div 
                      key={star} 
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      style={{ padding: '10px', border: '1px solid #eee', borderRadius: '8px', cursor: 'pointer', backgroundColor: (hoverRating || rating) >= star ? '#fef3c7' : '#fff' }}
                    >
                      <Star size={32} fill={(hoverRating || rating) >= star ? '#fbbf24' : 'none'} stroke={(hoverRating || rating) >= star ? '#fbbf24' : '#ccc'} />
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#555', display: 'block', marginBottom: '5px' }}>Product Name</label>
                <input type="text" value={product.name} readOnly style={{ width: '100%', padding: '12px', backgroundColor: '#f9fafb', border: '1px solid #eee', borderRadius: '8px', color: '#888' }} />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#555', display: 'block', marginBottom: '5px' }}>Product Review (Optional)</label>
                <textarea 
                  value={comment} 
                  // 👉 UPGRADED: Increased character limit to 500
                  onChange={(e) => setComment(e.target.value.substring(0, 500))}
                  placeholder="Provide a detailed review..." 
                  style={{ width: '100%', padding: '12px', border: '1px solid #eee', borderRadius: '8px', minHeight: '100px', resize: 'vertical' }} 
                />
                <div style={{ textAlign: 'right', fontSize: '12px', color: '#888', marginTop: '5px' }}>{comment.length}/500</div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '30px' }}>
                <input type="checkbox" id="anonymous" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} style={{ cursor: 'pointer' }} />
                <label htmlFor="anonymous" style={{ fontSize: '14px', color: '#555', cursor: 'pointer' }}>Remain anonymous</label>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} style={{ flex: 1, padding: '12px', backgroundColor: '#fff', border: '1px solid #ccc', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ flex: 1, padding: '12px', backgroundColor: '#3b82f6', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>Submit</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SECTION 3: The Scroll-box & Pagination (RIGHT COLUMN) */}
      <div className="review-list" style={{ flex: 1, minWidth: '300px' }}>
        <h3 style={{ margin: '0 0 20px 0' }}>Customer Reviews</h3>
        
        {sortedReviews.length === 0 ? (
          <p style={{ color: '#888', textAlign: 'center', padding: '20px', backgroundColor: '#f9fafb', borderRadius: '8px' }}>No reviews yet. Be the first to review this product!</p>
        ) : (
          <div style={{ maxHeight: '500px', overflowY: 'auto', paddingRight: '10px' }}>
            {currentReviews.map((review) => (
              <div key={review._id} style={{ padding: '15px', border: '1px solid #eee', borderRadius: '12px', marginBottom: '15px', backgroundColor: '#fff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span style={{ fontWeight: 'bold' }}>{review.name}</span>
                  <span style={{ color: '#888', fontSize: '12px' }}>
                    {new Date(review.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </span>
                </div>
                <div style={{ display: 'flex', color: '#fbbf24', marginBottom: '10px' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} size={16} fill={star <= review.rating ? '#fbbf24' : 'none'} stroke={star <= review.rating ? '#fbbf24' : '#ccc'} />
                  ))}
                </div>
                <p style={{ margin: 0, color: '#555', lineHeight: '1.5', wordWrap: 'break-word' }}>{review.comment}</p>
              </div>
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button 
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              style={{ padding: '8px 16px', border: '1px solid #ccc', borderRadius: '4px', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', backgroundColor: '#fff' }}
            >
              Previous
            </button>
            <button 
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              style={{ padding: '8px 16px', border: '1px solid #ccc', borderRadius: '4px', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer', backgroundColor: '#fff' }}
            >
              Next
            </button>
          </div>
        )}
      </div>

    </div>
  );
};

export default ProductReviews;