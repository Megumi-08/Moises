import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { setCredentials } from '../redux/authSlice';
import AsciiButterfliesCanvas from './AsciiButterfliesCanvas';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Register() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const cardRef = useRef(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [showPolicyNote, setShowPolicyNote] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [startleSignal, setStartleSignal] = useState(null);
  const [pointerPos, setPointerPos] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (serverError) {
      setServerError('');
    }
  };

  const handleContainerPointerDown = (e) => {
    if (cardRef.current && cardRef.current.contains(e.target)) {
      return;
    }
    setStartleSignal({ x: e.clientX, y: e.clientY, id: Date.now() });
  };

  const handleContainerPointerMove = (e) => {
    if (cardRef.current && cardRef.current.contains(e.target)) {
      setPointerPos({ x: -9999, y: -9999, active: false });
      return;
    }
    setPointerPos({ x: e.clientX, y: e.clientY, active: true });
  };

  const validate = () => {
    const nextErrors = {};
    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();

    if (!trimmedName) {
      nextErrors.name = 'Please enter your full name.';
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'Name must be at least 2 characters.';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address (e.g. name@domain.com).';
    }

    if (!formData.password) {
      nextErrors.password = 'Please create a password.';
    } else if (formData.password.length < 6) {
      nextErrors.password = 'Use at least 6 characters for your password.';
    }

    if (!formData.confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.';
    } else if (formData.password !== formData.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (!agreedTerms) {
      nextErrors.terms = 'Please accept the Terms & Privacy notice to continue.';
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setServerError('');

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(`Welcome to Moises, ${data.name}`);
        dispatch(setCredentials(data));
        navigate('/');
      } else {
        const message = data.message || 'Could not create your account.';
        setServerError(message);
        toast.error(message);
      }
    } catch (error) {
      console.error('Registration failed', error);
      const fallbackMessage = 'Unable to connect right now. Please try again.';
      setServerError(fallbackMessage);
      toast.error(fallbackMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="auth-container auth-container--butterflies"
      onPointerDown={handleContainerPointerDown}
      onPointerMove={handleContainerPointerMove}
      onPointerLeave={() => setPointerPos({ x: -9999, y: -9999, active: false })}
    >
      <AsciiButterfliesCanvas startleSignal={startleSignal} pointerPos={pointerPos} />

      <div className="auth-stage">
        <section
          ref={cardRef}
          className="auth-box glassmorphism auth-box--butterflies"
          aria-labelledby="register-heading"
        >
          <p className="auth-eyebrow">Moises Atelier</p>
          <h1 id="register-heading" className="auth-main-title">
            Create your account
          </h1>
          <p className="auth-subtitle">
            Join for curated collections, wishlist sync, and faster checkout.
          </p>

          {serverError && (
            <div className="auth-alert" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleRegister} noValidate>
            <div className="input-group-modern">
              <label htmlFor="register-name">Full Name</label>
              <div
                className={`input-wrapper ${fieldErrors.name ? 'is-invalid' : ''}`}
              >
                <User size={17} className="input-icon" aria-hidden="true" />
                <input
                  id="register-name"
                  type="text"
                  name="name"
                  autoComplete="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'register-name-error' : undefined}
                  placeholder="Your full name"
                  className="animated-input auth-input--butterflies"
                />
              </div>
              {fieldErrors.name && (
                <p id="register-name-error" className="auth-field-error" role="alert">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div className="input-group-modern">
              <label htmlFor="register-email">Email Address</label>
              <div
                className={`input-wrapper ${fieldErrors.email ? 'is-invalid' : ''}`}
              >
                <Mail size={17} className="input-icon" aria-hidden="true" />
                <input
                  id="register-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
                  placeholder="you@example.com"
                  className="animated-input auth-input--butterflies"
                />
              </div>
              {fieldErrors.email && (
                <p id="register-email-error" className="auth-field-error" role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="input-group-modern">
              <label htmlFor="register-password">Password</label>
              <div
                className={`input-wrapper ${fieldErrors.password ? 'is-invalid' : ''}`}
              >
                <Lock size={17} className="input-icon" aria-hidden="true" />
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={
                    fieldErrors.password ? 'register-password-error' : 'register-password-hint'
                  }
                  placeholder="At least 6 characters"
                  className="animated-input auth-input--butterflies auth-input--has-toggle"
                />
                <button
                  type="button"
                  className="auth-visibility-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff size={17} aria-hidden="true" />
                  ) : (
                    <Eye size={17} aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password ? (
                <p id="register-password-error" className="auth-field-error" role="alert">
                  {fieldErrors.password}
                </p>
              ) : (
                <p id="register-password-hint" className="auth-field-hint">
                  Minimum 6 characters.
                </p>
              )}
            </div>

            <div className="input-group-modern">
              <label htmlFor="register-confirm-password">Confirm Password</label>
              <div
                className={`input-wrapper ${fieldErrors.confirmPassword ? 'is-invalid' : ''}`}
              >
                <Lock size={17} className="input-icon" aria-hidden="true" />
                <input
                  id="register-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  autoComplete="new-password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={
                    fieldErrors.confirmPassword ? 'register-confirm-error' : undefined
                  }
                  placeholder="Re-enter your password"
                  className="animated-input auth-input--butterflies auth-input--has-toggle"
                />
                <button
                  type="button"
                  className="auth-visibility-btn"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                  }
                  aria-pressed={showConfirmPassword}
                >
                  {showConfirmPassword ? (
                    <EyeOff size={17} aria-hidden="true" />
                  ) : (
                    <Eye size={17} aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p id="register-confirm-error" className="auth-field-error" role="alert">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <div className="auth-terms-block">
              <label className="remember-me auth-terms-label">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => {
                    setAgreedTerms(e.target.checked);
                    if (fieldErrors.terms) {
                      setFieldErrors((prev) => ({ ...prev, terms: '' }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.terms)}
                  aria-describedby={fieldErrors.terms ? 'register-terms-error' : undefined}
                />
                <span>
                  I accept the{' '}
                  <button
                    type="button"
                    className="auth-inline-link"
                    onClick={() => setShowPolicyNote((prev) => !prev)}
                    aria-expanded={showPolicyNote}
                    aria-controls="register-policy-note"
                  >
                    Terms &amp; Privacy notice
                  </button>
                  .
                </span>
              </label>

              {fieldErrors.terms && (
                <p id="register-terms-error" className="auth-field-error" role="alert">
                  {fieldErrors.terms}
                </p>
              )}

              {showPolicyNote && (
                <p id="register-policy-note" className="auth-support-note">
                  Your account details are used solely for order fulfillment, saved
                  wishlists, and profile preferences on Moises.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="auth-btn-solid"
              disabled={isSubmitting}
            >
              <span>{isSubmitting ? 'Creating Account...' : 'Create Account'}</span>
              {!isSubmitting && <ArrowRight size={16} aria-hidden="true" />}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account?{' '}
            <Link to="/login" className="switch-link">
              Sign In
            </Link>
          </p>
        </section>

        <p className="ascii-butterflies-hint" aria-hidden="true">
          Move or tap outside the card to flutter the butterflies
        </p>
      </div>
    </div>
  );
}

export default Register;