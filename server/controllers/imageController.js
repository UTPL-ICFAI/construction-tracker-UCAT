const fs = require('fs');
const { prisma } = require('../utils/prismaClient');
const { cloudinary } = require('../utils/cloudinary');

async function listImages(req, res) {
  try {
    const { projectId } = req.query;
    const where = {};
    if (projectId) where.projectId = projectId;

    const images = await prisma.siteImage.findMany({
      where,
      include: { uploadedBy: true, project: true },
      orderBy: { uploadedAt: 'desc' }
    });
    return res.json({ success: true, data: { images } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function uploadImages(req, res) {
  try {
    const { projectId, caption } = req.body;
    if (!projectId || !req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, error: 'Validation failed' });
    }

    const records = [];
    for (const file of req.files) {
      // Upload to cloudinary
      let result;
      try {
        result = await cloudinary.uploader.upload(file.path, { folder: 'ucat_images' });
      } finally {
        // Always delete local file
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      }

      const image = await prisma.siteImage.create({
        data: {
          projectId,
          uploadedById: req.user.id,
          imageUrl: result.secure_url,
          caption: caption || null
        }
      });
      records.push(image);
    }

    return res.json({ success: true, message: 'Uploaded successfully', data: { images: records } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function deleteImage(req, res) {
  try {
    await prisma.siteImage.delete({ where: { id: req.params.id } });
    return res.json({ success: true, message: 'Deleted successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = { listImages, uploadImages, deleteImage };
