const router = require('express').Router();
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const projectAccess = require('../middleware/projectAccess');
const { upload } = require('../utils/upload');
const { listImages, uploadImages, deleteImage } = require('../controllers/imageController');

router.get('/', auth, projectAccess, listImages);
router.post('/', auth, requireRole('SITE_ENGINEER'), projectAccess, upload.array('files'), uploadImages);
router.delete('/:id', auth, deleteImage);

module.exports = router;
