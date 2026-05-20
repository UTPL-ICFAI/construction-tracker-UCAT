const router = require('express').Router();
const auth = require('../middleware/auth');
const projectAccess = require('../middleware/projectAccess');
const { getMessages, postMessage } = require('../controllers/chatController');

router.get('/:projectId/messages', auth, projectAccess, getMessages);
router.post('/:chatRoomId/messages', auth, postMessage);

module.exports = router;
