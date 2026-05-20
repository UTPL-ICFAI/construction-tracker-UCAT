const router = require('express').Router();
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const { listUsers, createUser, getUser, updateUser, toggleStatus, resetPassword, deleteUser } = require('../controllers/userController');

router.get('/', auth, requireRole('SUPER_ADMIN'), listUsers);
router.post('/', auth, requireRole('SUPER_ADMIN'), createUser);
router.get('/:id', auth, requireRole('SUPER_ADMIN'), getUser);
router.patch('/:id', auth, requireRole('SUPER_ADMIN'), updateUser);
router.patch('/:id/status', auth, requireRole('SUPER_ADMIN'), toggleStatus);
router.patch('/:id/password', auth, requireRole('SUPER_ADMIN'), resetPassword);
router.delete('/:id', auth, requireRole('SUPER_ADMIN'), deleteUser);

module.exports = router;
