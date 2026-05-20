import React, { useEffect, useState } from 'react';
import api from '../../api/axiosInstance';
import apiCall from '../../utils/apiCall';
import DashboardLayout from '../../components/shared/DashboardLayout';
import PageHeader from '../../components/shared/PageHeader';
import '../../styles/Permissions.css';

const modules = ['Projects', 'Users', 'Documents', 'Issues', 'Budget', 'Images', 'Chat', 'Labor'];

function SuperAdminPermissions() {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/users').then((res) => setUsers(res.data.data.users || []));
  }, []);

  const loadPermissions = (user) => {
    setSelectedUser(user);
    apiCall(() => api.get(`/permissions/${user.id}`), setLoading, setError).then((res) => {
      if (res?.data?.permissions) setPermissions(res.data.permissions);
    });
  };

  const toggle = (module, key) => {
    setPermissions((prev) => {
      const existing = prev.find((p) => p.module === module) || { module };
      const updated = { ...existing, [key]: !existing[key] };
      return [...prev.filter((p) => p.module !== module), updated];
    });
  };

  const save = async () => {
    if (!selectedUser) return;
    await api.put(`/permissions/${selectedUser.id}`, { permissions });
  };

  return (
    <DashboardLayout title="Permission Management">
      <PageHeader title="Permission Management (IAM)" subtitle="Set module permissions" />
      <div className="perm-layout">
        <div className="user-list">
          {users.map((u) => (
            <div key={u.id} className={`user-item ${selectedUser?.id === u.id ? 'active' : ''}`} onClick={() => loadPermissions(u)}>
              <div>{u.name}</div>
              <small>{u.role}</small>
            </div>
          ))}
        </div>
        <div className="perm-table">
          <table>
            <thead>
              <tr>
                <th>Module</th>
                <th>View</th>
                <th>Create</th>
                <th>Edit</th>
                <th>Delete</th>
              </tr>
            </thead>
            <tbody>
              {modules.map((m) => (
                <tr key={m}>
                  <td>{m}</td>
                  {['canView', 'canCreate', 'canEdit', 'canDelete'].map((key) => (
                    <td key={key}>
                      <input
                        type="checkbox"
                        checked={!!permissions.find((p) => p.module === m)?.[key]}
                        onChange={() => toggle(m, key)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <button className="primary" onClick={save} disabled={!selectedUser || loading}>
            Save
          </button>
          {error && <div className="error-text">{error}</div>}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default SuperAdminPermissions;
