const router = require('express').Router();
const auth = require('../middleware/auth');
const { listNotifications, markRead, markAllRead } = require('../controllers/notificationController');

router.get('/', auth, listNotifications);
router.patch('/:id/read', auth, markRead);
router.patch('/read-all', auth, markAllRead);

module.exports = router;
