const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('./db');
const { authenticateToken, requireRole, JWT_SECRET } = require('./middleware/auth');

// Load environment variables if available
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(express.json());
app.use(cookieParser());

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Helpers
function generateToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

function setTokenCookie(res, token) {
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  });
}

// ================= AUTHENTICATION ENDPOINTS =================

// Register a new user
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  try {
    const existingUser = await db.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email is already registered.' });
    }

    // Determine role - default is 'user'. First registered user becomes 'admin' if DB is clean.
    // However, our db.js seeds an admin already.
    const user = await db.createUser({
      name,
      email,
      password,
      role: 'user'
    });

    // Auto-login after registration
    const token = generateToken(user);
    setTokenCookie(res, token);

    res.status(201).json({
      message: 'Registration successful!',
      user
    });
  } catch (error) {
    console.error('Registration Error:', error);
    res.status(500).json({ error: 'Internal server error during registration.' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const user = await db.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = generateToken(user);
    setTokenCookie(res, token);

    const { password: _, ...safeUser } = user;
    res.json({
      message: 'Login successful!',
      user: safeUser
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out successfully.' });
});

// Check current user session status
app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

// ================= ADMINISTRATOR ENDPOINTS =================

// Get all users
app.get('/api/admin/users', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const users = await db.getUsers();
    // Map to remove passwords
    const safeUsers = users.map(({ password, ...userWithoutPassword }) => userWithoutPassword);
    res.json({ users: safeUsers });
  } catch (error) {
    console.error('Admin Fetch Users Error:', error);
    res.status(500).json({ error: 'Failed to retrieve users.' });
  }
});

// Edit user role
app.put('/api/admin/users/:id/role', authenticateToken, requireRole('admin'), async (req, res) => {
  const { role } = req.body;
  const { id } = req.params;

  if (!role || !['user', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role. Must be "user" or "admin".' });
  }

  try {
    const updatedUser = await db.updateUser(id, { role });
    res.json({
      message: 'User role updated successfully.',
      user: updatedUser
    });
  } catch (error) {
    console.error('Admin Update Role Error:', error);
    res.status(400).json({ error: error.message || 'Failed to update user role.' });
  }
});

// Delete user
app.delete('/api/admin/users/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  const { id } = req.params;

  if (req.user.id === id) {
    return res.status(400).json({ error: 'You cannot delete your own account.' });
  }

  try {
    const success = await db.deleteUser(id);
    if (!success) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ message: 'User deleted successfully.' });
  } catch (error) {
    console.error('Admin Delete User Error:', error);
    res.status(400).json({ error: error.message || 'Failed to delete user.' });
  }
});

// Wildcard fallback to serve the index.html SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
