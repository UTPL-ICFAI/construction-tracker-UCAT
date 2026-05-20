const { prisma } = require('../utils/prismaClient');

async function listLabor(req, res) {
  try {
    const { projectId, date, shift } = req.query;
    const where = {};
    if (projectId) where.projectId = projectId;
    if (date) {
      const start = new Date(date);
      const end = new Date(date);
      end.setDate(end.getDate() + 1);
      where.date = { gte: start, lt: end };
    }
    if (shift) where.shift = shift;

    const records = await prisma.laborCount.findMany({
      where,
      include: { countedBy: true },
      orderBy: { date: 'desc' },
      take: 30
    });

    return res.json({ success: true, data: { records } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function createLabor(req, res) {
  try {
    const { projectId, date, shift, count, notes } = req.body;
    if (!projectId || !count) return res.status(400).json({ success: false, error: 'Validation failed' });

    const record = await prisma.laborCount.create({
      data: {
        projectId,
        countedById: req.user.id,
        count: parseInt(count, 10),
        shift: shift || 'DAY',
        date: date ? new Date(date) : new Date(),
        notes
      }
    });
    return res.json({ success: true, message: 'Created successfully', data: { record } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = { listLabor, createLabor };
