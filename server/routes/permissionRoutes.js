const router = require('express').Router();
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const { getPermissions, updatePermissions } = require('../controllers/permissionController');

router.get('/:userId', auth, requireRole('SUPER_ADMIN'), getPermissions);
router.put('/:userId', auth, requireRole('SUPER_ADMIN'), updatePermissions);

module.exports = router;
