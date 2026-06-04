import React, { useState } from 'react';
import { FaCalendarAlt, FaCheck, FaPaperPlane } from 'react-icons/fa';
import StatusBadge from './StatusBadge';
import '../../styles/TaskCard.css';

function TaskCard({ task, onUpdate, userRole, onAnswerQuestion }) {
  const progress = task.targetValue ? Math.min((task.completedValue / task.targetValue) * 100, 100) : 0;
  const [answers, setAnswers] = useState({});

  const handleAnswerSubmit = (qId) => {
    if (onAnswerQuestion && answers[qId]?.trim()) {
      onAnswerQuestion(qId, answers[qId]);
      setAnswers(prev => ({ ...prev, [qId]: '' }));
    }
  };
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
      {task.questions && task.questions.length > 0 && (
        <div className="task-questions">
          <h5>Questions from PM</h5>
          {task.questions.map(q => (
            <div key={q.id} className="question-item">
              <div className="question-text"><strong>Q:</strong> {q.question}</div>
              {q.answer ? (
                <div className="answer-text"><strong>A:</strong> {q.answer} <FaCheck color="green" size={12} /></div>
              ) : (
                userRole === 'SITE_ENGINEER' ? (
                  <div className="answer-input-row">
                    <input 
                      placeholder="Type your answer..." 
                      value={answers[q.id] || ''} 
                      onChange={(e) => setAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                      onKeyPress={(e) => e.key === 'Enter' && handleAnswerSubmit(q.id)}
                    />
                    <button onClick={() => handleAnswerSubmit(q.id)}><FaPaperPlane /></button>
                  </div>
                ) : (
                  <div className="answer-text muted"><i>Waiting for answer...</i></div>
                )
              )}
            </div>
          ))}
        </div>
      )}
      {userRole === 'SITE_ENGINEER' && (
        <button className="update-btn" onClick={() => onUpdate(task)}>Update Progress</button>
      )}
    </div>
  );
}

export default TaskCard;
