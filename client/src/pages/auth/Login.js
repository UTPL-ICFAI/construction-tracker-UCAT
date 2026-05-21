import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaHardHat, FaEye, FaEyeSlash, FaBuilding, FaUsers, FaShieldAlt } from 'react-icons/fa';
import api from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';
import '../../styles/Login.css';

function Login() {
  const { dispatch, user } = useAuth();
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
        <img src="/images/construction-bg.png" alt="Construction Site" className="bg-image" />
        <div className="day-night-overlay"></div>
        
        {/* Animated CSS Crane */}
        <div className="css-crane">
          <div className="crane-base"></div>
          <div className="crane-arm">
            <div className="crane-line">
              <div className="crane-hook"></div>
            </div>
          </div>
        </div>

        {/* Animated Workers */}
        <div className="css-worker worker-1"></div>
        <div className="css-worker worker-2"></div>
        <div className="css-worker worker-3"></div>

        {/* Floating UI Overlays */}
        <div className="floating-widget widget-1">
          <div className="widget-icon">
            <FaBuilding color="#F5C518" size={20} />
          </div>
          <div className="widget-content">
            <div className="widget-title">Site Progress</div>
            <div className="widget-value">78%</div>
            <div className="widget-status"><span className="dot"></span> On Track</div>
          </div>
        </div>

        <div className="floating-widget widget-2">
          <div className="widget-icon">
            <FaUsers color="#F5C518" size={20} />
          </div>
          <div className="widget-content">
            <div className="widget-title">Workers On Site</div>
            <div className="widget-value">42</div>
            <div className="widget-status"><span className="dot"></span> Active</div>
          </div>
        </div>

        <div className="floating-widget widget-3">
          <div className="widget-icon">
            <FaShieldAlt color="#F5C518" size={20} />
          </div>
          <div className="widget-content">
            <div className="widget-title">Safety Status</div>
            <div className="widget-value">100%</div>
            <div className="widget-status"><span className="dot"></span> Secure</div>
          </div>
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
            <FaHardHat size={64} color="#F5C518" />
          </div>
          <h2>Welcome back</h2>
          <p className="login-subtext">Sign in to your UCAT account</p>

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label>User ID</label>
              <input
                type="text"
                placeholder="Enter your user ID"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
              />
            </div>

            <div className="input-group">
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
