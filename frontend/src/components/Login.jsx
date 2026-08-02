import { toast } from 'react-toastify';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
// NEW: Import Redux tools to connect to our Auth Vault
import { useDispatch } from 'react-redux';
import { setCredentials } from '../redux/authSlice';

function Login({ onSwitch }) {
  const navigate = useNavigate(); 
  const dispatch = useDispatch(); // NEW: Activate the Redux dispatcher
  const [showPassword, setShowPassword] = useState(false);

  // --- THE NEW BACKEND BRAIN ---
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleLogin = async (e) => {
    e.preventDefault(); 

    try {
      const response = await fetch('https://moises-backend-1p7d.onrender.com/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(`🎉 Welcome back, ${data.name}!`);
        
        // NEW: Send the VIP pass straight to Redux!
        // Redux will automatically save this to state AND localStorage for us.
        dispatch(setCredentials(data));
        
        // Send them to the home page
        navigate('/'); 
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error('Login failed', error);
      toast.error('Failed to connect to the server.');
    }
  };
  // -----------------------------

  return (
    <div className="auth-container">
      <div className="auth-box glassmorphism">
        <h2 className="auth-main-title">Welcome back ✨</h2>
        <p className="auth-subtitle">Login to your account and continue shopping.</p>
        
        <form className="auth-form" onSubmit={handleLogin}>
          <div className="input-group-modern">
            <label>Email Address</label>
            <div className="input-wrapper">
              <Mail size={18} className="input-icon" />
              <input 
                type="email" 
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                placeholder="Enter your email" 
                className="animated-input" 
              />
            </div>
          </div>
          
          <div className="input-group-modern">
            <label>Password</label>
            <div className="input-wrapper">
              <Lock size={18} className="input-icon" />
              <input 
                type={showPassword ? "text" : "password"} 
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                placeholder="Enter your password" 
                className="animated-input" 
              />
              {showPassword ? (
                <EyeOff size={18} className="input-icon-right" onClick={() => setShowPassword(false)} />
              ) : (
                <Eye size={18} className="input-icon-right" onClick={() => setShowPassword(true)} />
              )}
            </div>
          </div>

          <div className="auth-options">
            <label className="remember-me">
              <input type="checkbox" /> Remember me
            </label>
            <span className="forgot-password">Forgot password?</span>
          </div>

          <button type="submit" className="auth-btn-solid">Log In</button>

          <div className="divider">
            <span>OR</span>
          </div>

          <button type="button" className="social-btn">
            <svg width="20" height="20" viewBox="0 0 48 48">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.7 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            Continue with Google
          </button>
          
          <button type="button" className="social-btn">
            <svg width="20" height="20" viewBox="0 0 384 512">
              <path fill="#000000" d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/>
            </svg>
            Continue with Apple
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account? <Link to="/register" className="switch-link">Sign Up</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;