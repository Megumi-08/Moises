import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Star, PenLine } from 'lucide-react';
import { toast } from '../lib/notify';
import { createReview } from '../redux/productSlice';
import { Button, Modal } from './ui';

const ProductReviews = ({ product, onReviewSubmitted }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { userInfo } = useSelector((state) => state.auth);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const reviewsPerPage = 5;

  const getStarPercentage = (starLevel) => {
    if (!product.reviews || product.numReviews === 0) return 0;
    const count = product.reviews.filter((r) => r.rating === starLevel).length;
    return (count / product.numReviews) * 100;
  };

  const sortedReviews = product.reviews
    ? [...product.reviews].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    : [];

  const totalPages = Math.max(1, Math.ceil(sortedReviews.length / reviewsPerPage));
  const currentReviews = sortedReviews.slice(
    (currentPage - 1) * reviewsPerPage,
    currentPage * reviewsPerPage
  );

  const submitHandler = async (e) => {
    e.preventDefault();
    if (rating === 0) {
      toast.error('Please select a star rating.');
      return;
    }

    try {
      setSubmitting(true);
      await dispatch(
        createReview({
          productId: product._id,
          reviewData: { rating, comment, isAnonymous },
        })
      ).unwrap();

      toast.success('Review published. Thank you for sharing.');
      setIsModalOpen(false);
      setRating(0);
      setComment('');
      setIsAnonymous(false);
      setCurrentPage(1);
      if (onReviewSubmitted) {
        onReviewSubmitted();
      }
    } catch (err) {
      toast.error(err || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenModal = () => {
    if (!userInfo) {
      toast.info('Please log in to write a review.');
      navigate('/login');
      return;
    }
    setIsModalOpen(true);
  };

  return (
    <div className="moises-reviews">
      {/* LEFT: Aggregate Summary Card */}
      <aside className="moises-reviews__summary">
        <div className="moises-reviews__score-row">
          <span className="moises-reviews__score tabular-nums">
            {Number(product.ratings || 0).toFixed(1)}
          </span>
          <div>
            <div className="moises-reviews__stars" aria-label={`Rated ${Number(product.ratings || 0).toFixed(1)} out of 5`}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={16}
                  fill={star <= Math.round(product.ratings || 0) ? '#B68A45' : 'none'}
                  stroke={star <= Math.round(product.ratings || 0) ? '#B68A45' : '#C4BEB5'}
                />
              ))}
            </div>
            <p className="moises-reviews__count tabular-nums">
              Based on {product.numReviews || 0} {product.numReviews === 1 ? 'review' : 'reviews'}
            </p>
          </div>
        </div>

        <div className="moises-reviews__bars">
          {[5, 4, 3, 2, 1].map((star) => (
            <div key={star} className="moises-reviews__bar-row">
              <span className="moises-reviews__bar-label tabular-nums">{star}★</span>
              <div className="moises-reviews__bar-track">
                <div
                  className="moises-reviews__bar-fill"
                  style={{ width: `${getStarPercentage(star)}%` }}
                />
              </div>
              <span className="moises-reviews__bar-pct tabular-nums">
                {Math.round(getStarPercentage(star))}%
              </span>
            </div>
          ))}
        </div>

        <Button
          variant="outline"
          size="md"
          fullWidth
          onClick={handleOpenModal}
          leftIcon={<PenLine size={15} strokeWidth={1.75} />}
        >
          Write a Review
        </Button>
      </aside>

      {/* RIGHT: Reviews Feed */}
      <div className="moises-reviews__list-col">
        <h3 className="moises-reviews__heading">Client Impressions</h3>

        {sortedReviews.length === 0 ? (
          <div className="moises-reviews__empty">
            <p>No reviews yet. Be the first to share your thoughts on this piece.</p>
          </div>
        ) : (
          <div className="moises-reviews__list">
            {currentReviews.map((review) => (
              <article key={review._id} className="moises-reviews__item">
                <div className="moises-reviews__item-head">
                  <strong className="moises-reviews__author">{review.name}</strong>
                  <time className="moises-reviews__date">
                    {new Date(review.createdAt).toLocaleDateString('en-IN', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </time>
                </div>

                <div className="moises-reviews__item-stars">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={14}
                      fill={star <= review.rating ? '#B68A45' : 'none'}
                      stroke={star <= review.rating ? '#B68A45' : '#C4BEB5'}
                    />
                  ))}
                </div>

                {review.comment && (
                  <blockquote className="moises-reviews__comment moises-quote">
                    {review.comment}
                  </blockquote>
                )}
              </article>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="moises-reviews__pagination">
            <Button
              variant="secondary"
              size="sm"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            >
              Previous
            </Button>
            <span className="moises-reviews__page-indicator tabular-nums">
              {currentPage} / {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
            >
              Next
            </Button>
          </div>
        )}
      </div>

      {/* Review Submission Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`Review ${product.name}`}
        size="md"
      >
        <form onSubmit={submitHandler} className="moises-reviews__form">
          <div className="moises-reviews__form-group">
            <span className="moises-reviews__label">Your Rating</span>
            <div className="moises-reviews__star-picker" role="group" aria-label="Select star rating">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = (hoverRating || rating) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    aria-label={`${star} star${star > 1 ? 's' : ''}`}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    className={`moises-reviews__star-btn ${filled ? 'is-selected' : ''}`}
                  >
                    <Star
                      size={24}
                      fill={filled ? '#B68A45' : 'none'}
                      stroke={filled ? '#B68A45' : '#B8B2A7'}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="moises-reviews__form-group">
            <label htmlFor="review-comment" className="moises-reviews__label">
              Your Experience (Optional)
            </label>
            <textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value.slice(0, 500))}
              placeholder="Share details on fit, fabric quality, or finish..."
              className="moises-reviews__textarea"
              rows={4}
            />
            <span className="moises-reviews__char-count tabular-nums">{comment.length}/500</span>
          </div>

          <label className="moises-reviews__anon-check">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
            />
            <span>Publish review anonymously</span>
          </label>

          <div className="moises-reviews__form-actions">
            <Button type="button" variant="secondary" size="md" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" loading={submitting}>
              Submit Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProductReviews;