import React from 'react';
import { FaMapMarkerAlt } from 'react-icons/fa';
import BudgetBar from './BudgetBar';
import StatusBadge from './StatusBadge';
import '../../styles/ProjectCard.css';

function ProjectCard({ project, onOpen, onEdit, onDelete }) {
  return (
    <div className="project-card">
      <div className="project-header">
        <h3>{project.name}</h3>
        <StatusBadge status={project.status} />
      </div>
      <div className="project-location"><FaMapMarkerAlt /> {project.location || '—'}</div>
      <div className="project-pm">PM: {project.pm?.name || '—'}</div>
      <BudgetBar spent={project.spent || 0} total={project.totalBudget || 0} />
      <div className="project-actions" style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button className="open-btn" style={{ flex: 1, padding: '8px' }} onClick={() => onOpen(project)}>Open</button>
        {onEdit && (
          <button 
            className="edit-btn" 
            style={{ flex: 1, padding: '8px', background: 'var(--off-white)', color: 'var(--text-primary)', border: '1px solid var(--border)' }} 
            onClick={(e) => { e.stopPropagation(); onEdit(project); }}
          >
            Edit
          </button>
        )}
        {onDelete && (
          <button 
            className="delete-btn" 
            style={{ flex: 1, padding: '8px', background: 'var(--danger)', color: 'white', border: 'none' }} 
            onClick={(e) => { e.stopPropagation(); onDelete(project); }}
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}

export default ProjectCard;
