const bcrypt = require('bcryptjs');
const { prisma } = require('../utils/prismaClient');

async function listUsers(req, res) {
  try {
    const { role, isActive, search } = req.query;
    const filters = {};
    if (role) filters.role = role;
    if (isActive !== undefined) filters.isActive = isActive === 'true';
    if (search) {
      filters.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { userId: { contains: search, mode: 'insensitive' } }
      ];
    }

    const users = await prisma.user.findMany({ where: filters, orderBy: { createdAt: 'desc' } });
    return res.json({ success: true, data: { users } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function createUser(req, res) {
  try {
    const { name, userId, role, password, email, phone } = req.body;
    
    // Validate
    if (!name || !userId || !role || !password) {
      return res.status(400).json({ success: false, error: 'Validation failed', details: { message: 'Name, userId, role and password are required' } });
    }
    if (password.length < 4) {
      return res.status(400).json({ success: false, error: 'Validation failed', details: { message: 'Password must be at least 4 characters' } });
    }

    // Check duplicate userId
    const exists = await prisma.user.findUnique({ where: { userId } });
    if (exists) {
      return res.status(400).json({ success: false, error: 'Validation failed', details: { userId: 'User ID already exists' } });
    }

    // CRITICAL: Hash the password
    const hashedPassword = bcrypt.hashSync(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        userId,           // This is the login username
        role,
        password: hashedPassword,  // MUST be hashed
        email: email || null,
        phone: phone || null,
        createdBy: req.user.id
      }
    });

    // Return user without password
    const { password: _, ...safeUser } = user;
    return res.json({ success: true, message: 'Created successfully', data: { user: safeUser } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function getUser(req, res) {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) return res.status(404).json({ success: false, error: 'Not found' });
    return res.json({ success: true, data: { user } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function updateUser(req, res) {
  try {
    const { name, email, phone, role } = req.body;
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { name, email, phone, role }
    });
    return res.json({ success: true, message: 'Updated successfully', data: { user } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function toggleStatus(req, res) {
  try {
    const { isActive } = req.body;
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: !!isActive }
    });
    return res.json({ success: true, message: 'Updated successfully', data: { user } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function resetPassword(req, res) {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, error: 'Validation failed' });
    }
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { password: bcrypt.hashSync(newPassword, 12) }
    });
    return res.json({ success: true, message: 'Password reset', data: { userId: user.id } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function deleteUser(req, res) {
  try {
    const { id } = req.params;
    
    // Prevent deleting yourself
    if (id === req.user.id) {
      return res.status(400).json({ success: false, error: 'You cannot delete your own account' });
    }

    // Check user exists
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });

    // Cannot delete super admin
    if (user.role === 'SUPER_ADMIN') {
      return res.status(400).json({ success: false, error: 'Cannot delete Super Admin account' });
    }

    await prisma.user.delete({ where: { id } });
    return res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    console.error('Delete user error:', err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = { listUsers, createUser, getUser, updateUser, toggleStatus, resetPassword, deleteUser };
