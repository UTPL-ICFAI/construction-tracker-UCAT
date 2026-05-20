const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const entry = await prisma.budgetEntry.create({
      data: {
        projectId: 'cmpdy18qm0008joscbnyhd3iy',
        amount: 5,
        type: 'ALLOCATED',
        date: new Date('2026-05-01'),
        description: 'planning and transportation cost',
        enteredBy: 'testuser123'
      }
    });
    console.log('Success:', entry);
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
