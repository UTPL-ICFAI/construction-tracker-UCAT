import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/auth/Login';
import SuperAdminOverview from './pages/super-admin/Overview';
import SuperAdminUsers from './pages/super-admin/Users';
import SuperAdminProjects from './pages/super-admin/Projects';
import SuperAdminDocuments from './pages/super-admin/Documents';
import SuperAdminIssues from './pages/super-admin/Issues';
import SuperAdminPermissions from './pages/super-admin/Permissions';
import DirectorOverview from './pages/director/Overview';
import DirectorIssues from './pages/director/Issues';
import DirectorImages from './pages/director/Images';
import DirectorDocuments from './pages/director/Documents';
import PMProjects from './pages/project-manager/Projects';
import PMProjectDetail from './pages/project-manager/ProjectDetail';
import SEProjects from './pages/site-engineer/Projects';
import SEProjectDetail from './pages/site-engineer/ProjectDetail';
import ToastContainer from './components/shared/ToastContainer';

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading UCAT...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return children;
}

function RoleRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  const routes = {
    SUPER_ADMIN: '/super-admin/overview',
    DIRECTOR: '/director/overview',
    PROJECT_MANAGER: '/pm/projects',
    SITE_ENGINEER: '/se/projects'
  };
  return <Navigate to={routes[user.role] || '/login'} replace />;
}

function App() {
  return (
    <>
      <ToastContainer />
      <Routes>
        <Route path="/" element={<RoleRedirect />} />
        <Route path="/login" element={<Login />} />

      <Route
        path="/super-admin/overview"
        element={
          <ProtectedRoute roles={['SUPER_ADMIN']}>
            <SuperAdminOverview />
          </ProtectedRoute>
        }
      />
      <Route
        path="/super-admin/users"
        element={
          <ProtectedRoute roles={['SUPER_ADMIN']}>
            <SuperAdminUsers />
          </ProtectedRoute>
        }
      />
      <Route
        path="/super-admin/projects"
        element={
          <ProtectedRoute roles={['SUPER_ADMIN']}>
            <SuperAdminProjects />
          </ProtectedRoute>
        }
      />
      <Route
        path="/super-admin/projects/:projectId"
        element={
          <ProtectedRoute roles={['SUPER_ADMIN']}>
            <PMProjectDetail />
          </ProtectedRoute>
        }
      />
      <Route
        path="/super-admin/documents"
        element={
          <ProtectedRoute roles={['SUPER_ADMIN']}>
            <SuperAdminDocuments />
          </ProtectedRoute>
        }
      />
      <Route
        path="/super-admin/issues"
        element={
          <ProtectedRoute roles={['SUPER_ADMIN']}>
            <SuperAdminIssues />
          </ProtectedRoute>
        }
      />
      <Route
        path="/super-admin/permissions"
        element={
          <ProtectedRoute roles={['SUPER_ADMIN']}>
            <SuperAdminPermissions />
          </ProtectedRoute>
        }
      />

      <Route
        path="/director/overview"
        element={
          <ProtectedRoute roles={['DIRECTOR']}>
            <DirectorOverview />
          </ProtectedRoute>
        }
      />
      <Route
        path="/director/issues"
        element={
          <ProtectedRoute roles={['DIRECTOR']}>
            <DirectorIssues />
          </ProtectedRoute>
        }
      />
      <Route
        path="/director/images"
        element={
          <ProtectedRoute roles={['DIRECTOR']}>
            <DirectorImages />
          </ProtectedRoute>
        }
      />
      <Route
        path="/director/documents"
        element={
          <ProtectedRoute roles={['DIRECTOR']}>
            <DirectorDocuments />
          </ProtectedRoute>
        }
      />

      <Route
        path="/pm/projects"
        element={
          <ProtectedRoute roles={['PROJECT_MANAGER']}>
            <PMProjects />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pm/projects/:projectId"
        element={
          <ProtectedRoute roles={['PROJECT_MANAGER']}>
            <PMProjectDetail />
          </ProtectedRoute>
        }
      />

      <Route
        path="/se/projects"
        element={
          <ProtectedRoute roles={['SITE_ENGINEER']}>
            <SEProjects />
          </ProtectedRoute>
        }
      />
      <Route
        path="/se/projects/:projectId"
        element={
          <ProtectedRoute roles={['SITE_ENGINEER']}>
            <SEProjectDetail />
          </ProtectedRoute>
        }
      />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  );
}

export default App;
