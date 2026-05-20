const { prisma } = require('../utils/prismaClient');

async function listNotifications(req, res) {
  try {
    const { read } = req.query;
    const where = { userId: req.user.id };
    if (read !== undefined) where.read = read === 'true';

    const notifications = await prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    return res.json({ success: true, data: { notifications } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function markRead(req, res) {
  try {
    const notification = await prisma.notification.update({
      where: { id: req.params.id },
      data: { read: true }
    });
    return res.json({ success: true, data: { notification } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function markAllRead(req, res) {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, read: false },
      data: { read: true }
    });
    return res.json({ success: true, message: 'Updated successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = { listNotifications, markRead, markAllRead };
