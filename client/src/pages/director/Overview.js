import React, { useEffect, useState } from 'react';
import { Doughnut, Line } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, LineElement, CategoryScale, LinearScale, PointElement, Tooltip, Legend } from 'chart.js';
import { FaProjectDiagram, FaUsers, FaRupeeSign } from 'react-icons/fa';
import api from '../../api/axiosInstance';
import apiCall from '../../utils/apiCall';
import DashboardLayout from '../../components/shared/DashboardLayout';
import KPICard from '../../components/shared/KPICard';
import '../../styles/Overview.css';

ChartJS.register(ArcElement, LineElement, CategoryScale, LinearScale, PointElement, Tooltip, Legend);

function DirectorOverview() {
  const [kpi, setKpi] = useState(null);
  const [finance, setFinance] = useState(null);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [budgetLine, setBudgetLine] = useState({ labels: [], series: [] });
  const [projectDist, setProjectDist] = useState({ labels: [], values: [] });
  const [view, setView] = useState('day');

  const changeMonth = (direction) => {
    const [year, monthValue] = month.split('-').map(Number);
    const date = new Date(year, monthValue - 1, 1);
    date.setMonth(date.getMonth() + direction);
    const next = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    setMonth(next);
  };

  useEffect(() => {
    apiCall(() => api.get('/dashboard/director/kpi'), () => {}, () => {}).then((res) => setKpi(res?.data));
  }, []);

  useEffect(() => {
    api.get('/dashboard/director/finance', { params: { month } }).then((res) => setFinance(res.data.data));
  }, [month]);

  useEffect(() => {
    api.get('/dashboard/director/budget-chart', { params: { view } }).then((res) => setBudgetLine(res.data.data));
  }, [view]);

  useEffect(() => {
    api.get('/projects').then((res) => {
      const projects = res.data.data.projects || [];
      setProjectDist({
        labels: projects.map((p) => p.name),
        values: projects.map((p) => p.totalBudget)
      });
    });
  }, []);

  return (
    <DashboardLayout title="Director Overview">
      {kpi && (
        <div className="kpi-grid">
          <KPICard icon={<FaProjectDiagram />} label="Active Projects" value={kpi.totalActiveProjects} />
          <KPICard icon={<FaUsers />} label="Engineers On Ground" value={kpi.engineersOnGround} />
          <KPICard icon={<FaRupeeSign />} label="Planned Financial Progress" value={`${kpi.totalAllocatedBudget} Cr`} />
          <KPICard icon={<FaRupeeSign />} label="Financial Progress Achieved This Month" value={`${kpi.totalBudgetUsedThisMonth} Cr`} />
        </div>
      )}

      {finance && (
        <div className="finance-cards">
          <div className="finance-month">
            <button onClick={() => changeMonth(-1)}>◀</button>
            <span>{new Date(`${month}-01`).toLocaleString('en-US', { month: 'short', year: 'numeric' })}</span>
            <button onClick={() => changeMonth(1)}>▶</button>
          </div>
          <div className="finance-card">Planned Financial Progress This Month: {finance.planned} Cr</div>
          <div className="finance-card">Financial Progress Achieved This Month: {finance.used} Cr</div>
          <div className={`finance-card ${finance.balance < 0 ? 'danger' : ''}`}>Balance Remaining: {finance.balance} Cr</div>
        </div>
      )}

      <div className="chart-grid">
        <div className="chart-card">
          <h3>Budget Distribution by Project</h3>
          <Doughnut data={{ labels: projectDist.labels, datasets: [{ data: projectDist.values, backgroundColor: ['#F5C518', '#3B82F6', '#22C55E', '#EF4444'] }] }} />
        </div>
        <div className="chart-card">
          <div className="chart-header">
            <h3>Budget Spend Over Time</h3>
            <div>
              <button onClick={() => setView('day')}>Day View</button>
              <button onClick={() => setView('month')}>Month View</button>
            </div>
          </div>
          <Line data={{ labels: budgetLine.labels, datasets: [{ label: 'Spent', data: budgetLine.series, borderColor: '#F5C518', backgroundColor: 'rgba(245,197,24,0.1)' }] }} />
        </div>
      </div>
    </DashboardLayout>
  );
}

export default DirectorOverview;
