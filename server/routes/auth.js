'use strict';
const express = require('express');
const jwt = require('jsonwebtoken');
const { verifyUser } = require('../services/users');
const { audit } = require('../services/audit');

const router = express.Router();

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = verifyUser(String(email || ''), String(password || ''));
  if (!user) return res.status(401).json({ ok: false, error: 'Invalid credentials' });
  const token = jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'dev-secret',
    { expiresIn: '12h' }
  );
  audit(user.email, 'auth', 'login', 'success', req.ip);
  res.cookie('panel_token', token, { httpOnly: true, sameSite: 'lax' });
  res.json({ ok: true, token, user: { email: user.email, role: user.role, name: user.name } });
});

router.post('/logout', (req, res) => {
  res.clearCookie('panel_token');
  res.json({ ok: true });
});

module.exports = router;
