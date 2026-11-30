'use strict';
const { db, persist, nextId } = require('../db');

function audit(actor, moduleName, action, detail, ip) {
  const data = db();
  data.audit_log.push({
    id: nextId('audit_log'),
    actor: actor || 'system',
    module: moduleName || 'core',
    action: action || 'event',
    detail: detail || '',
    ip: ip || '',
    created_at: new Date().toISOString(),
  });
  if (data.audit_log.length > 5000) data.audit_log = data.audit_log.slice(-4000);
  persist();
}

function listAudit(limit = 100) {
  return db().audit_log.slice().reverse().slice(0, limit);
}

module.exports = { audit, listAudit };
