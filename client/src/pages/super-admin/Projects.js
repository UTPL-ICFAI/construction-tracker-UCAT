import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axiosInstance';
import apiCall from '../../utils/apiCall';
import DashboardLayout from '../../components/shared/DashboardLayout';
import PageHeader from '../../components/shared/PageHeader';
import ProjectCard from '../../components/shared/ProjectCard';
import Skeleton from '../../components/shared/Skeleton';
import Modal from '../../components/shared/Modal';
import '../../styles/Projects.css';

const emptyForm = { name: '', description: '', location: '', startDate: '', endDate: '', totalBudget: '', projectManagerId: '' };

function SuperAdminProjects() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [pmList, setPmList] = useState([]);
  const [seList, setSeList] = useState([]);
  const [engineers, setEngineers] = useState([]);
  const [editingProject, setEditingProject] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchProjects = () => {
    apiCall(() => api.get('/projects'), setLoading, setError).then((res) => {
      if (res?.data?.projects) setProjects(res.data.projects);
    });
  };

  const fetchPMs = () => {
    api.get('/users', { params: { role: 'PROJECT_MANAGER' } }).then((res) => {
      setPmList(res.data.data.users || []);
    });
  };

  const fetchSEs = () => {
    api.get('/users', { params: { role: 'SITE_ENGINEER' } }).then((res) => {
      setSeList(res.data.data.users || []);
    });
  };

  useEffect(() => {
    fetchProjects();
    fetchPMs();
    fetchSEs();
  }, []);

  const handleCreate = async () => {
    if (!form.name || !form.startDate || !form.totalBudget || !form.projectManagerId) {
      setError('Please fill all required fields');
      return;
    }
    const payload = { ...form, engineers };
    const res = await apiCall(
      () => editingProject ? api.patch(`/projects/${editingProject.id}`, payload) : api.post('/projects', payload),
      setLoading, 
      setError
    );
    if (res?.success) {
      setIsOpen(false);
      setForm(emptyForm);
      setEngineers([]);
      setEditingProject(null);
      fetchProjects();
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await api.delete(`/projects/${deleteConfirm.id}`);
      setDeleteConfirm(null);
      fetchProjects();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete project');
      setDeleteConfirm(null);
    }
  };

  const openEdit = async (project) => {
    setEditingProject(project);
    setForm({
      name: project.name,
      description: project.description || '',
      location: project.location || '',
      startDate: project.startDate ? new Date(project.startDate).toISOString().split('T')[0] : '',
      endDate: project.endDate ? new Date(project.endDate).toISOString().split('T')[0] : '',
      totalBudget: project.totalBudget,
      projectManagerId: project.projectManagerId
    });
    
    // Fetch project members to pre-populate engineers
    try {
      const res = await api.get(`/projects/${project.id}/members`);
      if (res.data?.data?.engineers) {
        setEngineers(res.data.data.engineers.map(e => ({ userId: e.userId, shift: e.shift })));
      }
    } catch (e) {
      // ignore
    }
    
    setIsOpen(true);
  };

  const toggleEngineer = (userId) => {
    setEngineers((prev) => {
      const exists = prev.find((e) => e.userId === userId);
      if (exists) return prev.filter((e) => e.userId !== userId);
      return [...prev, { userId, shift: 'DAY' }];
    });
  };

  const updateShift = (userId, shift) => {
    setEngineers((prev) => prev.map((e) => (e.userId === userId ? { ...e, shift } : e)));
  };

  return (
    <DashboardLayout title="All Projects">
      <PageHeader title="All Projects" subtitle="Manage all construction projects" action={{ label: 'Create Project', onClick: () => setIsOpen(true) }} />
      {loading && (
        <div className="project-grid">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} width="100%" height="140px" borderRadius="10px" />
          ))}
        </div>
      )}
      <div className="project-grid">
        {projects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            onOpen={() => navigate(`/super-admin/projects/${project.id}`)}
            onEdit={openEdit}
            onDelete={setDeleteConfirm}
          />
        ))}
      </div>

      <Modal
        isOpen={isOpen}
        onClose={() => { setIsOpen(false); setForm(emptyForm); setEngineers([]); setError(''); setEditingProject(null); }}
        title={editingProject ? "Edit Project" : "Create New Project"}
        size="lg"
        footer={
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => { setIsOpen(false); setForm(emptyForm); setEngineers([]); setEditingProject(null); }}
              style={{ background: 'var(--off-white)', border: '1px solid var(--border)', padding: '8px 16px' }}>
              Cancel
            </button>
            <button className="primary" onClick={handleCreate} disabled={loading}
              style={{ padding: '8px 20px' }}>
              {loading ? 'Saving...' : (editingProject ? 'Save Changes' : 'Create Project')}
            </button>
          </div>
        }
      >
        {error && <div className="error-text" style={{ marginBottom: 12 }}>{error}</div>}
        <div className="form-grid">
          <div>
            <label>Project Name *</label>
            <input value={form.name} onChange={e => setForm({...form, name: e.target.value})}
              placeholder="e.g. NH-44 Tunnel Extension" />
          </div>
          <div>
            <label>Location</label>
            <input value={form.location} onChange={e => setForm({...form, location: e.target.value})}
              placeholder="e.g. Hyderabad, Telangana" />
          </div>
          <div>
            <label>Start Date *</label>
            <input type="date" value={form.startDate} onChange={e => setForm({...form, startDate: e.target.value})} />
          </div>
          <div>
            <label>End Date</label>
            <input type="date" value={form.endDate} onChange={e => setForm({...form, endDate: e.target.value})} />
          </div>
          <div>
            <label>Total Budget (Cr) *</label>
            <input type="number" value={form.totalBudget} onChange={e => setForm({...form, totalBudget: e.target.value})}
              placeholder="e.g. 500" min="0" step="0.01" />
          </div>
          <div>
            <label>Project Manager *</label>
            <select value={form.projectManagerId} onChange={e => setForm({...form, projectManagerId: e.target.value})}>
              <option value="">-- Select Project Manager --</option>
              {pmList.map(pm => (
                <option key={pm.id} value={pm.id}>{pm.name} ({pm.userId})</option>
              ))}
            </select>
          </div>
          <div style={{ gridColumn: 'span 2' }}>
            <label>Description</label>
            <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})}
              placeholder="Brief description of the project..." style={{ minHeight: 80 }} />
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 700 }}>
            Assign Site Engineers
          </label>
          <div style={{ maxHeight: 180, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: 8 }}>
            {seList.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: 13, padding: 8 }}>
                No site engineers available. Create site engineer users first.
              </p>
            )}
            {seList.map(se => {
              const selected = engineers.find(e => e.userId === se.id);
              return (
                <div key={se.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 4px', borderBottom: '1px solid var(--border)' }}>
                  <input type="checkbox" id={`se-${se.id}`} checked={!!selected}
                    onChange={() => toggleEngineer(se.id)} />
                  <label htmlFor={`se-${se.id}`} style={{ flex: 1, cursor: 'pointer', fontWeight: 500 }}>
                    {se.name} <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>({se.userId})</span>
                  </label>
                  {selected && (
                    <select value={selected.shift} onChange={e => updateShift(se.id, e.target.value)}
                      style={{ width: 100, padding: '4px 8px' }}>
                      <option value="DAY">Day Shift</option>
                      <option value="NIGHT">Night Shift</option>
                    </select>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="Delete Project"
        footer={
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setDeleteConfirm(null)}
              style={{ background: 'var(--off-white)', border: '1px solid var(--border)', padding: '8px 16px' }}
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              style={{ background: 'var(--danger)', color: 'white', padding: '8px 16px' }}
            >
              Yes, Delete
            </button>
          </div>
        }
      >
        <p>Are you sure you want to permanently delete <strong>{deleteConfirm?.name}</strong>?</p>
        <p style={{ color: 'var(--danger)', marginTop: 8, fontSize: 13 }}>
          ⚠ This action cannot be undone. All tasks, issues, messages, and documents associated with this project will be lost.
        </p>
      </Modal>
    </DashboardLayout>
  );
}

export default SuperAdminProjects;
