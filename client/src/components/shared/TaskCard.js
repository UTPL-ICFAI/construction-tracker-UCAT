import React from 'react';
import { FaCalendarAlt } from 'react-icons/fa';
import StatusBadge from './StatusBadge';
import '../../styles/TaskCard.css';

function TaskCard({ task, onUpdate, userRole }) {
  const progress = task.targetValue ? Math.min((task.completedValue / task.targetValue) * 100, 100) : 0;
  return (
    <div className="task-card">
      <div className="task-header">
        <h4>{task.title}</h4>
        <StatusBadge status={task.status} />
      </div>
      <div className="task-meta">
        <span><FaCalendarAlt /> {new Date(task.dueDate).toLocaleDateString()}</span>
        <span>Assigned: {task.assignedTo?.name || '—'}</span>
      </div>
      <div className="task-progress">
        <div className="task-track">
          <div className="task-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="task-text">{task.completedValue} / {task.targetValue} {task.unit}</div>
      </div>
      {userRole === 'SITE_ENGINEER' && (
        <button className="update-btn" onClick={() => onUpdate(task)}>Update Progress</button>
      )}
    </div>
  );
}

export default TaskCard;
