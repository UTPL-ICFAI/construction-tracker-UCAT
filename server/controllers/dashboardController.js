const { prisma } = require('../utils/prismaClient');

async function superAdminKpi(req, res) {
  try {
    const totalProjects = await prisma.project.count();
    const activeProjects = await prisma.project.count({ where: { status: 'ACTIVE' } });
    const completedProjects = await prisma.project.count({ where: { status: 'COMPLETED' } });

    const usersByRole = await prisma.user.groupBy({
      by: ['role'],
      _count: { role: true }
    });

    const allocated = await prisma.project.aggregate({
      _sum: { totalBudget: true }
    });
    const spent = await prisma.budgetEntry.aggregate({
      where: { type: 'SPENT' },
      _sum: { amount: true }
    });

    const openIssues = await prisma.issue.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } });
    const overdueTasks = await prisma.task.count({ where: { status: 'OVERDUE' } });

    return res.json({
      success: true,
      data: {
        totalProjects,
        activeProjects,
        completedProjects,
        usersByRole,
        totalAllocatedBudget: allocated._sum.totalBudget || 0,
        totalSpentBudget: spent._sum.amount || 0,
        openIssues,
        overdueTasks
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function directorKpi(req, res) {
  try {
    const totalActiveProjects = await prisma.project.count({ where: { status: 'ACTIVE' } });
    const engineersOnGround = await prisma.projectEngineer.count({
      where: { user: { role: 'SITE_ENGINEER' } }
    });

    const allocated = await prisma.project.aggregate({
      where: { status: 'ACTIVE' },
      _sum: { totalBudget: true }
    });

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const spentThisMonth = await prisma.budgetEntry.aggregate({
      _sum: { amount: true },
      where: { type: 'SPENT', date: { gte: startOfMonth } }
    });

    return res.json({
      success: true,
      data: {
        totalActiveProjects,
        engineersOnGround,
        totalAllocatedBudget: allocated._sum.totalBudget || 0,
        totalBudgetUsedThisMonth: spentThisMonth._sum.amount || 0
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function directorFinance(req, res) {
  try {
    const { month } = req.query;
    const start = month ? new Date(`${month}-01`) : new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);

    const planned = await prisma.budgetEntry.aggregate({
      _sum: { amount: true },
      where: { type: 'ALLOCATED', date: { gte: start, lt: end } }
    });
    const used = await prisma.budgetEntry.aggregate({
      _sum: { amount: true },
      where: { type: 'SPENT', date: { gte: start, lt: end } }
    });

    const plannedValue = planned._sum.amount || 0;
    const usedValue = used._sum.amount || 0;

    return res.json({
      success: true,
      data: {
        planned: plannedValue,
        used: usedValue,
        balance: plannedValue - usedValue
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function directorBudgetChart(req, res) {
  try {
    const { view } = req.query;
    const now = new Date();
    const labels = [];
    const series = [];

    if (view === 'month') {
      for (let i = 11; i >= 0; i -= 1) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const start = new Date(date.getFullYear(), date.getMonth(), 1);
        const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
        const sum = await prisma.budgetEntry.aggregate({
          _sum: { amount: true },
          where: { type: 'SPENT', date: { gte: start, lt: end } }
        });
        labels.push(date.toLocaleString('en-US', { month: 'short', year: 'numeric' }));
        series.push(sum._sum.amount || 0);
      }
    } else {
      for (let i = 29; i >= 0; i -= 1) {
        const date = new Date(now);
        date.setDate(now.getDate() - i);
        const start = new Date(date);
        start.setHours(0, 0, 0, 0);
        const end = new Date(date);
        end.setHours(23, 59, 59, 999);
        const sum = await prisma.budgetEntry.aggregate({
          _sum: { amount: true },
          where: { type: 'SPENT', date: { gte: start, lte: end } }
        });
        labels.push(start.toLocaleDateString('en-IN'));
        series.push(sum._sum.amount || 0);
      }
    }

    return res.json({ success: true, data: { labels, series } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function pmKpi(req, res) {
  try {
    const { projectId } = req.params;
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project || project.projectManagerId !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }
    const allocatedValue = project.totalBudget || 0;
    const spent = await prisma.budgetEntry.aggregate({
      where: { projectId, type: 'SPENT' },
      _sum: { amount: true }
    });

    const totalTasks = await prisma.task.count({ where: { projectId } });
    const completedTasks = await prisma.task.count({ where: { projectId, status: 'COMPLETED' } });
    const overdueTasks = await prisma.task.count({ where: { projectId, status: 'OVERDUE' } });
    const openIssues = await prisma.issue.count({ where: { projectId, status: { in: ['OPEN', 'IN_PROGRESS'] } } });

    const spentValue = spent._sum.amount || 0;

    return res.json({
      success: true,
      data: {
        allocatedBudget: allocatedValue,
        spentBudget: spentValue,
        balance: allocatedValue - spentValue,
        totalTasks,
        completedTasks,
        overdueTasks,
        openIssues
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = {
  superAdminKpi,
  directorKpi,
  directorFinance,
  directorBudgetChart,
  pmKpi
};
