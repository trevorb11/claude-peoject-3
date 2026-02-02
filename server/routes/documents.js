const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const { auth, adminOnly } = require('../middleware/auth');
const { parseDocument } = require('../services/documentParser');
const db = require('../models/database');
const config = require('../config/env');

const router = express.Router();

// Ensure uploads dir exists
const uploadDir = path.resolve(config.UPLOAD_DIR);
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    // Use a random ID to prevent path traversal from originalname
    const ext = path.extname(file.originalname).replace(/[^a-zA-Z0-9.]/g, '');
    const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    const allowed = [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/pdf',
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only .docx and .pdf files are allowed'));
    }
  },
});

// Handle multer errors
function handleUpload(req, res, next) {
  upload.single('document')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'File too large (max 50MB)' });
      }
      return res.status(400).json({ error: err.message });
    }
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    next();
  });
}

// Upload a document (admin only)
router.post('/upload', auth, adminOnly, handleUpload, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file provided. Send a .docx or .pdf file.' });
  }

  try {
    const parsed = await parseDocument(req.file.path);

    const result = db
      .prepare(
        `INSERT INTO documents (client_id, filename, original_path, extracted_text, character_count, token_estimate, uploaded_by, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
      )
      .run(
        req.user.client_id,
        req.file.originalname,
        req.file.path,
        parsed.text,
        parsed.characterCount,
        parsed.tokenEstimate,
        req.user.id
      );

    // Invalidate prompt cache
    db.prepare('UPDATE clients SET cached_prompt_hash = NULL WHERE id = ?').run(
      req.user.client_id
    );

    res.json({
      id: result.lastInsertRowid,
      filename: req.file.originalname,
      characterCount: parsed.characterCount,
      tokenEstimate: parsed.tokenEstimate,
      message: 'Document uploaded and parsed successfully. Battle card context will update on next query.',
    });
  } catch (error) {
    // Clean up the uploaded file on parse failure
    if (req.file?.path && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch { /* ignore */ }
    }
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message || 'Failed to process document' });
  }
});

// List documents for the current client
router.get('/', auth, (req, res) => {
  const documents = db
    .prepare(
      `SELECT id, filename, character_count, token_estimate, is_active, uploaded_at
       FROM documents WHERE client_id = ? ORDER BY uploaded_at DESC`
    )
    .all(req.user.client_id);

  res.json(documents);
});

// Toggle active/inactive (admin only)
router.patch('/:id/toggle', auth, adminOnly, (req, res) => {
  const doc = db
    .prepare('SELECT * FROM documents WHERE id = ? AND client_id = ?')
    .get(req.params.id, req.user.client_id);

  if (!doc) {
    return res.status(404).json({ error: 'Document not found' });
  }

  const newActive = doc.is_active ? 0 : 1;
  db.prepare('UPDATE documents SET is_active = ? WHERE id = ?').run(newActive, doc.id);

  // Invalidate prompt cache
  db.prepare('UPDATE clients SET cached_prompt_hash = NULL WHERE id = ?').run(
    req.user.client_id
  );

  res.json({ id: doc.id, is_active: !!newActive });
});

// Delete a document (admin only)
router.delete('/:id', auth, adminOnly, (req, res) => {
  const doc = db
    .prepare('SELECT * FROM documents WHERE id = ? AND client_id = ?')
    .get(req.params.id, req.user.client_id);

  if (!doc) {
    return res.status(404).json({ error: 'Document not found' });
  }

  db.prepare('DELETE FROM documents WHERE id = ?').run(doc.id);

  // Clean up file
  if (doc.original_path && fs.existsSync(doc.original_path)) {
    try { fs.unlinkSync(doc.original_path); } catch { /* ignore */ }
  }

  // Invalidate prompt cache
  db.prepare('UPDATE clients SET cached_prompt_hash = NULL WHERE id = ?').run(
    req.user.client_id
  );

  res.json({ message: 'Document deleted' });
});

module.exports = router;
