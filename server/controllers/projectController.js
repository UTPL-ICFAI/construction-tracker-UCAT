const { prisma } = require('../utils/prismaClient');

async function listProjects(req, res) {
  try {
    const { status } = req.query;
    let where = {};
    if (status) where.status = status;

    if (req.user.role === 'PROJECT_MANAGER') {
      where.projectManagerId = req.user.id;
    } else if (req.user.role === 'SITE_ENGINEER') {
      const memberships = await prisma.projectEngineer.findMany({
        where: { userId: req.user.id },
        select: { projectId: true }
      });
      where.id = { in: memberships.map((m) => m.projectId) };
    }

    const projects = await prisma.project.findMany({
      where,
      include: { pm: true, budgetEntries: true }
    });
    const mapped = projects.map((project) => ({
      ...project,
      spent: project.budgetEntries.filter((e) => e.type === 'SPENT').reduce((sum, e) => sum + e.amount, 0)
    }));
    return res.json({ success: true, data: { projects: mapped } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function createProject(req, res) {
  try {
    const {
      name,
      description,
      location,
      startDate,
      endDate,
      totalBudget,
      projectManagerId,
      engineers
    } = req.body;

    if (!name || !startDate || !totalBudget || !projectManagerId) {
      return res.status(400).json({ success: false, error: 'Validation failed' });
    }

    const project = await prisma.project.create({
      data: {
        name,
        description,
        location,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        totalBudget: parseFloat(totalBudget),
        projectManagerId
      }
    });

    await prisma.chatRoom.create({ data: { projectId: project.id } });

    if (engineers && Array.isArray(engineers)) {
      await prisma.projectEngineer.createMany({
        data: engineers.map((e) => ({
          projectId: project.id,
          userId: e.userId,
          shift: e.shift || 'DAY'
        }))
      });
    }

    await prisma.projectEngineer.create({
      data: { projectId: project.id, userId: projectManagerId, shift: 'DAY' }
    });

    const pmNotification = await prisma.notification.create({
      data: {
        userId: projectManagerId,
        title: 'Project Assigned',
        message: `You have been assigned to project ${project.name}`,
        type: 'project',
        link: `/pm/projects/${project.id}`
      }
    });
    req.io.to(`user-${projectManagerId}`).emit('new_notification', pmNotification);

    if (engineers && Array.isArray(engineers)) {
      for (const engineer of engineers) {
        const notification = await prisma.notification.create({
          data: {
            userId: engineer.userId,
            title: 'Project Assigned',
            message: `You have been assigned to project ${project.name}`,
            type: 'project',
            link: `/se/projects/${project.id}`
          }
        });
        req.io.to(`user-${engineer.userId}`).emit('new_notification', notification);
      }
    }

    return res.json({ success: true, message: 'Created successfully', data: { project } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function getProject(req, res) {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: { pm: true, engineers: { include: { user: true } }, budgetEntries: true, chatRoom: true }
    });
    const spent = project?.budgetEntries?.filter((e) => e.type === 'SPENT').reduce((sum, e) => sum + e.amount, 0) || 0;
    if (!project) return res.status(404).json({ success: false, error: 'Not found' });
    return res.json({ success: true, data: { project: { ...project, spent } } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function updateProject(req, res) {
  try {
    const { name, description, location, startDate, endDate, status, totalBudget, projectManagerId, engineers } = req.body;
    
    // Get existing project to see if PM changed
    const existingProject = await prisma.project.findUnique({ where: { id: req.params.id } });
    if (!existingProject) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    const project = await prisma.project.update({
      where: { id: req.params.id },
      data: { 
        name, 
        description, 
        location, 
        ...(startDate ? { startDate: new Date(startDate) } : {}),
        endDate: endDate ? new Date(endDate) : null, 
        status,
        ...(totalBudget ? { totalBudget: parseFloat(totalBudget) } : {}),
        ...(projectManagerId ? { projectManagerId } : {})
      }
    });

    if (engineers && Array.isArray(engineers)) {
      // Rebuild engineer associations
      await prisma.projectEngineer.deleteMany({
        where: { projectId: req.params.id }
      });
      
      await prisma.projectEngineer.createMany({
        data: engineers.map((e) => ({
          projectId: req.params.id,
          userId: e.userId,
          shift: e.shift || 'DAY'
        }))
      });

      // Add the project manager as an engineer as well
      await prisma.projectEngineer.create({
        data: { projectId: req.params.id, userId: projectManagerId || existingProject.projectManagerId, shift: 'DAY' }
      });
    }

    return res.json({ success: true, message: 'Updated successfully', data: { project } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function getMembers(req, res) {
  try {
    const project = await prisma.project.findUnique({ where: { id: req.params.id }, include: { pm: true } });
    if (!project) return res.status(404).json({ success: false, error: 'Not found' });

    const engineers = await prisma.projectEngineer.findMany({
      where: { projectId: req.params.id },
      include: { user: true }
    });

    return res.json({ success: true, data: { projectManager: project.pm, engineers } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function addEngineer(req, res) {
  try {
    const { userId, shift } = req.body;
    if (!userId) return res.status(400).json({ success: false, error: 'Validation failed' });

    const record = await prisma.projectEngineer.create({
      data: { projectId: req.params.id, userId, shift: shift || 'DAY' }
    });
    return res.json({ success: true, message: 'Added successfully', data: { record } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function removeEngineer(req, res) {
  try {
    await prisma.projectEngineer.deleteMany({
      where: { projectId: req.params.id, userId: req.params.userId }
    });
    return res.json({ success: true, message: 'Removed successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function deleteProject(req, res) {
  try {
    const { id } = req.params;
    
    // Check if project exists
    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) return res.status(404).json({ success: false, error: 'Project not found' });

    await prisma.project.delete({ where: { id } });
    return res.json({ success: true, message: 'Project deleted successfully' });
  } catch (err) {
    console.error('Delete project error:', err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = { listProjects, createProject, getProject, updateProject, getMembers, addEngineer, removeEngineer, deleteProject };
