import React from 'react';
import '../../styles/PageHeader.css';

function PageHeader({ title, subtitle, action }) {
  return (
    <div className="page-header">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action && (
        <button className="page-action" onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  );
}

export default PageHeader;
