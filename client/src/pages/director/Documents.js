import React, { useEffect, useState } from 'react';
import api from '../../api/axiosInstance';
import apiCall from '../../utils/apiCall';
import DashboardLayout from '../../components/shared/DashboardLayout';
import PageHeader from '../../components/shared/PageHeader';
import DataTable from '../../components/shared/DataTable';
import Modal from '../../components/shared/Modal';

function DirectorDocuments() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [previewFile, setPreviewFile] = useState(null);
  const [previewModal, setPreviewModal] = useState(false);

  useEffect(() => {
    apiCall(() => api.get('/documents'), setLoading, setError).then((res) => {
      if (res?.data?.documents) setDocuments(res.data.documents);
    });
  }, []);

  return (
    <DashboardLayout title="Site Documents">
      <PageHeader title="Site Documents" subtitle="Project document repository" />
      {error && <div className="error-text">{error}</div>}
      
      <DataTable
        columns={[
          { 
            key: 'fileName', 
            label: 'File Name', 
            render: (row) => (
              <div 
                style={{ cursor: 'pointer', color: 'var(--primary)', textDecoration: 'underline' }} 
                onClick={() => { setPreviewFile({ url: row.fileUrl, name: row.fileName, type: 'doc' }); setPreviewModal(true); }}
              >
                {row.fileName}
              </div>
            )
          },
          { key: 'category', label: 'Category' },
          { key: 'project', label: 'Project', render: (row) => <div className="badge">{row.project?.name}</div> },
          { key: 'uploadedBy', label: 'Uploaded By', render: (row) => row.uploadedBy?.name },
          { key: 'uploadedAt', label: 'Date', render: (row) => new Date(row.uploadedAt).toLocaleString() }
        ]}
        data={documents}
        loading={loading}
      />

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
            <iframe src={previewFile.url} title={previewFile.name} style={{ width: '100%', height: '100%', border: 'none' }} />
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}

export default DirectorDocuments;
