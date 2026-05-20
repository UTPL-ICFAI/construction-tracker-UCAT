import React from 'react';
import '../../styles/BudgetBar.css';

function BudgetBar({ spent, total, label }) {
  const percentage = total > 0 ? Math.min((spent / total) * 100, 100) : 0;
  const danger = percentage > 90;
  return (
    <div className="budget-bar">
      {label && <div className="budget-label">{label}</div>}
      <div className="budget-track">
        <div
          className={`budget-fill ${danger ? 'danger' : ''}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <div className="budget-text">Spent: {spent} Cr / Total: {total} Cr</div>
    </div>
  );
}

export default BudgetBar;
