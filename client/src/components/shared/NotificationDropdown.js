import React from 'react';
import '../../styles/NotificationDropdown.css';

function NotificationDropdown({ notifications, onMarkRead, onMarkAllRead }) {
  return (
    <div className="notification-dropdown">
      <div className="notification-header">
        <h4>Notifications</h4>
        <button onClick={onMarkAllRead}>Mark all as read</button>
      </div>
      <div className="notification-list">
        {notifications.map((n) => (
          <div key={n.id} className={`notification-item ${n.read ? 'read' : 'unread'}`}>
            <div className="title">{n.title}</div>
            <div className="message">{n.message}</div>
            <div className="time" onClick={() => onMarkRead(n.id)}>
              {new Date(n.createdAt).toLocaleString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default NotificationDropdown;
