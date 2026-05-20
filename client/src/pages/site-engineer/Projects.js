import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axiosInstance';
import apiCall from '../../utils/apiCall';
import DashboardLayout from '../../components/shared/DashboardLayout';
import PageHeader from '../../components/shared/PageHeader';
import ProjectCard from '../../components/shared/ProjectCard';
import Skeleton from '../../components/shared/Skeleton';
import '../../styles/Projects.css';

function SEProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    apiCall(() => api.get('/projects'), setLoading, setError).then((res) => {
      if (res?.data?.projects) setProjects(res.data.projects);
    });
  }, []);

  return (
    <DashboardLayout title="My Projects">
      <PageHeader title="My Projects" subtitle="Assigned site projects" />
      {error && <div className="error-text">{error}</div>}
      {loading && (
        <div className="project-grid">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} width="100%" height="140px" borderRadius="10px" />
          ))}
        </div>
      )}
      <div className="project-grid">
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} onOpen={() => navigate(`/se/projects/${project.id}`)} />
        ))}
      </div>
    </DashboardLayout>
  );
}

export default SEProjects;
