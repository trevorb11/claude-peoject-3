const express = require('express');
const { auth, adminOnly } = require('../middleware/auth');
const db = require('../models/database');

const router = express.Router();

// Get current client info
router.get('/me', auth, (req, res) => {
  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.user.client_id);
  if (!client) {
    return res.status(404).json({ error: 'Client not found' });
  }

  const docStats = db
    .prepare(
      `SELECT
         COUNT(*) as total_documents,
         SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_documents,
         SUM(CASE WHEN is_active = 1 THEN token_estimate ELSE 0 END) as total_active_tokens
       FROM documents WHERE client_id = ?`
    )
    .get(req.user.client_id);

  res.json({
    id: client.id,
    name: client.name,
    slug: client.slug,
    lastCacheBuiltAt: client.last_cache_built_at,
    documents: docStats,
  });
});

module.exports = router;
