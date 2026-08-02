import { toast } from 'react-toastify';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { User, Mail, Lock, Eye, EyeOff } from 'lucide-react';
// NEW: Import Redux tools to connect to our Auth Vault
import { useDispatch } from 'react-redux';
import { setCredentials } from '../redux/authSlice';

function Register({ onSwitch }) {
  const navigate = useNavigate(); 
  const dispatch = useDispatch(); // NEW: Activate the Redux dispatcher
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // --- THE NEW BACKEND BRAIN ---
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault(); 

    // Custom check for your Confirm Password field!
    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match!");
      return; // CRITICAL FIX: This stops the code from proceeding to the backend!
    }

    try {
      const response = await fetch('https://moises-backend-1p7d.onrender.com/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(`🎉 Success! Welcome to Moises, ${data.name}!`);
        
        // NEW: Send the VIP pass straight to Redux! 
        // Redux automatically handles the localStorage for us now.
        dispatch(setCredentials(data));
        
        navigate('/'); // Send them to home page
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error('Registration failed', error);
      toast.error('Failed to connect to the server.');
    }
  };
  // -----------------------------

  return (
    <div className="auth-container">
      <div className="auth-box glassmorphism">
        <h2 className="auth-main-title">Create your account ✨</h2>
        <p className="auth-subtitle">Join us and start your shopping journey.</p>
        
        <form className="auth-form" onSubmit={handleRegister}>
          <div className="input-group-modern">
            <label>Full Name</label>
            <div className="input-wrapper">
              <User size={18} className="input-icon" />
              <input 
                type="text" 
                name="name" 
                value={formData.name} 
                onChange={handleChange} 
                required 
                placeholder="Enter your full name" 
                className="animated-input" 
              />
            </div>
          </div>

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
                placeholder="Create a password" 
                className="animated-input" 
              />
              {showPassword ? (
                <EyeOff size={18} className="input-icon-right" onClick={() => setShowPassword(false)} />
              ) : (
                <Eye size={18} className="input-icon-right" onClick={() => setShowPassword(true)} />
              )}
            </div>
          </div>

          <div className="input-group-modern">
            <label>Confirm Password</label>
            <div className="input-wrapper">
              <Lock size={18} className="input-icon" />
              <input 
                type={showConfirmPassword ? "text" : "password"} 
                name="confirmPassword" 
                value={formData.confirmPassword} 
                onChange={handleChange} 
                required 
                placeholder="Confirm your password" 
                className="animated-input" 
              />
              {showConfirmPassword ? (
                <EyeOff size={18} className="input-icon-right" onClick={() => setShowConfirmPassword(false)} />
              ) : (
                <Eye size={18} className="input-icon-right" onClick={() => setShowConfirmPassword(true)} />
              )}
            </div>
          </div>

          <div className="auth-options">
            <label className="remember-me">
              <input type="checkbox" required /> I agree to the <span className="terms-link">Terms of Service</span> and <span className="terms-link">Privacy Policy</span>
            </label>
          </div>

          <button type="submit" className="auth-btn-solid">Sign Up</button>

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
            Sign up with Google
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login" className="switch-link">Log In</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;