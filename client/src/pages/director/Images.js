import React, { useEffect, useState } from 'react';
import api from '../../api/axiosInstance';
import apiCall from '../../utils/apiCall';
import DashboardLayout from '../../components/shared/DashboardLayout';
import PageHeader from '../../components/shared/PageHeader';
import Skeleton from '../../components/shared/Skeleton';
import Modal from '../../components/shared/Modal';
import '../../styles/Images.css';

function DirectorImages() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [previewFile, setPreviewFile] = useState(null);
  const [previewModal, setPreviewModal] = useState(false);

  useEffect(() => {
    apiCall(() => api.get('/images'), setLoading, setError).then((res) => {
      if (res?.data?.images) setImages(res.data.images);
    });
  }, []);

  return (
    <DashboardLayout title="Site Images">
      <PageHeader title="Site Images" subtitle="Project image gallery" />
      {error && <div className="error-text">{error}</div>}
      {loading && (
        <div className="image-grid">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} width="100%" height="180px" borderRadius="10px" />
          ))}
        </div>
      )}
      <div className="image-grid">
        {images.map((img) => (
          <div key={img.id} className="image-card" onClick={() => { setPreviewFile({ url: img.imageUrl, name: img.caption || 'Site Image', type: 'image' }); setPreviewModal(true); }} style={{ cursor: 'pointer' }}>
            <img src={img.imageUrl} alt={img.caption || 'Site'} />
            <div className="image-meta">
              <div className="badge">{img.project?.name}</div>
              <div>{img.uploadedBy?.name}</div>
              <div className="muted">{new Date(img.uploadedAt).toLocaleString()}</div>
            </div>
          </div>
        ))}
      </div>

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
            <img src={previewFile.url} alt={previewFile.name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}

export default DirectorImages;
