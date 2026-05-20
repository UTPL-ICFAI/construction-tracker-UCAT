const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  const hash = (pwd) => bcrypt.hashSync(pwd, 12);

  const superAdmin = await prisma.user.upsert({
    where: { userId: 'superadmin' },
    update: {},
    create: { userId: 'superadmin', password: hash('superadmin'), name: 'Super Admin', role: 'SUPER_ADMIN' }
  });

  const director = await prisma.user.upsert({
    where: { userId: 'director1' },
    update: {},
    create: { userId: 'director1', password: hash('director123'), name: 'Rajesh Kumar', role: 'DIRECTOR', email: 'rajesh@ucat.in' }
  });

  const pm = await prisma.user.upsert({
    where: { userId: 'pm1' },
    update: {},
    create: { userId: 'pm1', password: hash('pm123'), name: 'Arjun Sharma', role: 'PROJECT_MANAGER', email: 'arjun@ucat.in', createdBy: superAdmin.id }
  });

  const se1 = await prisma.user.upsert({
    where: { userId: 'se1' },
    update: {},
    create: { userId: 'se1', password: hash('se123'), name: 'Vikram Singh', role: 'SITE_ENGINEER', email: 'vikram@ucat.in', createdBy: superAdmin.id }
  });

  const se2 = await prisma.user.upsert({
    where: { userId: 'se2' },
    update: {},
    create: { userId: 'se2', password: hash('se456'), name: 'Priya Patel', role: 'SITE_ENGINEER', email: 'priya@ucat.in', createdBy: superAdmin.id }
  });

  const project = await prisma.project.create({
    data: {
      name: 'NH-44 Tunnel Extension',
      description: 'Tunnel boring from Shamshabad to Jadcherla on NH-44',
      location: 'Hyderabad, Telangana',
      startDate: new Date('2025-01-01'),
      endDate: new Date('2025-12-31'),
      totalBudget: 500,
      projectManagerId: pm.id
    }
  });

  await prisma.projectEngineer.createMany({
    data: [
      { projectId: project.id, userId: pm.id, shift: 'DAY' },
      { projectId: project.id, userId: se1.id, shift: 'DAY' },
      { projectId: project.id, userId: se2.id, shift: 'NIGHT' }
    ]
  });

  await prisma.chatRoom.create({ data: { projectId: project.id } });

  const now = new Date();
  await prisma.budgetEntry.createMany({
    data: [
      { projectId: project.id, amount: 50, type: 'ALLOCATED', date: now, description: 'Month 1 allocation', enteredBy: superAdmin.id },
      { projectId: project.id, amount: 30, type: 'SPENT', date: now, description: 'Foundation work', enteredBy: pm.id }
    ]
  });

  await prisma.task.create({
    data: {
      projectId: project.id,
      assignedToId: se1.id,
      createdById: pm.id,
      title: 'Tunnel boring — Section A',
      description: 'Bore from point A1 to A2 using TBM',
      unit: 'meters',
      targetValue: 100,
      completedValue: 10,
      ratePerUnit: 1,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: 'IN_PROGRESS'
    }
  });

  await prisma.issue.create({
    data: {
      projectId: project.id,
      raisedById: se1.id,
      title: 'Water seepage in Section A',
      description: 'Groundwater seeping through tunnel wall at 45m mark',
      severity: 'HIGH',
      status: 'OPEN'
    }
  });

  console.log('Seed complete.');
}

main().catch(console.error).finally(() => prisma.$disconnect());
