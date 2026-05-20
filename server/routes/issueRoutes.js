const router = require('express').Router();
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const projectAccess = require('../middleware/projectAccess');
const { listIssues, createIssue, updateIssue, listComments, addComment } = require('../controllers/issueController');

router.get('/', auth, projectAccess, listIssues);
router.post('/', auth, requireRole('SITE_ENGINEER'), projectAccess, createIssue);
router.patch('/:id', auth, requireRole('PROJECT_MANAGER'), updateIssue);
router.get('/:id/comments', auth, listComments);
router.post('/:id/comments', auth, requireRole('PROJECT_MANAGER', 'DIRECTOR'), addComment);

module.exports = router;
