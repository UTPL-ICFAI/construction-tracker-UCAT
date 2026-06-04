const { prisma } = require('../utils/prismaClient');

async function listTasks(req, res) {
  try {
    const { projectId, assignedToId, status } = req.query;
    const where = {};
    if (projectId) where.projectId = projectId;
    if (assignedToId) where.assignedToId = assignedToId;
    if (status) where.status = status;

    if (req.user.role === 'SITE_ENGINEER') {
      where.assignedToId = req.user.id;
    }

    if (req.user.role === 'PROJECT_MANAGER' && projectId) {
      const project = await prisma.project.findUnique({ where: { id: projectId } });
      if (!project || project.projectManagerId !== req.user.id) {
        return res.status(403).json({ success: false, error: 'Access denied' });
      }
    }

    const tasks = await prisma.task.findMany({
      where,
      include: { assignedTo: true, createdBy: true, questions: true }
    });
    return res.json({ success: true, data: { tasks } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function createTask(req, res) {
  try {
    const {
      projectId,
      assignedToId,
      title,
      description,
      unit,
      targetValue,
      ratePerUnit,
      dueDate,
      notes,
      budgetPlanId,
      questions
    } = req.body;

    if (!projectId || !assignedToId || !title || !unit || !targetValue || !ratePerUnit || !dueDate) {
      return res.status(400).json({ success: false, error: 'Validation failed' });
    }

    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project || project.projectManagerId !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    const task = await prisma.task.create({
      data: {
        projectId,
        assignedToId,
        createdById: req.user.id,
        title,
        description,
        unit,
        targetValue: parseFloat(targetValue),
        ratePerUnit: parseFloat(ratePerUnit),
        dueDate: new Date(dueDate),
        notes,
        budgetPlanId: budgetPlanId ? budgetPlanId : null,
        status: 'PENDING',
        questions: questions && questions.length > 0 ? {
          create: questions.map(q => ({ question: q }))
        } : undefined
      },
      include: { questions: true }
    });

    const notification = await prisma.notification.create({
      data: {
        userId: assignedToId,
        title: 'New Task Assigned',
        message: `${req.user.name} assigned you a task: ${title}`,
        type: 'task',
        link: `/se/projects/${projectId}`
      }
    });

    req.io.to(`user-${assignedToId}`).emit('new_notification', notification);

    return res.json({ success: true, message: 'Created successfully', data: { task } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function getTask(req, res) {
  try {
    const task = await prisma.task.findUnique({
      where: { id: req.params.id },
      include: { assignedTo: true, createdBy: true, questions: true }
    });
    if (!task) return res.status(404).json({ success: false, error: 'Not found' });
    return res.json({ success: true, data: { task } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function updateTask(req, res) {
  try {
    const { title, description, dueDate, notes } = req.body;
    const task = await prisma.task.update({
      where: { id: req.params.id },
      data: {
        title,
        description,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        notes
      }
    });
    return res.json({ success: true, message: 'Updated successfully', data: { task } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function deleteTask(req, res) {
  try {
    await prisma.task.delete({ where: { id: req.params.id } });
    return res.json({ success: true, message: 'Deleted successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function updateTaskProgress(req, res) {
  try {
    const { id } = req.params;
    const { value, notes } = req.body;
    const userId = req.user.id;

    const task = await prisma.task.findUnique({
      where: { id },
      include: { project: true }
    });

    if (!task) return res.status(404).json({ success: false, error: 'Task not found' });
    if (task.assignedToId !== userId) return res.status(403).json({ success: false, error: 'Not your task' });
    if (value <= 0) return res.status(400).json({ success: false, error: 'Value must be positive' });

    const newCompleted = task.completedValue + parseFloat(value);
    const budgetSpent = parseFloat(value) * task.ratePerUnit;

    let newStatus = 'IN_PROGRESS';
    if (newCompleted >= task.targetValue) newStatus = 'COMPLETED';
    else if (new Date(task.dueDate) < new Date()) newStatus = 'OVERDUE';

    const updatedTask = await prisma.task.update({
      where: { id },
      data: { completedValue: newCompleted, status: newStatus, updatedAt: new Date() }
    });

    await prisma.taskUpdate.create({
      data: { taskId: id, updatedById: userId, value: parseFloat(value), notes }
    });

    await prisma.budgetEntry.create({
      data: {
        projectId: task.projectId,
        amount: budgetSpent,
        type: 'SPENT',
        date: new Date(),
        description: `Task: ${task.title} — ${value} ${task.unit} @ ${task.ratePerUnit} Cr/${task.unit}`,
        enteredBy: userId
      }
    });

    const notification = await prisma.notification.create({
      data: {
        userId: task.project.projectManagerId,
        title: 'Task Progress Updated',
        message: `${req.user.name} logged ${value} ${task.unit} on "${task.title}". Budget used: ${budgetSpent.toFixed(2)} Cr`,
        type: 'task',
        link: `/pm/projects/${task.projectId}`
      }
    });

    req.io.to(`project-${task.projectId}`).emit('task_update', { task: updatedTask, updatedBy: req.user.name });
    req.io.to(`user-${task.project.projectManagerId}`).emit('new_notification', notification);

    return res.json({ success: true, data: { task: updatedTask } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function taskHistory(req, res) {
  try {
    const updates = await prisma.taskUpdate.findMany({
      where: { taskId: req.params.id },
      include: { updatedBy: true },
      orderBy: { createdAt: 'desc' }
    });
    return res.json({ success: true, data: { updates } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function answerTaskQuestion(req, res) {
  try {
    const { id } = req.params; // this is the question ID
    const { answer } = req.body;
    const userId = req.user.id;

    const question = await prisma.taskQuestion.findUnique({
      where: { id },
      include: { task: true }
    });

    if (!question) return res.status(404).json({ success: false, error: 'Question not found' });
    if (question.task.assignedToId !== userId) return res.status(403).json({ success: false, error: 'Not your task' });

    const updatedQuestion = await prisma.taskQuestion.update({
      where: { id },
      data: { answer, status: 'ANSWERED' }
    });

    return res.json({ success: true, data: { question: updatedQuestion } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = {
  listTasks,
  createTask,
  getTask,
  updateTask,
  deleteTask,
  updateTaskProgress,
  taskHistory,
  answerTaskQuestion
};
