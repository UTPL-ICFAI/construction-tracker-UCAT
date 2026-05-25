const jwt = require('jsonwebtoken');
const { prisma } = require('../utils/prismaClient');

async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ success: false, error: 'Unauthorized' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    let user;
    if (decoded.id === 'env-admin') {
      user = { id: 'env-admin', role: 'SUPER_ADMIN', name: 'System Admin', userId: process.env.ADMIN_USER_ID, isActive: true };
    } else {
      user = await prisma.user.findUnique({
        where: { id: decoded.id }
      });
    }

    if (!user || !user.isActive) return res.status(401).json({ success: false, error: 'Unauthorized' });

    req.user = { id: user.id, role: user.role, name: user.name, userId: user.userId };
    return next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
}

module.exports = auth;
