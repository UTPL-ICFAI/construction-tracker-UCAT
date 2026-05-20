import React from 'react';
import '../../styles/StatusBadge.css';

const colorMap = {
  ACTIVE: 'green',
  COMPLETED: 'green',
  RESOLVED: 'green',
  CLOSED: 'green',
  PENDING: 'yellow',
  IN_PROGRESS: 'yellow',
  OPEN: 'yellow',
  OVERDUE: 'red',
  CARRIED_FORWARD: 'red',
  CANCELLED: 'red',
  LOW: 'grey',
  MEDIUM: 'yellow',
  HIGH: 'orange',
  CRITICAL: 'red'
};

function StatusBadge({ status }) {
  const color = colorMap[status] || 'grey';
  return <span className={`status-badge ${color}`}>{status}</span>;
}

export default StatusBadge;
