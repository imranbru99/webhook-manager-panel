'use strict';
const express = require('express');
const { authRequired, requireRole } = require('../middleware/auth');
const { snapshot } = require('../services/hardware');
const adapters = require('../services/adapters');
const { audit, listAudit } = require('../services/audit');
const { db, persist, nextId } = require('../db');

const router = express.Router();
const PRIMARY = ["overview", "api", "webhooks", "logs", "audit", "updates"];
const ALL = ["overview", "servers", "monitoring", "processes", "services", "firewall", "fail2ban", "ssl", "domains", "dns", "email", "databases", "redis", "backups", "files", "ftp", "ssh", "cron", "queues", "nginx", "apache", "php", "nodejs", "python", "vhosts", "cache", "cdn", "loadbalancer", "cluster", "users", "clients", "billing", "packages", "tickets", "knowledge", "api", "webhooks", "logs", "security", "malware", "updates", "apps", "docker", "kubernetes", "quotas"];

function queueJob(moduleName, payload) {
  const data = db();
  const id = nextId('jobs');
  data.jobs.push({
    id,
    module: moduleName,
    payload: JSON.stringify(payload || {}),
    status: 'queued',
    result: null,
    created_at: new Date().toISOString(),
  });
  persist();
  return id;
}

router.get('/modules', authRequired, (_req, res) => {
  res.json({
    ok: true,
    panel: process.env.PANEL_NAME,
    primary: PRIMARY,
    modules: ALL.map((id) => ({
      id,
      enabled: true,
      primary: PRIMARY.includes(id),
    })),
  });
});

router.get('/overview', authRequired, async (_req, res) => {
  const metrics = await snapshot();
  const data = db();
  const tickets = data.tickets.filter((t) => t.status === 'open').length;
  const servers = data.servers.length;
  const invoices = data.invoices.filter((i) => i.status !== 'paid').length;
  res.json({
    ok: true,
    brand: process.env.APP_NAME,
    panel: process.env.PANEL_NAME,
    privileged: adapters.privileged,
    platform: adapters.platform(),
    hostname: adapters.hostname(),
    metrics,
    counters: { openTickets: tickets, servers, unpaidInvoices: invoices },
    primaryModules: PRIMARY,
  });
});

router.get('/metrics', authRequired, async (_req, res) => {
  res.json({ ok: true, data: await snapshot() });
});

router.get('/processes', authRequired, async (_req, res) => {
  const data = await snapshot();
  res.json({ ok: true, processes: data.topProcesses });
});

router.get('/services', authRequired, async (_req, res) => {
  res.json(await adapters.listServices());
});

router.get('/firewall', authRequired, async (_req, res) => {
  res.json(await adapters.firewallStatus());
});

router.get('/docker', authRequired, async (_req, res) => {
  res.json(await adapters.dockerInfo());
});

router.get('/ssl', authRequired, async (_req, res) => {
  res.json(await adapters.certbotCertificates());
});

router.get('/fail2ban', authRequired, async (_req, res) => {
  res.json(await adapters.fail2banStatus());
});

router.get('/disk', authRequired, async (_req, res) => {
  res.json(await adapters.diskUsage(process.platform === 'win32' ? 'C:\\' : '/'));
});

router.get('/files', authRequired, (req, res) => {
  const target = String(req.query.path || process.cwd());
  res.json(adapters.listDirectory(target));
});

router.get('/logs/tail', authRequired, (req, res) => {
  const file = String(req.query.file || (process.platform === 'win32' ? process.env.SystemRoot + '\\WindowsUpdate.log' : '/var/log/syslog'));
  res.json(adapters.readLogTail(file, Number(req.query.lines || 200)));
});

router.get('/audit', authRequired, (_req, res) => {
  res.json({ ok: true, rows: listAudit(200) });
});

router.get('/servers', authRequired, (_req, res) => {
  res.json({ ok: true, rows: db().servers.slice().reverse() });
});

router.post('/servers', authRequired, requireRole('admin', 'operator'), (req, res) => {
  const { name, host, ssh_user, ssh_port } = req.body || {};
  const data = db();
  const id = nextId('servers');
  data.servers.push({
    id,
    name: name || host,
    host,
    ssh_user: ssh_user || 'root',
    ssh_port: Number(ssh_port || 22),
    tags: '[]',
    status: 'unknown',
    created_at: new Date().toISOString(),
  });
  persist();
  audit(req.user.email, 'servers', 'create', host, req.ip);
  res.json({ ok: true, id });
});

router.get('/tickets', authRequired, (_req, res) => {
  res.json({ ok: true, rows: db().tickets.slice().reverse() });
});

router.post('/tickets', authRequired, (req, res) => {
  const { subject, body, client_email, priority } = req.body || {};
  const data = db();
  const id = nextId('tickets');
  data.tickets.push({
    id,
    subject: subject || 'New ticket',
    status: 'open',
    priority: priority || 'normal',
    client_email: client_email || '',
    body: body || '',
    created_at: new Date().toISOString(),
  });
  persist();
  audit(req.user.email, 'tickets', 'create', subject || '', req.ip);
  res.json({ ok: true, id });
});

router.get('/invoices', authRequired, (_req, res) => {
  res.json({ ok: true, rows: db().invoices.slice().reverse() });
});

router.post('/invoices', authRequired, requireRole('admin', 'operator'), (req, res) => {
  const { client_name, amount, currency, status } = req.body || {};
  const data = db();
  const id = nextId('invoices');
  data.invoices.push({
    id,
    client_name: client_name || 'Client',
    amount: Number(amount || 0),
    currency: currency || 'USD',
    status: status || 'draft',
    created_at: new Date().toISOString(),
  });
  persist();
  audit(req.user.email, 'billing', 'create_invoice', String(amount || 0), req.ip);
  res.json({ ok: true, id });
});

router.post('/actions/:module', authRequired, requireRole('admin', 'operator'), async (req, res) => {
  const moduleName = req.params.module;
  const action = (req.body && req.body.action) || 'run';
  let result = { ok: false, error: 'Unknown module action' };

  if (moduleName === 'nginx' && action === 'test') result = await adapters.nginxTest();
  else if (moduleName === 'apache' && action === 'test') result = await adapters.apacheTest();
  else if (moduleName === 'firewall' && action === 'status') result = await adapters.firewallStatus();
  else if (moduleName === 'docker' && action === 'info') result = await adapters.dockerInfo();
  else if (moduleName === 'ssl' && action === 'list') result = await adapters.certbotCertificates();
  else if (moduleName === 'fail2ban' && action === 'status') result = await adapters.fail2banStatus();
  else if (moduleName === 'disk' && action === 'usage') result = await adapters.diskUsage(req.body.path || (process.platform === 'win32' ? 'C:\\' : '/'));
  else if (moduleName === 'services' && action === 'list') result = await adapters.listServices();
  else if (moduleName === 'backups' && action === 'queue') {
    result = { ok: true, jobId: queueJob('backups', req.body || {}) };
  } else if (moduleName === 'apps' && action === 'install') {
    result = { ok: true, jobId: queueJob('apps', req.body || {}), note: 'Install job queued for worker/agent' };
  } else {
    result = { ok: true, jobId: queueJob(moduleName, req.body || {}), queued: true };
  }

  audit(req.user.email, moduleName, action, JSON.stringify(result).slice(0, 500), req.ip);
  res.json(result);
});

module.exports = router;
