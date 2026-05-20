const { prisma } = require('../utils/prismaClient');

function requirePermission(moduleName, action) {
  return async (req, res, next) => {
    try {
      const perms = await prisma.permission.findMany({ where: { userId: req.user.id } });
      if (!perms || perms.length === 0) return next();

      const record = perms.find((p) => p.module === moduleName);
      if (!record) return res.status(403).json({ success: false, error: 'Access denied' });

      const allowed =
        (action === 'view' && record.canView) ||
        (action === 'create' && record.canCreate) ||
        (action === 'edit' && record.canEdit) ||
        (action === 'delete' && record.canDelete);

      if (!allowed) return res.status(403).json({ success: false, error: 'Access denied' });
      return next();
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Internal server error' });
    }
  };
}

module.exports = { requirePermission };
