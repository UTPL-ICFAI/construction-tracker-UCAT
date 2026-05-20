import React from 'react';
import '../../styles/KPICard.css';

function KPICard({ icon, label, value, subtext, color }) {
  return (
    <div className="kpi-card" style={{ borderLeftColor: color || 'var(--yellow-primary)' }}>
      <div className="kpi-icon" style={{ background: color ? `${color}20` : 'var(--yellow-light)', color: color || 'var(--yellow-primary)' }}>
        {icon}
      </div>
      <div>
        <div className="kpi-label">{label}</div>
        <div className="kpi-value">{value}</div>
        {subtext && <div className="kpi-subtext">{subtext}</div>}
      </div>
    </div>
  );
}

export default KPICard;
