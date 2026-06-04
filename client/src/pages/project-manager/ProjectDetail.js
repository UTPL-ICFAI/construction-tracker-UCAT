import React, { useEffect, useMemo, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import api from '../../api/axiosInstance';
import apiCall from '../../utils/apiCall';
import socket from '../../utils/socket';
import DashboardLayout from '../../components/shared/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/shared/StatusBadge';
import BudgetBar from '../../components/shared/BudgetBar';
import TaskCard from '../../components/shared/TaskCard';
import DataTable from '../../components/shared/DataTable';
import Modal from '../../components/shared/Modal';
import ChatBubble from '../../components/shared/ChatBubble';
import PageHeader from '../../components/shared/PageHeader';
import Skeleton from '../../components/shared/Skeleton';
import KPICard from '../../components/shared/KPICard';
import { FaRupeeSign, FaTasks, FaExclamationTriangle } from 'react-icons/fa';
import '../../styles/ProjectDetail.css';

const tabs = ['Overview', 'Tasks', 'Budget Plan', 'Chat', 'Documents', 'Images', 'Issues'];

function PMProjectDetail() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [tab, setTab] = useState('Overview');
  const [kpi, setKpi] = useState(null);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [issues, setIssues] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [images, setImages] = useState([]);
  const [messages, setMessages] = useState([]);
  const [chatRoomId, setChatRoomId] = useState(null);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [taskModal, setTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assignedToId: '',
    unit: '',
    targetValue: '',
    ratePerUnit: '',
    dueDate: '',
    notes: '',
    budgetPlanId: '',
    questions: []
  });
  const [budgetPlans, setBudgetPlans] = useState([]);
  const [budgetModal, setBudgetModal] = useState(false);
  const [budgetForm, setBudgetForm] = useState({ amount: '', description: '', date: '' });
  const [previewFile, setPreviewFile] = useState(null);
  const [previewModal, setPreviewModal] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (tab === 'Chat') {
      scrollToBottom();
    }
  }, [messages, tab]);

  useEffect(() => {
    apiCall(() => api.get(`/projects/${projectId}`), setLoading, setError).then((res) => {
      if (res?.data?.project) {
        setProject(res.data.project);
        setChatRoomId(res.data.project.chatRoom?.id || null);
      }
    });
    apiCall(() => api.get(`/dashboard/pm/kpi/${projectId}`), setLoading, setError).then((res) => {
      if (res?.data) setKpi(res.data);
    });
    apiCall(() => api.get(`/projects/${projectId}/members`), setLoading, setError).then((res) => {
      if (res?.data?.engineers) setMembers(res.data.engineers);
    });
    apiCall(() => api.get('/tasks', { params: { projectId } }), setLoading, setError).then((res) => {
      if (res?.data?.tasks) setTasks(res.data.tasks);
    });
    apiCall(() => api.get('/issues', { params: { projectId } }), setLoading, setError).then((res) => {
      if (res?.data?.issues) setIssues(res.data.issues);
    });
    apiCall(() => api.get('/documents', { params: { projectId } }), setLoading, setError).then((res) => {
      if (res?.data?.documents) setDocuments(res.data.documents);
    });
    apiCall(() => api.get('/images', { params: { projectId } }), setLoading, setError).then((res) => {
      if (res?.data?.images) setImages(res.data.images);
    });
    apiCall(() => api.get(`/chat/${projectId}/messages`), setLoading, setError).then((res) => {
      if (res?.data?.messages) setMessages(res.data.messages);
    });
    apiCall(() => api.get('/budget', { params: { projectId } }), setLoading, setError).then((res) => {
      if (res?.data?.entries) setBudgetPlans(res.data.entries.filter(e => e.type === 'ALLOCATED'));
    });
  }, [projectId]);

  useEffect(() => {
    socket.auth = { token: localStorage.getItem('ucat_token') };
    if (!socket.connected) socket.connect();
    socket.emit('join_room', { projectId });

    socket.on('new_message', (message) => {
      // Prevent duplicating our own optimistic messages by checking ID
      setMessages((prev) => {
        if (prev.find(m => m.id === message.id || (m.content === message.content && m.senderId === message.senderId && m.id.startsWith('temp-')))) {
          return prev.map(m => m.id.startsWith('temp-') && m.content === message.content ? message : m);
        }
        return [...prev, message];
      });
    });

    return () => {
      socket.off('new_message');
      socket.emit('leave_room', { projectId });
    };
  }, [projectId]);

  const groupedTasks = useMemo(() => {
    const groups = { IN_PROGRESS: [], PENDING: [], OVERDUE: [], COMPLETED: [], CARRIED_FORWARD: [] };
    tasks.forEach((task) => {
      const key = task.status || 'PENDING';
      if (!groups[key]) groups[key] = [];
      groups[key].push(task);
    });
    return groups;
  }, [tasks]);

  const submitTask = async () => {
    setError('');
    const required = ['title', 'assignedToId', 'unit', 'targetValue', 'ratePerUnit', 'dueDate'];
    const missing = required.find((f) => !taskForm[f]);
    if (missing) {
      setError('Please fill all required fields');
      return;
    }

    if (taskForm.budgetPlanId) {
      const plan = budgetPlans.find((p) => p.id === taskForm.budgetPlanId);
      if (plan) {
        const utilized = tasks
          .filter((t) => t.budgetPlanId === plan.id)
          .reduce((sum, t) => sum + (t.completedValue * t.ratePerUnit), 0);
        const newCost = parseFloat(taskForm.targetValue || 0) * parseFloat(taskForm.ratePerUnit || 0);
        if (utilized + newCost > plan.amount) {
          setError('Budget plan exceeded. Please create a new plan or select another plan.');
          return;
        }
      }
    }

    const payload = { ...taskForm, projectId };
    const res = await apiCall(() => api.post('/tasks', payload), setLoading, setError);
    if (res?.success) {
      setTaskModal(false);
      setTaskForm({ title: '', description: '', assignedToId: '', unit: '', targetValue: '', ratePerUnit: '', dueDate: '', notes: '', budgetPlanId: '', questions: [] });
      const updated = await api.get('/tasks', { params: { projectId } });
      setTasks(updated.data.data.tasks || []);
    }
  };

  const submitBudgetPlan = async () => {
    setError('');
    if (!budgetForm.amount || !budgetForm.date || !budgetForm.description) {
      setError('Please fill amount, date, and description');
      return;
    }
    const payload = { ...budgetForm, projectId, date: budgetForm.date };
    const res = await apiCall(() => api.post('/budget', payload), setLoading, setError);
    if (res?.success) {
      setBudgetModal(false);
      setBudgetForm({ amount: '', description: '', date: '' });
      const updated = await api.get('/budget', { params: { projectId } });
      if (updated?.data?.data?.entries) {
        setBudgetPlans(updated.data.data.entries.filter(e => e.type === 'ALLOCATED'));
      }
    }
  };

  const sendMessage = async () => {
    if (!messageInput.trim() || !chatRoomId) return;
    
    // Optimistic UI update
    const tempMessage = {
      id: `temp-${Date.now()}`,
      content: messageInput,
      senderId: user?.id,
      sender: user,
      sentAt: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, tempMessage]);
    setMessageInput('');
    
    try {
      await api.post(`/chat/${chatRoomId}/messages`, { content: tempMessage.content });
    } catch (err) {
      // Revert if failed
      setMessages(prev => prev.filter(m => m.id !== tempMessage.id));
    }
  };

  const updateIssueStatus = async (id, status) => {
    await api.patch(`/issues/${id}`, { status });
    const res = await api.get('/issues', { params: { projectId } });
    setIssues(res.data.data.issues || []);
  };

  return (
    <DashboardLayout title="Project Detail">
      {loading && (
        <div className="kpi-grid">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} width="100%" height="120px" borderRadius="10px" />
          ))}
        </div>
      )}
      {project && (
        <div className="project-header">
          <h2>{project.name}</h2>
          <StatusBadge status={project.status} />
          <div className="project-meta">{project.location} • {new Date(project.startDate).toLocaleDateString()}</div>
          <BudgetBar spent={project.spent || 0} total={project.totalBudget} />
        </div>
      )}
      <div className="tab-bar">
        {tabs.map((t) => (
          <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {tab === 'Overview' && kpi && (
        <div>
          <div className="kpi-grid">
            <KPICard icon={<FaRupeeSign />} label="Planned Financial Progress" value={`${kpi.allocatedBudget} Cr`} />
            <KPICard icon={<FaRupeeSign />} label="Financial Progress Achieved" value={`${kpi.spentBudget} Cr`} />
            <KPICard icon={<FaRupeeSign />} label="Balance" value={`${kpi.balance} Cr`} />
            <KPICard icon={<FaTasks />} label="Total Tasks" value={kpi.totalTasks} />
            <KPICard icon={<FaTasks />} label="Completed Tasks" value={kpi.completedTasks} />
            <KPICard icon={<FaTasks />} label="Overdue Tasks" value={kpi.overdueTasks} />
            <KPICard icon={<FaExclamationTriangle />} label="Open Issues" value={kpi.openIssues} />
          </div>
          <div className="team-list">
            {members.map((m) => (
              <div key={m.id} className="team-card">
                <div className="avatar-circle">{m.user?.name?.[0]}</div>
                <div>
                  <div>{m.user?.name}</div>
                  <div className="muted">{m.shift}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'Tasks' && (
        <div>
          <PageHeader title="Task Management" action={{ label: 'Create Task', onClick: () => setTaskModal(true) }} />
          {Object.entries(groupedTasks).map(([status, list]) => (
            <div key={status} className="task-section">
              <h4>{status.replace('_', ' ')}</h4>
              <div className="task-grid">
                {list.map((task) => (
                  <TaskCard key={task.id} task={task} userRole="PROJECT_MANAGER" />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'Budget Plan' && (
        <div>
          <PageHeader title="Budget Planning" action={{ label: 'Add Plan', onClick: () => setBudgetModal(true) }} />
          <div className="kpi-grid">
            <KPICard icon={<FaRupeeSign />} label="Total Project Budget" value={`${project?.totalBudget || 0} Cr`} />
            <KPICard icon={<FaRupeeSign />} label="Total Planned" value={`${budgetPlans.reduce((sum, e) => sum + e.amount, 0)} Cr`} />
            <KPICard icon={<FaRupeeSign />} label="Remaining to Plan" value={`${(project?.totalBudget || 0) - budgetPlans.reduce((sum, e) => sum + e.amount, 0)} Cr`} />
          </div>
          <DataTable
            columns={[
              { key: 'date', label: 'Month Planned', render: (row) => new Date(row.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short' }) },
              { key: 'amount', label: 'Amount (Cr)', render: (row) => `${row.amount} Cr` },
              { 
                key: 'utilized', 
                label: 'Utilized (Cr)', 
                render: (row) => {
                  const utilized = tasks
                    .filter(t => t.budgetPlanId === row.id)
                    .reduce((sum, t) => sum + (t.completedValue * t.ratePerUnit), 0);
                  return `${utilized.toFixed(2)} Cr`;
                }
              },
              { key: 'description', label: 'Description' }
            ]}
            data={budgetPlans}
            loading={loading}
          />
        </div>
      )}

      {tab === 'Issues' && (
        <DataTable
          columns={[
            { key: 'title', label: 'Title' },
            { key: 'severity', label: 'Severity', render: (row) => <StatusBadge status={row.severity} /> },
            { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
            {
              key: 'actions',
              label: 'Actions',
              render: (row) => (
                <div className="actions">
                  <button onClick={() => updateIssueStatus(row.id, 'IN_PROGRESS')}>Take Action</button>
                  <button onClick={() => updateIssueStatus(row.id, 'RESOLVED')}>Mark Resolved</button>
                  <button onClick={() => updateIssueStatus(row.id, 'CLOSED')}>Close</button>
                </div>
              )
            }
          ]}
          data={issues}
          loading={loading}
        />
      )}

      {tab === 'Chat' && (
        <div className="chat-panel">
          <div className="chat-messages">
            {messages.map((message) => (
              <ChatBubble key={message.id} message={message} isOwn={message.senderId === user?.id} />
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div className="chat-input">
            <input 
              value={messageInput} 
              onChange={(e) => setMessageInput(e.target.value)} 
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Type a message" 
            />
            <button className="primary" onClick={sendMessage}>Send</button>
          </div>
        </div>
      )}

      {tab === 'Documents' && (
        <DataTable
          columns={[
            { 
              key: 'fileName', 
              label: 'File Name', 
              render: (row) => (
                <div style={{ cursor: 'pointer', color: 'var(--primary)', textDecoration: 'underline' }} onClick={() => { setPreviewFile({ url: row.fileUrl, name: row.fileName, type: 'doc' }); setPreviewModal(true); }}>
                  {row.fileName}
                </div>
              )
            },
            { key: 'category', label: 'Category' },
            { key: 'uploadedAt', label: 'Date', render: (row) => new Date(row.uploadedAt).toLocaleString() }
          ]}
          data={documents}
          loading={loading}
        />
      )}

      {tab === 'Images' && (
        <div className="image-grid">
          {images.map((img) => (
            <div key={img.id} className="image-card" onClick={() => { setPreviewFile({ url: img.imageUrl, name: img.caption || 'Site Image', type: 'image' }); setPreviewModal(true); }} style={{ cursor: 'pointer' }}>
              <img src={img.imageUrl} alt={img.caption || 'Site'} />
              <div className="image-meta">
                <div>{img.uploadedBy?.name}</div>
                <div className="muted">{new Date(img.uploadedAt).toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <div className="error-text">{error}</div>}

      <Modal
        isOpen={taskModal}
        onClose={() => setTaskModal(false)}
        title="Create Task"
        footer={<button className="primary" onClick={submitTask}>Create</button>}
      >
        {error && <div className="error-text" style={{ marginBottom: 12 }}>{error}</div>}
        <div className="form-grid">
          <input placeholder="Title" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
          <select value={taskForm.assignedToId} onChange={(e) => setTaskForm({ ...taskForm, assignedToId: e.target.value })}>
            <option value="">Assign To</option>
            {members.filter(m => m.userId !== user?.id).map((m) => (
              <option key={m.id} value={m.userId}>{m.user?.name} ({m.shift})</option>
            ))}
          </select>
          <select value={taskForm.budgetPlanId} onChange={(e) => setTaskForm({ ...taskForm, budgetPlanId: e.target.value })}>
            <option value="">Select Budget Plan (Optional)</option>
            {budgetPlans.map((bp) => (
              <option key={bp.id} value={bp.id}>{new Date(bp.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })} - {bp.amount} Cr</option>
            ))}
          </select>
          <input placeholder="Unit" value={taskForm.unit} onChange={(e) => setTaskForm({ ...taskForm, unit: e.target.value })} />
          <input type="number" placeholder="Target Value" value={taskForm.targetValue} onChange={(e) => setTaskForm({ ...taskForm, targetValue: e.target.value })} />
          <input type="number" placeholder="Rate Per Unit (Cr)" value={taskForm.ratePerUnit} onChange={(e) => setTaskForm({ ...taskForm, ratePerUnit: e.target.value })} />
          <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
          <textarea placeholder="Description" value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
          <textarea placeholder="Notes" value={taskForm.notes} onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value })} />
        </div>
        <div className="task-questions-input" style={{ marginTop: 16 }}>
          <h5 style={{ marginBottom: 8 }}>Questions for Site Engineer (Optional)</h5>
          {taskForm.questions.map((q, idx) => (
            <div key={idx} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
              <input 
                placeholder={`Question ${idx + 1}`} 
                value={q} 
                onChange={(e) => {
                  const nq = [...taskForm.questions];
                  nq[idx] = e.target.value;
                  setTaskForm({ ...taskForm, questions: nq });
                }} 
              />
              <button 
                style={{ padding: '0 12px', background: 'var(--red)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                onClick={() => {
                  const nq = taskForm.questions.filter((_, i) => i !== idx);
                  setTaskForm({ ...taskForm, questions: nq });
                }}
              >
                X
              </button>
            </div>
          ))}
          <button 
            style={{ background: '#eee', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: 12 }}
            onClick={() => setTaskForm({ ...taskForm, questions: [...taskForm.questions, ''] })}
          >
            + Add Question
          </button>
        </div>
        <div className="muted" style={{ marginTop: 12 }}>
          <strong>Task Budget:</strong> {(parseFloat(taskForm.targetValue || 0) * parseFloat(taskForm.ratePerUnit || 0)).toFixed(2)} Cr<br/>
          <strong>Total Planned for Project:</strong> {budgetPlans.reduce((sum, e) => sum + e.amount, 0)} Cr
        </div>
      </Modal>

      <Modal
        isOpen={budgetModal}
        onClose={() => setBudgetModal(false)}
        title="Add Budget Plan"
        footer={<button className="primary" onClick={submitBudgetPlan}>Save Plan</button>}
      >
        {error && <div className="error-text" style={{ marginBottom: 12 }}>{error}</div>}
        <div className="form-grid">
          <input type="number" placeholder="Amount (Cr)" value={budgetForm.amount} onChange={(e) => setBudgetForm({ ...budgetForm, amount: e.target.value })} />
          <input type="date" value={budgetForm.date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setBudgetForm({ ...budgetForm, date: e.target.value })} />
          <textarea placeholder="Description (Required)" value={budgetForm.description} onChange={(e) => setBudgetForm({ ...budgetForm, description: e.target.value })} style={{ gridColumn: 'span 2' }} />
        </div>
      </Modal>

      <Modal
        isOpen={previewModal}
        onClose={() => { setPreviewModal(false); setPreviewFile(null); }}
        title={previewFile?.name || 'Preview'}
        footer={
          previewFile && (
            <a href={previewFile.url} download={previewFile.name} target="_blank" rel="noreferrer" className="button primary" style={{ textDecoration: 'none' }}>
              Download
            </a>
          )
        }
      >
        {previewFile && (
          <div style={{ width: '100%', height: '60vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            {previewFile.type === 'image' ? (
              <img src={previewFile.url} alt={previewFile.name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
            ) : (
              <iframe src={previewFile.url} title={previewFile.name} style={{ width: '100%', height: '100%', border: 'none' }} />
            )}
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}

export default PMProjectDetail;
