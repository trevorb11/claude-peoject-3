const express = require('express');
const { auth } = require('../middleware/auth');
const { buildSystemPrompt } = require('../services/promptBuilder');
const { streamBattleCard } = require('../services/anthropic');
const db = require('../models/database');

const router = express.Router();

// In-memory prompt cache per client
const systemPromptCache = new Map();

router.post('/query', auth, async (req, res) => {
  const { question, conversationHistory = [] } = req.body;
  const clientId = req.user.client_id;

  if (!question || question.trim().length === 0) {
    return res.status(400).json({ error: 'Question is required' });
  }

  try {
    // Check if we need to rebuild the system prompt
    const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
    let promptData = systemPromptCache.get(clientId);

    if (!promptData || promptData.hash !== client.cached_prompt_hash) {
      console.log(`Building system prompt for client ${clientId} (${client.name})`);
      promptData = buildSystemPrompt(clientId);

      db.prepare('UPDATE clients SET cached_prompt_hash = ?, last_cache_built_at = datetime(?) WHERE id = ?').run(
        promptData.hash,
        new Date().toISOString(),
        clientId
      );

      systemPromptCache.set(clientId, promptData);
    }

    if (promptData.documentCount === 0) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      res.write(
        `data: ${JSON.stringify({
          text: 'No research documents have been uploaded yet. Please ask your admin to upload competitive analysis reports before using the battle card assistant.',
        })}\n\n`
      );
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
      return;
    }

    const result = await streamBattleCard(
      clientId,
      promptData.prompt,
      question,
      conversationHistory,
      res
    );

    // Log to chat history
    if (result) {
      db.prepare(
        `INSERT INTO chat_history (client_id, user_id, question, response, cache_read_tokens, cache_creation_tokens, output_tokens)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(
        clientId,
        req.user.id,
        question,
        result.response,
        result.usage.cacheReadTokens,
        result.usage.cacheCreationTokens,
        result.usage.outputTokens
      );
    }
  } catch (error) {
    console.error('Chat query error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
});

// Get chat history for current user
router.get('/history', auth, (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const history = db
    .prepare(
      `SELECT id, question, response, created_at FROM chat_history
       WHERE client_id = ? AND user_id = ?
       ORDER BY created_at DESC LIMIT ?`
    )
    .all(req.user.client_id, req.user.id, limit);

  res.json(history);
});

// Get usage stats (admin only)
router.get('/stats', auth, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const stats = db
    .prepare(
      `SELECT
         COUNT(*) as total_queries,
         SUM(cache_read_tokens) as total_cache_read,
         SUM(cache_creation_tokens) as total_cache_creation,
         SUM(output_tokens) as total_output_tokens,
         COUNT(DISTINCT user_id) as active_users
       FROM chat_history
       WHERE client_id = ? AND created_at >= datetime('now', '-30 days')`
    )
    .get(req.user.client_id);

  const dailyStats = db
    .prepare(
      `SELECT
         date(created_at) as date,
         COUNT(*) as queries,
         COUNT(DISTINCT user_id) as users
       FROM chat_history
       WHERE client_id = ? AND created_at >= datetime('now', '-30 days')
       GROUP BY date(created_at)
       ORDER BY date DESC`
    )
    .all(req.user.client_id);

  res.json({ summary: stats, daily: dailyStats });
});

module.exports = router;
