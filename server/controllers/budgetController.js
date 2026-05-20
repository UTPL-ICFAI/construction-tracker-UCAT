const { prisma } = require('../utils/prismaClient');

async function listBudget(req, res) {
  try {
    const { projectId, period, date } = req.query;
    const where = {};
    if (projectId) where.projectId = projectId;

    if (period && date) {
      const start = new Date(date);
      let end = new Date(date);
      if (period === 'day') {
        end.setDate(end.getDate() + 1);
      } else {
        end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
      }
      where.date = { gte: start, lt: end };
    }

    const entries = await prisma.budgetEntry.findMany({ where, orderBy: { date: 'desc' } });
    return res.json({ success: true, data: { entries } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function createBudget(req, res) {
  try {
    const { projectId, amount, description, date } = req.body;
    if (!projectId || !amount || !date || !description) {
      return res.status(400).json({ success: false, error: 'Please provide amount, date, and description' });
    }

    const entry = await prisma.budgetEntry.create({
      data: {
        projectId,
        amount: parseFloat(amount),
        type: 'ALLOCATED',
        date: date ? new Date(date) : new Date(),
        description,
        enteredBy: req.user.id
      }
    });

    return res.json({ success: true, message: 'Created successfully', data: { entry } });
  } catch (err) {
    console.error('Create budget error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Internal server error' });
  }
}

async function budgetSummary(req, res) {
  try {
    const { projectId } = req.query;
    const where = projectId ? { projectId } : {};
    const allocated = await prisma.budgetEntry.aggregate({
      where: { ...where, type: 'ALLOCATED' },
      _sum: { amount: true }
    });
    const spent = await prisma.budgetEntry.aggregate({
      where: { ...where, type: 'SPENT' },
      _sum: { amount: true }
    });

    const allocatedValue = allocated._sum.amount || 0;
    const spentValue = spent._sum.amount || 0;

    return res.json({
      success: true,
      data: { allocated: allocatedValue, spent: spentValue, balance: allocatedValue - spentValue }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = { listBudget, createBudget, budgetSummary };
