const router = require('express').Router();
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const projectAccess = require('../middleware/projectAccess');
const {
  listProjects,
  createProject,
  getProject,
  updateProject,
  getMembers,
  addEngineer,
  removeEngineer,
  deleteProject
} = require('../controllers/projectController');

router.get('/', auth, listProjects);
router.post('/', auth, requireRole('SUPER_ADMIN'), createProject);
router.get('/:id', auth, projectAccess, getProject);
router.patch('/:id', auth, requireRole('SUPER_ADMIN'), updateProject);
router.delete('/:id', auth, requireRole('SUPER_ADMIN'), deleteProject);
router.get('/:id/members', auth, projectAccess, getMembers);
router.post('/:id/engineers', auth, requireRole('SUPER_ADMIN'), addEngineer);
router.delete('/:id/engineers/:userId', auth, requireRole('SUPER_ADMIN'), removeEngineer);

module.exports = router;
