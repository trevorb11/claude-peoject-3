const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const db = require('../models/database');
const { auth, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const client = db.prepare('SELECT name, slug FROM clients WHERE id = ?').get(user.client_id);
    if (!client) {
      return res.status(500).json({ error: 'User account is misconfigured' });
    }

    const token = jwt.sign({ userId: user.id }, config.JWT_SECRET, { expiresIn: '24h' });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        clientId: user.client_id,
        clientName: client.name,
        clientSlug: client.slug,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin-only: create new users for the same client
router.post('/register', auth, adminOnly, async (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  const userRole = role === 'admin' ? 'admin' : 'sales_rep';

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    const result = db
      .prepare('INSERT INTO users (client_id, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(req.user.client_id, email, passwordHash, userRole);

    const client = db.prepare('SELECT name, slug FROM clients WHERE id = ?').get(req.user.client_id);

    res.status(201).json({
      user: {
        id: result.lastInsertRowid,
        email,
        role: userRole,
        clientId: req.user.client_id,
        clientName: client.name,
        clientSlug: client.slug,
      },
    });
  } catch (err) {
    if (err.message?.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/me', auth, (req, res) => {
  const client = db.prepare('SELECT name, slug FROM clients WHERE id = ?').get(req.user.client_id);
  if (!client) {
    return res.status(500).json({ error: 'User account is misconfigured' });
  }
  res.json({
    id: req.user.id,
    email: req.user.email,
    role: req.user.role,
    clientId: req.user.client_id,
    clientName: client.name,
    clientSlug: client.slug,
  });
});

module.exports = router;
