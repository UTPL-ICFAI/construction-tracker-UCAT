const { prisma } = require('../utils/prismaClient');

async function getMessages(req, res) {
  try {
    const { projectId } = req.params;
    const { limit = 50 } = req.query;

    const chatRoom = await prisma.chatRoom.findUnique({ where: { projectId } });
    if (!chatRoom) return res.status(404).json({ success: false, error: 'Not found' });

    const messages = await prisma.message.findMany({
      where: { chatRoomId: chatRoom.id },
      include: { sender: true },
      orderBy: { sentAt: 'desc' },
      take: parseInt(limit, 10)
    });

    return res.json({ success: true, data: { messages: messages.reverse() } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function postMessage(req, res) {
  try {
    const { chatRoomId } = req.params;
    const { content, fileUrl, fileType } = req.body;
    const chatRoom = await prisma.chatRoom.findUnique({ where: { id: chatRoomId } });
    if (!chatRoom) return res.status(404).json({ success: false, error: 'Not found' });
    const message = await prisma.message.create({
      data: {
        chatRoomId,
        senderId: req.user.id,
        content,
        fileUrl,
        fileType
      },
      include: { sender: true }
    });

    req.io.to(`project-${chatRoom.projectId}`).emit('new_message', message);
    return res.json({ success: true, data: { message } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = { getMessages, postMessage };
