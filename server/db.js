'use strict';
const fs = require('fs');
const path = require('path');

const dataDir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(path.join(dataDir, 'uploads'), { recursive: true });
fs.mkdirSync(path.join(dataDir, 'backups'), { recursive: true });

const dbPath = path.join(dataDir, 'panel-db.json');

function blank() {
  return {
    users: [],
    servers: [],
    audit_log: [],
    api_keys: [],
    tickets: [],
    invoices: [],
    settings: {},
    jobs: [],
    seq: { users: 1, servers: 1, audit_log: 1, api_keys: 1, tickets: 1, invoices: 1, jobs: 1 },
  };
}

function load() {
  if (!fs.existsSync(dbPath)) {
    const data = blank();
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
    return data;
  }
  return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
}

function save(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

const state = { data: null };

function initDb() {
  state.data = load();
}

function db() {
  if (!state.data) initDb();
  return state.data;
}

function persist() {
  save(state.data);
}

function nextId(table) {
  const id = state.data.seq[table] || 1;
  state.data.seq[table] = id + 1;
  return id;
}

module.exports = { db, initDb, dataDir, persist, nextId, dbPath };
