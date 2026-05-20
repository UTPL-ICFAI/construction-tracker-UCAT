import React, { useEffect, useState } from 'react';
import api from '../../api/axiosInstance';
import apiCall from '../../utils/apiCall';
import DashboardLayout from '../../components/shared/DashboardLayout';
import PageHeader from '../../components/shared/PageHeader';
import Skeleton from '../../components/shared/Skeleton';
import '../../styles/Images.css';

function DirectorImages() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
          <div key={img.id} className="image-card">
            <img src={img.imageUrl} alt={img.caption || 'Site'} />
            <div className="image-meta">
              <div className="badge">{img.project?.name}</div>
              <div>{img.uploadedBy?.name}</div>
              <div className="muted">{new Date(img.uploadedAt).toLocaleString()}</div>
            </div>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}

export default DirectorImages;
