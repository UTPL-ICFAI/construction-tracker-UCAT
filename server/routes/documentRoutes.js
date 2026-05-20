const router = require('express').Router();
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const projectAccess = require('../middleware/projectAccess');
const { upload } = require('../utils/upload');
const { listDocuments, uploadDocument, deleteDocument } = require('../controllers/documentController');

router.get('/', auth, projectAccess, listDocuments);
router.post('/', auth, requireRole('SITE_ENGINEER'), projectAccess, upload.single('file'), uploadDocument);
router.delete('/:id', auth, deleteDocument);

module.exports = router;
