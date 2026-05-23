import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { FaBell, FaBars, FaSignOutAlt, FaCheckDouble, FaHardHat } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axiosInstance';
import '../../styles/DashboardLayout.css';

function DashboardLayout({ title, children }) {
  const [collapsed, setCollapsed] = useState(window.innerWidth <= 768);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user, dispatch } = useAuth();
  const notifRef = useRef(null);
  const navigate = useNavigate();

  const navItems = {
    SUPER_ADMIN: [
      { label: 'Overview',     to: '/super-admin/overview' },
      { label: 'Users',        to: '/super-admin/users' },
      { label: 'Projects',     to: '/super-admin/projects' },
      { label: 'Documents',    to: '/super-admin/documents' },
      { label: 'Issues',       to: '/super-admin/issues' },
      { label: 'Permissions',  to: '/super-admin/permissions' },
    ],
    DIRECTOR: [
      { label: 'Overview', to: '/director/overview' },
      { label: 'Issues',   to: '/director/issues' },
      { label: 'Images',   to: '/director/images' },
      { label: 'Documents',to: '/director/documents' },
    ],
    PROJECT_MANAGER: [
      { label: 'My Projects', to: '/pm/projects' },
    ],
    SITE_ENGINEER: [
      { label: 'My Projects', to: '/se/projects' },
    ],
  };

  const items = user ? (navItems[user.role] || []) : [];
  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U';

  // Fetch unread notification count
  const fetchUnreadCount = async () => {
    try {
      const res = await api.get('/notifications', { params: { read: false } });
      const notifs = res.data?.data?.notifications || [];
      setUnreadCount(notifs.length);
    } catch {}
  };

  // Fetch all notifications for dropdown
  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data?.data?.notifications || []);
      // count unread
      const unread = (res.data?.data?.notifications || []).filter(n => !n.read).length;
      setUnreadCount(unread);
    } catch {}
  };

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000); // poll every 30s
    return () => clearInterval(interval);
  }, []);

  // Close notif dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleBellClick = () => {
    if (!notifOpen) fetchNotifications();
    setNotifOpen(prev => !prev);
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch {}
  };

  const markOneRead = async (notif) => {
    if (notif.read) return;
    try {
      await api.patch(`/notifications/${notif.id}/read`);
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {}
  };

  const getNotifIcon = (type) => {
    if (type === 'issue') return '⚠️';
    if (type === 'task') return '✅';
    if (type === 'project') return '📁';
    return '🔔';
  };

  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const handleLogout = () => {
    dispatch({ type: 'LOGOUT' });
    navigate('/login');
  };

  return (
    <div className={`page-shell${collapsed ? ' collapsed' : ''}`}>
      {/* MOBILE OVERLAY */}
      <div className={`sidebar-overlay${!collapsed ? ' active' : ''}`} onClick={() => setCollapsed(true)} />
      
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <FaHardHat size={22} color="#F5C518" />
          {!collapsed && (
            <div>
              <div className="logo-text">UCAT</div>
              <div className="logo-sub">Construction Tracker</div>
            </div>
          )}
        </div>

        <nav className="sidebar-nav">
          {items.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              title={collapsed ? item.label : undefined}
            >
              <span className="nav-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="avatar-circle">{initials}</div>
          {!collapsed && (
            <div className="user-meta">
              <div className="user-name">{user?.name || 'User'}</div>
              <div className="user-role">{user?.role?.replace(/_/g, ' ')}</div>
            </div>
          )}
          <button className="logout-btn" onClick={handleLogout} title="Logout">
            <FaSignOutAlt />
          </button>
        </div>
      </aside>

      {/* MAIN AREA */}
      <div className="content-area">
        {/* TOPBAR */}
        <header className="topbar">
          <button className="sidebar-toggle-btn" onClick={() => setCollapsed(!collapsed)} title="Toggle sidebar">
            <FaBars />
          </button>
          <div className="topbar-title">{title}</div>
          <div className="topbar-right">
            {/* NOTIFICATION BELL */}
            <div className="notif-wrapper" ref={notifRef}>
              <button className="bell-btn" onClick={handleBellClick} title="Notifications">
                <FaBell size={18} />
                {unreadCount > 0 && (
                  <span className="notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
                )}
              </button>

              {/* NOTIFICATION DROPDOWN */}
              {notifOpen && (
                <div className="notif-dropdown">
                  <div className="notif-header">
                    <span className="notif-title">Notifications</span>
                    {unreadCount > 0 && (
                      <button className="mark-all-btn" onClick={markAllRead}>
                        <FaCheckDouble size={12} /> Mark all read
                      </button>
                    )}
                  </div>

                  <div className="notif-list">
                    {notifications.length === 0 ? (
                      <div className="notif-empty">
                        <FaBell size={28} color="var(--text-muted)" />
                        <p>No notifications yet</p>
                      </div>
                    ) : (
                      notifications.map(notif => (
                        <div
                          key={notif.id}
                          className={`notif-item${notif.read ? '' : ' unread'}`}
                          onClick={() => markOneRead(notif)}
                        >
                          <span className="notif-icon">{getNotifIcon(notif.type)}</span>
                          <div className="notif-body">
                            <div className="notif-item-title">{notif.title}</div>
                            <div className="notif-item-msg">{notif.message}</div>
                            <div className="notif-time">{timeAgo(notif.createdAt)}</div>
                          </div>
                          {!notif.read && <span className="unread-dot" />}
                        </div>
                      ))
                    )}
                  </div>

                  <div className="notif-footer">
                    <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                      Showing last {notifications.length} notifications
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* USER AVATAR */}
            <div className="topbar-avatar" title={user?.name}>
              {initials}
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
