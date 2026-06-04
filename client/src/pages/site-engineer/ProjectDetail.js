import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import api from '../../api/axiosInstance';
import apiCall from '../../utils/apiCall';
import socket from '../../utils/socket';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/shared/DashboardLayout';
import TaskCard from '../../components/shared/TaskCard';
import Modal from '../../components/shared/Modal';
import FileUploadZone from '../../components/shared/FileUploadZone';
import ChatBubble from '../../components/shared/ChatBubble';
import DataTable from '../../components/shared/DataTable';
import PageHeader from '../../components/shared/PageHeader';
import '../../styles/ProjectDetail.css';

const tabs = ['My Tasks', 'Chat', 'Upload Documents', 'Upload Images', 'Raise Issue', 'Labor Count'];

function SEProjectDetail() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const docAccept = {
    'application/pdf': ['.pdf'],
    'application/msword': ['.doc'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    'application/vnd.ms-excel': ['.xls'],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    'text/plain': ['.txt'],
    'application/zip': ['.zip']
  };
  const [project, setProject] = useState(null);
  const [tab, setTab] = useState('My Tasks');
  const [tasks, setTasks] = useState([]);
  const [updateTask, setUpdateTask] = useState(null);
  const [value, setValue] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [docFiles, setDocFiles] = useState([]);
  const [docCategory, setDocCategory] = useState('SITE_DOCUMENT');
  const [docs, setDocs] = useState([]);
  const [imageFiles, setImageFiles] = useState([]);
  const [caption, setCaption] = useState('');
  const [issues, setIssues] = useState([]);
  const [issueForm, setIssueForm] = useState({ title: '', description: '', severity: 'MEDIUM' });
  const [laborForm, setLaborForm] = useState({ date: '', shift: 'DAY', count: '', notes: '' });
  const [laborHistory, setLaborHistory] = useState([]);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [chatRoomId, setChatRoomId] = useState(null);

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
    apiCall(() => api.get('/tasks', { params: { projectId } }), setLoading, setError).then((res) => {
      if (res?.data?.tasks) setTasks(res.data.tasks);
    });
    apiCall(() => api.get('/documents', { params: { projectId } }), setLoading, setError).then((res) => {
      if (res?.data?.documents) setDocs(res.data.documents);
    });
    apiCall(() => api.get('/issues', { params: { projectId } }), setLoading, setError).then((res) => {
      if (res?.data?.issues) setIssues(res.data.issues);
    });
    apiCall(() => api.get('/labor', { params: { projectId } }), setLoading, setError).then((res) => {
      if (res?.data?.records) setLaborHistory(res.data.records);
    });
    apiCall(() => api.get(`/chat/${projectId}/messages`), setLoading, setError).then((res) => {
      if (res?.data?.messages) setMessages(res.data.messages);
    });
  }, [projectId]);

  useEffect(() => {
    socket.auth = { token: localStorage.getItem('ucat_token') };
    if (!socket.connected) socket.connect();
    socket.emit('join_room', { projectId });
    socket.on('new_message', (message) => {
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

  const submitUpdate = async () => {
    if (!value || parseFloat(value) <= 0) {
      setError('Value must be positive');
      return;
    }
    await api.post(`/tasks/${updateTask.id}/update`, { value: parseFloat(value), notes });
    setUpdateTask(null);
    setValue('');
    setNotes('');
    const res = await api.get('/tasks', { params: { projectId } });
    setTasks(res.data.data.tasks || []);
  };

  const submitAnswer = async (questionId, answer) => {
    try {
      await api.patch(`/tasks/questions/${questionId}`, { answer });
      const res = await api.get('/tasks', { params: { projectId } });
      setTasks(res.data.data.tasks || []);
    } catch (err) {
      setError('Failed to submit answer');
    }
  };

  const uploadDocuments = async () => {
    if (!docFiles.length) return;
    const formData = new FormData();
    formData.append('projectId', projectId);
    formData.append('category', docCategory);
    formData.append('file', docFiles[0]);
    await api.post('/documents', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    const res = await api.get('/documents', { params: { projectId } });
    setDocs(res.data.data.documents || []);
    setDocFiles([]);
    window.dispatchEvent(new CustomEvent('ucat-toast', { detail: { type: 'success', message: 'Document uploaded successfully! 🎉' } }));
  };

  const uploadImages = async () => {
    if (!imageFiles.length) return;
    const formData = new FormData();
    formData.append('projectId', projectId);
    formData.append('caption', caption);
    imageFiles.forEach((file) => formData.append('files', file));
    await api.post('/images', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    setCaption('');
    setImageFiles([]);
    window.dispatchEvent(new CustomEvent('ucat-toast', { detail: { type: 'success', message: 'Images uploaded successfully! 🎉' } }));
  };

  const submitIssue = async () => {
    if (!issueForm.title || !issueForm.description || issueForm.description.length < 20) {
      setError('Please provide title and detailed description');
      return;
    }
    await api.post('/issues', { projectId, ...issueForm });
    const res = await api.get('/issues', { params: { projectId } });
    setIssues(res.data.data.issues || []);
    setIssueForm({ title: '', description: '', severity: 'MEDIUM' });
  };

  const submitLabor = async () => {
    if (!laborForm.count) {
      setError('Labor count is required');
      return;
    }
    await api.post('/labor', { projectId, ...laborForm });
    const res = await api.get('/labor', { params: { projectId } });
    setLaborHistory(res.data.data.records || []);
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

  return (
    <DashboardLayout title="Project Detail">
      {project && (
        <div className="project-header">
          <h2>{project.name}</h2>
          <div className="project-meta">PM: {project.pm?.name}</div>
        </div>
      )}
      <div className="tab-bar">
        {tabs.map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {tab === 'My Tasks' && (
        <div className="task-grid">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} userRole="SITE_ENGINEER" onUpdate={setUpdateTask} onAnswerQuestion={submitAnswer} />
          ))}
        </div>
      )}

      {tab === 'Upload Documents' && (
        <div>
          <PageHeader title="Upload Site Documents" />
          <FileUploadZone accept={docAccept} multiple={false} onFilesSelected={setDocFiles} label="Upload Site Documents" />
          <select value={docCategory} onChange={(e) => setDocCategory(e.target.value)}>
            <option value="SITE_DOCUMENT">Site Document</option>
            <option value="REPORT">Report</option>
            <option value="OTHER">Other</option>
          </select>
          <button className="primary" onClick={uploadDocuments}>Upload</button>
          <DataTable
            columns={[
              { key: 'fileName', label: 'File Name' },
              { key: 'category', label: 'Category' },
              { key: 'uploadedAt', label: 'Date', render: (row) => new Date(row.uploadedAt).toLocaleString() }
            ]}
            data={docs.filter((d) => d.uploadedById === user?.id)}
            loading={loading}
          />
        </div>
      )}

      {tab === 'Upload Images' && (
        <div>
          <PageHeader title="Upload Site Images" />
          <FileUploadZone accept={{ 'image/*': [] }} multiple onFilesSelected={setImageFiles} label="Upload Site Images" />
          <input placeholder="Caption" value={caption} onChange={(e) => setCaption(e.target.value)} />
          <button className="primary" onClick={uploadImages}>Upload Images</button>
        </div>
      )}

      {tab === 'Raise Issue' && (
        <div>
          <PageHeader title="Raise an Issue" />
          <div className="form-grid">
            <input placeholder="Title" value={issueForm.title} onChange={(e) => setIssueForm({ ...issueForm, title: e.target.value })} />
            <textarea placeholder="Description" value={issueForm.description} onChange={(e) => setIssueForm({ ...issueForm, description: e.target.value })} />
            <select value={issueForm.severity} onChange={(e) => setIssueForm({ ...issueForm, severity: e.target.value })}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>
          <button className="primary" onClick={submitIssue}>Submit Issue</button>
          <DataTable
            columns={[
              { key: 'title', label: 'Title' },
              { key: 'severity', label: 'Severity' },
              { key: 'status', label: 'Status' },
              { key: 'createdAt', label: 'Date', render: (row) => new Date(row.createdAt).toLocaleDateString() }
            ]}
            data={issues}
            loading={loading}
          />
        </div>
      )}
      {tab === 'Labor Count' && (
        <div>
          <PageHeader title="Log Labor Count" />
          <div className="form-grid">
            <input type="date" value={laborForm.date} onChange={(e) => setLaborForm({ ...laborForm, date: e.target.value })} />
            <select value={laborForm.shift} onChange={(e) => setLaborForm({ ...laborForm, shift: e.target.value })}>
              <option value="DAY">DAY</option>
              <option value="NIGHT">NIGHT</option>
            </select>
            <input type="number" placeholder="Labor count" value={laborForm.count} onChange={(e) => setLaborForm({ ...laborForm, count: e.target.value })} />
            <textarea placeholder="Notes" value={laborForm.notes} onChange={(e) => setLaborForm({ ...laborForm, notes: e.target.value })} />
          </div>
          <button className="primary" onClick={submitLabor}>Log Labor</button>
          <DataTable
            columns={[
              { key: 'date', label: 'Date', render: (row) => new Date(row.date).toLocaleDateString() },
              { key: 'shift', label: 'Shift' },
              { key: 'count', label: 'Count' },
              { key: 'notes', label: 'Notes' }
            ]}
            data={laborHistory}
            loading={loading}
          />
        </div>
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

      {error && <div className="error-text">{error}</div>}

      <Modal
        isOpen={!!updateTask}
        onClose={() => setUpdateTask(null)}
        title="Update Progress"
        footer={<button className="primary" onClick={submitUpdate}>Submit</button>}
      >
        <div className="form-grid">
          <input value={updateTask?.title || ''} readOnly />
          <input type="number" placeholder="Work done today" value={value} onChange={(e) => setValue(e.target.value)} />
          <textarea placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </Modal>
    </DashboardLayout>
  );
}

export default SEProjectDetail;
