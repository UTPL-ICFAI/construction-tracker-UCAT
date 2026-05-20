import React, { useEffect, useState } from 'react';
import api from '../../api/axiosInstance';
import apiCall from '../../utils/apiCall';
import DashboardLayout from '../../components/shared/DashboardLayout';
import PageHeader from '../../components/shared/PageHeader';
import DataTable from '../../components/shared/DataTable';
import StatusBadge from '../../components/shared/StatusBadge';
import Modal from '../../components/shared/Modal';

function DirectorIssues() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [selectedIssue, setSelectedIssue] = useState(null);

  const fetchIssues = () => {
    apiCall(() => api.get('/issues'), setLoading, setError).then((res) => {
      if (res?.data?.issues) setIssues(res.data.issues);
    });
  };

  useEffect(() => {
    fetchIssues();
  }, []);

  const addNote = async () => {
    if (!note) return;
    await api.post(`/issues/${selectedIssue.id}/comments`, { text: note });
    setNote('');
    setSelectedIssue(null);
  };

  const columns = [
    { key: 'title', label: 'Title' },
    { key: 'project', label: 'Project', render: (row) => row.project?.name },
    { key: 'raisedBy', label: 'Raised By', render: (row) => row.raisedBy?.name },
    { key: 'severity', label: 'Severity', render: (row) => <StatusBadge status={row.severity} /> },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { key: 'createdAt', label: 'Date', render: (row) => new Date(row.createdAt).toLocaleDateString() },
    { key: 'actions', label: 'Actions', render: (row) => <button onClick={() => setSelectedIssue(row)}>Add Note</button> }
  ];

  return (
    <DashboardLayout title="Issues Monitor">
      <PageHeader title="Issues Monitor" subtitle="Monitor and comment on issues" />
      {error && <div className="error-text">{error}</div>}
      <DataTable columns={columns} data={issues} loading={loading} emptyMessage="No issues" />

      <Modal
        isOpen={!!selectedIssue}
        onClose={() => setSelectedIssue(null)}
        title="Add Note"
        footer={<button className="primary" onClick={addNote}>Save Note</button>}
      >
        <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add your note" />
      </Modal>
    </DashboardLayout>
  );
}

export default DirectorIssues;
