const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const db = require('../models/database');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const client = db.prepare('SELECT name, slug FROM clients WHERE id = ?').get(user.client_id);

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
});

router.post('/register', (req, res) => {
  const { email, password, clientSlug, role } = req.body;

  if (!email || !password || !clientSlug) {
    return res.status(400).json({ error: 'Email, password, and client slug are required' });
  }

  const client = db.prepare('SELECT * FROM clients WHERE slug = ?').get(clientSlug);
  if (!client) {
    return res.status(400).json({ error: 'Invalid client' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const userRole = role === 'admin' ? 'admin' : 'sales_rep';

  const result = db
    .prepare('INSERT INTO users (client_id, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(client.id, email, passwordHash, userRole);

  const token = jwt.sign({ userId: result.lastInsertRowid }, config.JWT_SECRET, {
    expiresIn: '24h',
  });

  res.status(201).json({
    token,
    user: {
      id: result.lastInsertRowid,
      email,
      role: userRole,
      clientId: client.id,
      clientName: client.name,
      clientSlug: client.slug,
    },
  });
});

router.get('/me', auth, (req, res) => {
  const client = db.prepare('SELECT name, slug FROM clients WHERE id = ?').get(req.user.client_id);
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
