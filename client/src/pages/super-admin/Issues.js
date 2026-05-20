import React, { useEffect, useState } from 'react';
import api from '../../api/axiosInstance';
import apiCall from '../../utils/apiCall';
import DashboardLayout from '../../components/shared/DashboardLayout';
import PageHeader from '../../components/shared/PageHeader';
import DataTable from '../../components/shared/DataTable';
import StatusBadge from '../../components/shared/StatusBadge';

function SuperAdminIssues() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiCall(() => api.get('/issues'), setLoading, setError).then((res) => {
      if (res?.data?.issues) setIssues(res.data.issues);
    });
  }, []);

  const columns = [
    { key: 'title', label: 'Title' },
    { key: 'project', label: 'Project', render: (row) => row.project?.name },
    { key: 'raisedBy', label: 'Raised By', render: (row) => row.raisedBy?.name },
    { key: 'severity', label: 'Severity', render: (row) => <StatusBadge status={row.severity} /> },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { key: 'createdAt', label: 'Date', render: (row) => new Date(row.createdAt).toLocaleDateString() }
  ];

  return (
    <DashboardLayout title="All Issues">
      <PageHeader title="All Issues" subtitle="Issues across all projects" />
      {error && <div className="error-text">{error}</div>}
      <DataTable columns={columns} data={issues} loading={loading} emptyMessage="No issues" />
    </DashboardLayout>
  );
}

export default SuperAdminIssues;
