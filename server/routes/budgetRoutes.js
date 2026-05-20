const router = require('express').Router();
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const { listBudget, createBudget, budgetSummary } = require('../controllers/budgetController');

router.get('/', auth, listBudget);
router.post('/', auth, requireRole('SUPER_ADMIN', 'PROJECT_MANAGER'), createBudget);
router.get('/summary', auth, budgetSummary);

module.exports = router;
