'use strict';
const express = require('express');
const { db } = require('../db');
const { ok, fail } = require('../utils/helpers');
const { requireAuth } = require('../middleware/auth');

const rateLimit = require('express-rate-limit');

const router = express.Router();

// Public form: throttle automated submissions per client address.
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many messages from this address. Please try again later.' }
});

const LIMITS = { name: 120, email: 254, phone: 40, company: 160, service: 120, subject: 200, message: 5000 };

/* Accepts only plain strings and enforces length caps. Non-string values (objects,
   arrays) are rejected instead of being coerced to "[object Object]". */
function readFields(b) {
  const out = {};
  const errs = [];
  for (const [key, max] of Object.entries(LIMITS)) {
    const raw = b[key];
    if (raw == null) { out[key] = ''; continue; }
    if (typeof raw !== 'string') { errs.push(`${key} must be text.`); continue; }
    const value = raw.trim();
    if (value.length > max) errs.push(`${key} must be ${max} characters or fewer.`);
    out[key] = value;
  }
  return { out, errs };
}

function validateMessage(b, fields) {
  const errs = [...fields.errs];
  if (!fields.out.name) errs.push('Name is required.');
  if (!fields.out.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.out.email)) errs.push('A valid email is required.');
  return errs;
}

// POST /api/contact  (public) — save a contact-form submission
router.post('/', contactLimiter, (req, res) => {
  const b = req.body || {};
  const fields = readFields(b);
  const errs = validateMessage(b, fields);
  if (errs.length) return fail(res, 'Please fix the highlighted fields.', 400, errs);

  const f = fields.out;
  const info = db.prepare(`
    INSERT INTO contact_messages (name, email, phone, company, service, subject, message, status)
    VALUES (?,?,?,?,?,?,?, 'new')
  `).run(f.name, f.email, f.phone, f.company, f.service, f.subject, f.message);

  // Optional email notification (only if SMTP is configured).
  try { notifyEmail(f); } catch (e) { /* never block a successful save on email failure */ }

  ok(res, { id: info.lastInsertRowid, message: 'Thanks! Your message has been received.' }, 201);
});

function notifyEmail(b) {
  if (!process.env.SMTP_HOST || !process.env.MAIL_TO) return;
  // Kept intentionally dependency-free: if you want real mail, plug in nodemailer
  // here. The CMS still stores the message regardless.
}

// --- Admin ---

// GET /api/contact  (admin)
router.get('/', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM contact_messages ORDER BY id DESC').all();
  ok(res, rows);
});

// GET /api/contact/recent  (admin) — for dashboard
router.get('/recent', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 5').all();
  ok(res, rows);
});

// GET /api/contact/counts  (admin)
router.get('/counts', requireAuth, (req, res) => {
  const c = db.prepare("SELECT COUNT(*) c, SUM(CASE WHEN status='new' THEN 1 ELSE 0 END) new_count FROM contact_messages").get();
  ok(res, { total: c.c, new: c.new_count || 0 });
});

// PUT /api/contact/:id/status  (admin)
router.put('/:id/status', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM contact_messages WHERE id=?').get(id);
  if (!row) return fail(res, 'Message not found.', 404);
  const status = (req.body.status || 'new');
  const allowed = ['new', 'read', 'replied', 'archived'];
  if (!allowed.includes(status)) return fail(res, 'Invalid status. Use new/read/replied/archived.');
  db.prepare("UPDATE contact_messages SET status=?, updated_at=datetime('now') WHERE id=?").run(status, id);
  ok(res, db.prepare('SELECT * FROM contact_messages WHERE id=?').get(id));
});

// DELETE /api/contact/:id  (admin)
router.delete('/:id', requireAuth, (req, res) => {
  const info = db.prepare('DELETE FROM contact_messages WHERE id=?').run(Number(req.params.id));
  if (info.changes === 0) return fail(res, 'Message not found.', 404);
  ok(res, { deleted: true });
});

module.exports = router;
