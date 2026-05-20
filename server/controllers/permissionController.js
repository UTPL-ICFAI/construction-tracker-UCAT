const { prisma } = require('../utils/prismaClient');

async function getPermissions(req, res) {
  try {
    const permissions = await prisma.permission.findMany({ where: { userId: req.params.userId } });
    return res.json({ success: true, data: { permissions } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function updatePermissions(req, res) {
  try {
    const { permissions } = req.body;
    if (!Array.isArray(permissions)) {
      return res.status(400).json({ success: false, error: 'Validation failed' });
    }

    await prisma.permission.deleteMany({ where: { userId: req.params.userId } });
    await prisma.permission.createMany({
      data: permissions.map((p) => ({
        userId: req.params.userId,
        module: p.module,
        canView: !!p.canView,
        canCreate: !!p.canCreate,
        canEdit: !!p.canEdit,
        canDelete: !!p.canDelete
      }))
    });

    return res.json({ success: true, message: 'Updated successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = { getPermissions, updatePermissions };
