const fs = require('fs');
const { prisma } = require('../utils/prismaClient');
const { cloudinary } = require('../utils/cloudinary');

async function listDocuments(req, res) {
  try {
    const { projectId, category } = req.query;
    const where = {};
    if (projectId) where.projectId = projectId;
    if (category) where.category = category;

    const documents = await prisma.document.findMany({
      where,
      include: { uploadedBy: true, project: true },
      orderBy: { uploadedAt: 'desc' }
    });
    return res.json({ success: true, data: { documents } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function uploadDocument(req, res) {
  try {
    const { projectId, category } = req.body;
    if (!projectId || !req.file) {
      return res.status(400).json({ success: false, error: 'Validation failed' });
    }

    const fileUrl = `${process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`}/uploads/${req.file.filename}`;

    const document = await prisma.document.create({
      data: {
        projectId,
        uploadedById: req.user.id,
        fileName: req.file.originalname,
        fileUrl: fileUrl,
        fileType: req.file.mimetype,
        category: category || 'OTHER'
      }
    });
    return res.json({ success: true, message: 'Uploaded successfully', data: { document } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function deleteDocument(req, res) {
  try {
    await prisma.document.delete({ where: { id: req.params.id } });
    return res.json({ success: true, message: 'Deleted successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = { listDocuments, uploadDocument, deleteDocument };
