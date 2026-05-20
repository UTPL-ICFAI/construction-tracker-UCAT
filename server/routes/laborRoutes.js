const router = require('express').Router();
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const projectAccess = require('../middleware/projectAccess');
const { listLabor, createLabor } = require('../controllers/laborController');

router.get('/', auth, projectAccess, listLabor);
router.post('/', auth, requireRole('SITE_ENGINEER'), projectAccess, createLabor);

module.exports = router;
