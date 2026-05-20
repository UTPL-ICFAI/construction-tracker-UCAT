const router = require('express').Router();
const auth = require('../middleware/auth');
const { login, refresh, me, logout } = require('../controllers/authController');

router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', auth, logout);
router.get('/me', auth, me);

module.exports = router;
