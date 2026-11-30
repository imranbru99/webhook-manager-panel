'use strict';
const bcrypt = require('bcryptjs');
const { db, persist, nextId } = require('../db');

function ensureAdmin() {
  const email = process.env.ADMIN_EMAIL || 'admin@example.com';
  const password = process.env.ADMIN_PASSWORD || 'password';
  const data = db();
  if (data.users.some((u) => u.email === email)) return;
  data.users.push({
    id: nextId('users'),
    email,
    name: 'Administrator',
    password_hash: bcrypt.hashSync(password, 10),
    role: 'admin',
    totp_enabled: 0,
    created_at: new Date().toISOString(),
  });
  persist();
  console.log(`[auth] seeded admin ${email}`);
}

function findByEmail(email) {
  return db().users.find((u) => u.email === email) || null;
}

function verifyUser(email, password) {
  const user = findByEmail(email);
  if (!user) return null;
  if (!bcrypt.compareSync(password, user.password_hash)) return null;
  return user;
}

module.exports = { ensureAdmin, findByEmail, verifyUser };
