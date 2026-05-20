const { prisma } = require('../utils/prismaClient');

async function projectAccess(req, res, next) {
  try {
    const { projectId } = req.params;
    const pid = projectId || req.body.projectId || req.query.projectId;
    if (!pid) return next();

    if (['SUPER_ADMIN', 'DIRECTOR'].includes(req.user.role)) return next();

    if (req.user.role === 'PROJECT_MANAGER') {
      const project = await prisma.project.findUnique({ where: { id: pid } });
      if (!project || project.projectManagerId !== req.user.id) {
        return res.status(403).json({ success: false, error: 'Access denied' });
      }
      return next();
    }

    const member = await prisma.projectEngineer.findFirst({
      where: { projectId: pid, userId: req.user.id }
    });
    if (!member) return res.status(403).json({ success: false, error: 'Access denied' });

    return next();
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = projectAccess;
