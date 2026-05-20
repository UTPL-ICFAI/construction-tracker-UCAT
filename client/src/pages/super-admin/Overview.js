import React, { useEffect, useState } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, ArcElement, Tooltip, Legend } from 'chart.js';
import { FaProjectDiagram, FaUsers, FaRupeeSign, FaExclamationTriangle, FaTasks } from 'react-icons/fa';
import api from '../../api/axiosInstance';
import apiCall from '../../utils/apiCall';
import DashboardLayout from '../../components/shared/DashboardLayout';
import KPICard from '../../components/shared/KPICard';
import Skeleton from '../../components/shared/Skeleton';
import '../../styles/Overview.css';

ChartJS.register(BarElement, CategoryScale, LinearScale, ArcElement, Tooltip, Legend);

function SuperAdminOverview() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [kpi, setKpi] = useState(null);
  const [budgetChart, setBudgetChart] = useState({ labels: [], allocated: [], spent: [] });
  const [roleChart, setRoleChart] = useState({ labels: [], values: [] });

  useEffect(() => {
    apiCall(() => api.get('/dashboard/super-admin/kpi'), setLoading, setError).then((res) => {
      if (res?.data) {
        setKpi(res.data);
        const roles = res.data.usersByRole || [];
        setRoleChart({
          labels: roles.map((r) => r.role),
          values: roles.map((r) => r._count.role)
        });
      }
    });

    api.get('/projects').then((res) => {
      const projects = res.data.data.projects || [];
      api.get('/budget').then((budgetRes) => {
        const entries = budgetRes.data.data.entries || [];
        const labels = projects.map((p) => p.name);
        const allocated = projects.map((p) => p.totalBudget);
        const spent = projects.map((p) =>
          entries.filter((e) => e.projectId === p.id && e.type === 'SPENT').reduce((sum, e) => sum + e.amount, 0)
        );
        setBudgetChart({ labels, allocated, spent });
      });
    });
  }, []);

  return (
    <DashboardLayout title="Super Admin Overview">
      {loading && (
        <div className="kpi-grid">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} width="100%" height="120px" borderRadius="10px" />
          ))}
        </div>
      )}
      {!loading && kpi && (
        <div className="kpi-grid">
          <KPICard icon={<FaProjectDiagram />} label="Total Projects" value={kpi.totalProjects} subtext={`Active ${kpi.activeProjects} / Completed ${kpi.completedProjects}`} />
          <KPICard icon={<FaUsers />} label="Total Users" value={kpi.usersByRole.reduce((s, r) => s + r._count.role, 0)} />
          <KPICard icon={<FaRupeeSign />} label="Allocated Budget" value={`${kpi.totalAllocatedBudget} Cr`} />
          <KPICard icon={<FaRupeeSign />} label="Spent Budget" value={`${kpi.totalSpentBudget} Cr`} />
          <KPICard icon={<FaExclamationTriangle />} label="Open Issues" value={kpi.openIssues} />
          <KPICard icon={<FaTasks />} label="Overdue Tasks" value={kpi.overdueTasks} />
        </div>
      )}
      {error && <div className="error-text">{error}</div>}

      <div className="chart-grid">
        <div className="chart-card">
          <h3>Project Budget</h3>
          <Bar
            data={{
              labels: budgetChart.labels,
              datasets: [
                { label: 'Allocated', data: budgetChart.allocated, backgroundColor: '#F5C518' },
                { label: 'Spent', data: budgetChart.spent, backgroundColor: '#D4A017' }
              ]
            }}
            options={{ responsive: true, plugins: { legend: { position: 'bottom' } } }}
          />
        </div>
        <div className="chart-card">
          <h3>Users by Role</h3>
          <Doughnut
            data={{
              labels: roleChart.labels,
              datasets: [{ data: roleChart.values, backgroundColor: ['#F5C518', '#3B82F6', '#22C55E', '#EF4444'] }]
            }}
            options={{ responsive: true, plugins: { legend: { position: 'bottom' } } }}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}

export default SuperAdminOverview;
