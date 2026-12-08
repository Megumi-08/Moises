import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';
import { setCredentials } from '../redux/authSlice';
import AsciiButterfliesCanvas from './AsciiButterfliesCanvas';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Login() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const cardRef = useRef(null);

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showHelpNote, setShowHelpNote] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [startleSignal, setStartleSignal] = useState(null);
  const [pointerPos, setPointerPos] = useState(null);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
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
    const trimmedEmail = formData.email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address (e.g. name@domain.com).';
    }

    if (!formData.password) {
      nextErrors.password = 'Please enter your password.';
    } else if (formData.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setServerError('');

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(`Welcome back, ${data.name}`);
        dispatch(setCredentials(data));
        navigate('/');
      } else {
        const message = data.message || 'Invalid email or password.';
        setServerError(message);
        toast.error(message);
      }
    } catch (error) {
      console.error('Login failed', error);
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
          aria-labelledby="login-heading"
        >
          <p className="auth-eyebrow">Moises Atelier</p>
          <h1 id="login-heading" className="auth-main-title">
            Welcome back
          </h1>
          <p className="auth-subtitle">
            Sign in to access your saved pieces, bag, and order history.
          </p>

          {serverError && (
            <div className="auth-alert" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleLogin} noValidate>
            <div className="input-group-modern">
              <label htmlFor="login-email">Email Address</label>
              <div
                className={`input-wrapper ${fieldErrors.email ? 'is-invalid' : ''}`}
              >
                <Mail size={17} className="input-icon" aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                  placeholder="you@example.com"
                  className="animated-input auth-input--butterflies"
                />
              </div>
              {fieldErrors.email && (
                <p id="login-email-error" className="auth-field-error" role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="input-group-modern">
              <label htmlFor="login-password">Password</label>
              <div
                className={`input-wrapper ${fieldErrors.password ? 'is-invalid' : ''}`}
              >
                <Lock size={17} className="input-icon" aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                  placeholder="Enter your password"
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
              {fieldErrors.password && (
                <p id="login-password-error" className="auth-field-error" role="alert">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div className="auth-options">
              <label className="remember-me">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Keep me signed in</span>
              </label>

              <button
                type="button"
                className="auth-inline-action"
                onClick={() => setShowHelpNote((prev) => !prev)}
                aria-expanded={showHelpNote}
                aria-controls="login-help-note"
              >
                <HelpCircle size={14} aria-hidden="true" />
                <span>Need help?</span>
              </button>
            </div>

            {showHelpNote && (
              <p id="login-help-note" className="auth-support-note">
                Use the email and password registered with your Moises account. If you are
                new here, create an account below to save orders and your wishlist.
              </p>
            )}

            <button
              type="submit"
              className="auth-btn-solid"
              disabled={isSubmitting}
            >
              <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
              {!isSubmitting && <ArrowRight size={16} aria-hidden="true" />}
            </button>
          </form>

          <p className="auth-switch">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="switch-link">
              Create an account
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

export default Login;