const router = require('express').Router();
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const projectAccess = require('../middleware/projectAccess');
const {
  listTasks,
  createTask,
  getTask,
  updateTask,
  deleteTask,
  updateTaskProgress,
  taskHistory,
  answerTaskQuestion
} = require('../controllers/taskController');

router.get('/', auth, listTasks);
router.post('/', auth, requireRole('PROJECT_MANAGER'), projectAccess, createTask);
router.get('/:id', auth, getTask);
router.patch('/:id', auth, requireRole('PROJECT_MANAGER'), updateTask);
router.delete('/:id', auth, requireRole('PROJECT_MANAGER'), deleteTask);
router.post('/:id/update', auth, requireRole('SITE_ENGINEER'), updateTaskProgress);
router.get('/:id/history', auth, taskHistory);
router.patch('/questions/:id', auth, requireRole('SITE_ENGINEER'), answerTaskQuestion);

module.exports = router;
