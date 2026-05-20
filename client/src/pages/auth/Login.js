import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaHardHat, FaEye, FaEyeSlash } from 'react-icons/fa';
import api from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';
import '../../styles/Login.css';

function Login() {
  const { dispatch } = useAuth();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!userId || !password) {
      setError('User ID and password are required');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { userId, password });
      const payload = res.data.data;
      dispatch({ type: 'LOGIN', payload });
      const routes = {
        SUPER_ADMIN: '/super-admin/overview',
        DIRECTOR: '/director/overview',
        PROJECT_MANAGER: '/pm/projects',
        SITE_ENGINEER: '/se/projects'
      };
      navigate(routes[payload.user.role] || '/login', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      const routes = {
        SUPER_ADMIN: '/super-admin/overview',
        DIRECTOR: '/director/overview',
        PROJECT_MANAGER: '/pm/projects',
        SITE_ENGINEER: '/se/projects'
      };
      navigate(routes[user.role] || '/login', { replace: true });
    }
  }, [user, navigate]);

  return (
    <div className="login-container">
      <div className="login-left">
        <div className="login-illustration">
          <svg width="280" height="280" viewBox="0 0 280 280" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="20" y="30" width="30" height="200" fill="#FFFFFF" opacity="0.3" />
            <rect x="50" y="30" width="8" height="200" fill="#FFFFFF" opacity="0.6" />
            <rect x="58" y="40" width="170" height="8" fill="#FFFFFF" opacity="0.6" />
            <rect x="220" y="40" width="8" height="140" fill="#FFFFFF" opacity="0.6" />
            <rect x="200" y="180" width="45" height="8" fill="#FFFFFF" opacity="0.6" />
            <circle cx="220" cy="200" r="10" fill="#F5C518" />
            <rect x="205" y="210" width="30" height="40" rx="6" fill="#F5C518" />
            <rect x="210" y="200" width="20" height="10" rx="4" fill="#FFFFFF" opacity="0.8" />
          </svg>
        </div>
        <div className="login-left-text">
          <h1>UCAT</h1>
          <p className="subtitle">Construction Analysis Tracker</p>
          <p className="tagline">Built for the field. Managed from anywhere.</p>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form">
          <div className="hardhat-icon">
            <FaHardHat size={48} color="#F5C518" />
          </div>
          <h2>Welcome back</h2>
          <p className="login-subtext">Sign in to your UCAT account</p>

          <form onSubmit={handleSubmit}>
            <label>User ID</label>
            <input
              type="text"
              placeholder="Enter your user ID"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
            />

            <label>Password</label>
            <div className="password-field">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button type="button" className="toggle-btn" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>

            {error && <div className="form-error">{error}</div>}

            <button type="submit" className="login-btn" disabled={loading}>
              {loading ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <div className="login-footer">UCAT System v1.0 | Secure Login</div>
        </div>
      </div>
    </div>
  );
}

export default Login;
