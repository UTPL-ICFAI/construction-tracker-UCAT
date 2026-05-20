const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { prisma } = require('../utils/prismaClient');

function signAccessToken(user) {
  return jwt.sign({ id: user.id, role: user.role, name: user.name }, process.env.JWT_SECRET, { expiresIn: '15m' });
}

function signRefreshToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
}

async function login(req, res) {
  try {
    const { userId, password } = req.body;
    if (!userId || !password) {
      return res.status(400).json({ success: false, error: 'User ID and password are required' });
    }

    // Find user by userId field (the login username string)
    const user = await prisma.user.findUnique({ where: { userId: userId.trim() } });
    
    // IMPORTANT: Do not reveal if user exists or not — just say unauthorized
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
    
    if (!user.isActive) {
      return res.status(401).json({ success: false, error: 'Account is deactivated. Contact Super Admin.' });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const token = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    return res.json({
      success: true,
      data: {
        token,
        refreshToken,
        user: { id: user.id, name: user.name, role: user.role, userId: user.userId }
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function refresh(req, res) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ success: false, error: 'Validation failed' });

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user || !user.isActive) return res.status(401).json({ success: false, error: 'Unauthorized' });

    const token = signAccessToken(user);
    return res.json({ success: true, data: { token } });
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
}

async function me(req, res) {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ success: false, error: 'Not found' });
    return res.json({ success: true, data: { user: { id: user.id, name: user.name, role: user.role, userId: user.userId } } });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

function logout(req, res) {
  return res.json({ success: true, message: 'Logged out' });
}

module.exports = { login, refresh, me, logout };
