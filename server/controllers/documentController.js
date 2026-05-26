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

    // Upload to cloudinary
    // Use resource_type: 'raw' or 'auto' for PDFs and documents
    let result;
    try {
      result = await cloudinary.uploader.upload(req.file.path, { 
        folder: 'ucat_documents',
        resource_type: 'auto' 
      });
    } finally {
      // Always delete local file
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
    }

    const document = await prisma.document.create({
      data: {
        projectId,
        uploadedById: req.user.id,
        fileName: req.file.originalname,
        fileUrl: result.secure_url,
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
