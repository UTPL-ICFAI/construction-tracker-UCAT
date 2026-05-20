import React, { useCallback, useEffect, useState } from 'react';
import { FaEdit, FaToggleOn, FaToggleOff, FaTrash } from 'react-icons/fa';
import api from '../../api/axiosInstance';
import apiCall from '../../utils/apiCall';
import DashboardLayout from '../../components/shared/DashboardLayout';
import PageHeader from '../../components/shared/PageHeader';
import DataTable from '../../components/shared/DataTable';
import Modal from '../../components/shared/Modal';
import '../../styles/Users.css';

const defaultForm = { name: '', userId: '', role: 'DIRECTOR', password: '', confirmPassword: '', email: '', phone: '' };

function SuperAdminUsers() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ role: '', status: '', search: '' });
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [editing, setEditing] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchUsers = useCallback(() => {
    const params = {};
    if (filters.role) params.role = filters.role;
    if (filters.status) params.isActive = filters.status === 'Active';
    if (filters.search) params.search = filters.search;
    apiCall(() => api.get('/users', { params }), setLoading, setError).then((res) => {
      if (res?.data?.users) setUsers(res.data.users);
    });
  }, [filters]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const openCreate = () => {
    setEditing(null);
    setForm(defaultForm);
    setIsOpen(true);
  };

  const openEdit = (user) => {
    setEditing(user);
    setForm({ name: user.name, userId: user.userId, role: user.role, email: user.email || '', phone: user.phone || '' });
    setIsOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name || !form.userId || !form.role) {
      setError('Name, User ID, and role are required');
      return;
    }
    if (!editing && (!form.password || form.password.length < 6 || form.password !== form.confirmPassword)) {
      setError('Password must be at least 6 characters and match');
      return;
    }

    const payload = editing
      ? { name: form.name, role: form.role, email: form.email, phone: form.phone }
      : { ...form };

    const res = await apiCall(
      () => (editing ? api.patch(`/users/${editing.id}`, payload) : api.post('/users', payload)),
      setLoading,
      setError
    );
    if (res?.success) {
      setIsOpen(false);
      fetchUsers();
    }
  };

  const toggleStatus = async (user) => {
    await api.patch(`/users/${user.id}/status`, { isActive: !user.isActive });
    fetchUsers();
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await api.delete(`/users/${deleteConfirm.id}`);
      setDeleteConfirm(null);
      fetchUsers();
      // show success toast if available
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete user');
      setDeleteConfirm(null);
    }
  };

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'userId', label: 'User ID' },
    { key: 'role', label: 'Role' },
    { key: 'isActive', label: 'Status', render: (row) => (row.isActive ? 'Active' : 'Inactive') },
    { key: 'createdAt', label: 'Created', render: (row) => new Date(row.createdAt).toLocaleDateString() },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="actions" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            onClick={() => openEdit(row)}
            title="Edit User"
            style={{ background: 'transparent', color: 'var(--yellow-dark)' }}
          >
            <FaEdit />
          </button>
          <button
            onClick={() => toggleStatus(row)}
            title={row.isActive ? 'Deactivate' : 'Activate'}
            style={{ background: 'transparent', color: row.isActive ? 'var(--success)' : 'var(--text-muted)' }}
          >
            {row.isActive ? <FaToggleOn /> : <FaToggleOff />}
          </button>
          {row.role !== 'SUPER_ADMIN' && (
            <button
              onClick={() => setDeleteConfirm(row)}
              title="Delete User"
              style={{ background: 'transparent', color: 'var(--danger)' }}
            >
              <FaTrash />
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <DashboardLayout title="User Management">
      <PageHeader title="User Management" subtitle="Manage system users" action={{ label: 'Create User', onClick: openCreate }} />
      <div className="filters">
        <input placeholder="Search by name or userId" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        <select value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value })}>
          <option value="">All Roles</option>
          <option value="DIRECTOR">Director</option>
          <option value="PROJECT_MANAGER">Project Manager</option>
          <option value="SITE_ENGINEER">Site Engineer</option>
        </select>
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>
      <DataTable columns={columns} data={users} loading={loading} emptyMessage="No users found" />

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={editing ? 'Edit User' : 'Create User'}
        footer={<button className="primary" onClick={handleSubmit}>{editing ? 'Save' : 'Create'}</button>}
      >
        <div className="form-grid">
          <input placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="User ID" value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })} disabled={!!editing} />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="DIRECTOR">Director</option>
            <option value="PROJECT_MANAGER">Project Manager</option>
            <option value="SITE_ENGINEER">Site Engineer</option>
          </select>
          {!editing && (
            <>
              <input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <input type="password" placeholder="Confirm Password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
            </>
          )}
          <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        {error && <div className="error-text">{error}</div>}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="Delete User"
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
        <p>Are you sure you want to permanently delete <strong>{deleteConfirm?.name}</strong> ({deleteConfirm?.userId})?</p>
        <p style={{ color: 'var(--danger)', marginTop: 8, fontSize: 13 }}>
          ⚠ This action cannot be undone. All data associated with this user will be deleted.
        </p>
      </Modal>
    </DashboardLayout>
  );
}

export default SuperAdminUsers;
