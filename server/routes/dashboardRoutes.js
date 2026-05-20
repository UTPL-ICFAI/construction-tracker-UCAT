const router = require('express').Router();
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const {
  superAdminKpi,
  directorKpi,
  directorFinance,
  directorBudgetChart,
  pmKpi
} = require('../controllers/dashboardController');

router.get('/super-admin/kpi', auth, requireRole('SUPER_ADMIN'), superAdminKpi);
router.get('/director/kpi', auth, requireRole('DIRECTOR'), directorKpi);
router.get('/director/finance', auth, requireRole('DIRECTOR'), directorFinance);
router.get('/director/budget-chart', auth, requireRole('DIRECTOR'), directorBudgetChart);
router.get('/pm/kpi/:projectId', auth, requireRole('PROJECT_MANAGER'), pmKpi);

module.exports = router;
