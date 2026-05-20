import React, { useEffect, useState } from 'react';
import api from '../../api/axiosInstance';
import apiCall from '../../utils/apiCall';
import DashboardLayout from '../../components/shared/DashboardLayout';
import PageHeader from '../../components/shared/PageHeader';
import DataTable from '../../components/shared/DataTable';

function SuperAdminDocuments() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ projectId: '', category: '' });
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    api.get('/projects').then((res) => setProjects(res.data.data.projects || []));
  }, []);

  useEffect(() => {
    apiCall(() => api.get('/documents', { params: filters }), setLoading, setError).then((res) => {
      if (res?.data?.documents) setDocs(res.data.documents);
    });
  }, [filters]);

  const columns = [
    { key: 'fileName', label: 'File Name', render: (row) => <a href={row.fileUrl} target="_blank" rel="noreferrer">{row.fileName}</a> },
    { key: 'project', label: 'Project', render: (row) => row.project?.name },
    { key: 'uploadedBy', label: 'Uploaded By', render: (row) => row.uploadedBy?.name },
    { key: 'category', label: 'Category' },
    { key: 'uploadedAt', label: 'Date', render: (row) => new Date(row.uploadedAt).toLocaleString() }
  ];

  return (
    <DashboardLayout title="All Documents">
      <PageHeader title="All Documents" subtitle="View project documents" />
      <div className="filters">
        <select value={filters.projectId} onChange={(e) => setFilters({ ...filters, projectId: e.target.value })}>
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
          <option value="">All Categories</option>
          <option value="SITE_DOCUMENT">Site Document</option>
          <option value="REPORT">Report</option>
          <option value="OTHER">Other</option>
        </select>
      </div>
      {error && <div className="error-text">{error}</div>}
      <DataTable columns={columns} data={docs} loading={loading} emptyMessage="No documents" />
    </DashboardLayout>
  );
}

export default SuperAdminDocuments;
