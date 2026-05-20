const { prisma } = require('../utils/prismaClient');

async function listIssues(req, res) {
  try {
    const { projectId, severity, status } = req.query;
    const where = {};
    if (projectId) where.projectId = projectId;
    if (severity) where.severity = severity;
    if (status) where.status = status;

    if (req.user.role === 'SITE_ENGINEER') {
      where.raisedById = req.user.id;
    }

    if (req.user.role === 'PROJECT_MANAGER') {
      const projects = await prisma.project.findMany({
        where: { projectManagerId: req.user.id },
        select: { id: true }
      });
      where.projectId = { in: projects.map((p) => p.id) };
    }

    const issues = await prisma.issue.findMany({
      where,
      include: { project: true, raisedBy: true },
      orderBy: { createdAt: 'desc' }
    });
    return res.json({ success: true, data: { issues } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function createIssue(req, res) {
  try {
    const { projectId, title, description, severity } = req.body;
    if (!projectId || !title || !description) {
      return res.status(400).json({ success: false, error: 'Validation failed' });
    }

    const issue = await prisma.issue.create({
      data: {
        projectId,
        raisedById: req.user.id,
        title,
        description,
        severity: severity || 'MEDIUM'
      }
    });

    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (project) {
      const notification = await prisma.notification.create({
        data: {
          userId: project.projectManagerId,
          title: 'New Issue Raised',
          message: `${req.user.name} raised an issue: ${title}`,
          type: 'issue',
          link: `/pm/projects/${projectId}`
        }
      });
      req.io.to(`project-${projectId}`).emit('new_issue', { issue, raisedBy: req.user.name });
      req.io.to(`user-${project.projectManagerId}`).emit('new_notification', notification);
    }

    return res.json({ success: true, message: 'Created successfully', data: { issue } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function updateIssue(req, res) {
  try {
    const { status } = req.body;
    const existing = await prisma.issue.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, error: 'Not found' });

    const project = await prisma.project.findUnique({ where: { id: existing.projectId } });
    if (!project || project.projectManagerId !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    const issue = await prisma.issue.update({
      where: { id: req.params.id },
      data: {
        status,
        resolvedAt: status === 'RESOLVED' || status === 'CLOSED' ? new Date() : null,
        resolvedBy: status === 'RESOLVED' || status === 'CLOSED' ? req.user.id : null
      }
    });
    return res.json({ success: true, message: 'Updated successfully', data: { issue } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function listComments(req, res) {
  try {
    const comments = await prisma.issueComment.findMany({
      where: { issueId: req.params.id },
      include: { user: true },
      orderBy: { createdAt: 'asc' }
    });
    return res.json({ success: true, data: { comments } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function addComment(req, res) {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ success: false, error: 'Validation failed' });

    const comment = await prisma.issueComment.create({
      data: { issueId: req.params.id, userId: req.user.id, text }
    });
    return res.json({ success: true, message: 'Created successfully', data: { comment } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = { listIssues, createIssue, updateIssue, listComments, addComment };
