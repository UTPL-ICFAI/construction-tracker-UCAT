require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const jwt = require('jsonwebtoken');
const { prisma } = require('./utils/prismaClient');
const { startCronJobs } = require('./utils/cronJobs');

const app = express();
const server = http.createServer(app);

const io = require('socket.io')(server, {
  cors: {
    origin: function (origin, callback) {
      callback(null, true);
    },
    credentials: false
  }
});

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Unauthorized'));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded;
    return next();
  } catch (err) {
    return next(new Error('Unauthorized'));
  }
});

io.on('connection', (socket) => {
  socket.join(`user-${socket.user.id}`);

  socket.on('join_room', async ({ projectId }) => {
    if (!projectId) return;
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return;

    if (['SUPER_ADMIN', 'DIRECTOR'].includes(socket.user.role)) {
      socket.join(`project-${projectId}`);
      return;
    }

    if (socket.user.role === 'PROJECT_MANAGER' && project.projectManagerId === socket.user.id) {
      socket.join(`project-${projectId}`);
      return;
    }

    const member = await prisma.projectEngineer.findFirst({
      where: { projectId, userId: socket.user.id }
    });
    if (member) socket.join(`project-${projectId}`);
  });

  socket.on('send_message', async ({ chatRoomId, content, fileUrl, fileType }) => {
    if (!chatRoomId) return;
    const chatRoom = await prisma.chatRoom.findUnique({ where: { id: chatRoomId } });
    if (!chatRoom) return;
    const message = await prisma.message.create({
      data: {
        chatRoomId,
        senderId: socket.user.id,
        content,
        fileUrl,
        fileType
      },
      include: { sender: true }
    });
    io.to(`project-${chatRoom.projectId}`).emit('new_message', message);
  });

  socket.on('leave_room', ({ projectId }) => {
    if (projectId) socket.leave(`project-${projectId}`);
  });
});

app.use(cors({
  origin: function (origin, callback) {
    callback(null, true);
  },
  credentials: true
}));
app.use('/uploads', express.static(require('path').join(__dirname, 'uploads')));
app.use(express.json());
app.use((req, res, next) => {
  req.io = io;
  return next();
});

app.get('/api/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/projects', require('./routes/projectRoutes'));
app.use('/api/tasks', require('./routes/taskRoutes'));
app.use('/api/budget', require('./routes/budgetRoutes'));
app.use('/api/issues', require('./routes/issueRoutes'));
app.use('/api/documents', require('./routes/documentRoutes'));
app.use('/api/images', require('./routes/imageRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/labor', require('./routes/laborRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/permissions', require('./routes/permissionRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

const port = process.env.PORT || 5000;
server.listen(port, () => {
  startCronJobs();
  console.log(`UCAT server running on port ${port}`);
});
