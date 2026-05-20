const cron = require('node-cron');
const { prisma } = require('./prismaClient');

function startCronJobs() {
  cron.schedule('0 0 * * *', async () => {
    console.log('Running carry-forward cron...');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const overdueTasks = await prisma.task.findMany({
      where: {
        dueDate: { lt: today },
        status: { notIn: ['COMPLETED', 'CARRIED_FORWARD', 'CANCELLED'] }
      }
    });

    for (const task of overdueTasks) {
      const remaining = task.targetValue - task.completedValue;
      if (remaining > 0) {
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        await prisma.task.create({
          data: {
            projectId: task.projectId,
            assignedToId: task.assignedToId,
            createdById: task.createdById,
            title: task.title,
            description: task.description,
            unit: task.unit,
            targetValue: remaining,
            completedValue: 0,
            ratePerUnit: task.ratePerUnit,
            dueDate: tomorrow,
            status: 'PENDING',
            carryForward: true,
            notes: `Carried forward from ${task.dueDate.toDateString()}`
          }
        });
      }
      await prisma.task.update({
        where: { id: task.id },
        data: { status: 'CARRIED_FORWARD' }
      });
    }

    console.log(`Carry-forward complete. Processed ${overdueTasks.length} tasks.`);
  });
}

module.exports = { startCronJobs };
