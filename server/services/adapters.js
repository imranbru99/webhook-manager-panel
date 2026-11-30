'use strict';
const { execFile } = require('child_process');
const { promisify } = require('util');
const fs = require('fs');
const os = require('os');
const path = require('path');
const execFileAsync = promisify(execFile);

const privileged = String(process.env.ALLOW_PRIVILEGED || 'false').toLowerCase() === 'true';

async function run(cmd, args = [], opts = {}) {
  if (!privileged && opts.needsPriv) {
    return { ok: false, error: 'Privileged mode disabled. Set ALLOW_PRIVILEGED=true on a trusted host.' };
  }
  try {
    const { stdout, stderr } = await execFileAsync(cmd, args, {
      timeout: opts.timeout || 20000,
      maxBuffer: 2 * 1024 * 1024,
      windowsHide: true,
      env: process.env,
    });
    return { ok: true, stdout: String(stdout || ''), stderr: String(stderr || '') };
  } catch (err) {
    return {
      ok: false,
      error: err.message,
      stdout: err.stdout ? String(err.stdout) : '',
      stderr: err.stderr ? String(err.stderr) : '',
      code: err.code,
    };
  }
}

function platform() {
  return process.platform;
}

async function listServices() {
  if (platform() === 'linux') {
    const r = await run('systemctl', ['list-units', '--type=service', '--no-pager', '--plain']);
    if (!r.ok) return r;
    const lines = r.stdout.split('\n').slice(0, 80).filter(Boolean);
    return { ok: true, services: lines };
  }
  if (platform() === 'win32') {
    const r = await run('powershell', ['-NoProfile', '-Command', 'Get-Service | Select-Object -First 80 Name,Status | ConvertTo-Json']);
    return r.ok ? { ok: true, services: r.stdout } : r;
  }
  return { ok: true, services: ['service listing not implemented for ' + platform()] };
}

async function firewallStatus() {
  if (platform() === 'linux') {
    let r = await run('ufw', ['status'], { needsPriv: true });
    if (r.ok) return { ok: true, tool: 'ufw', output: r.stdout };
    r = await run('firewall-cmd', ['--state'], { needsPriv: true });
    if (r.ok) return { ok: true, tool: 'firewalld', output: r.stdout };
    r = await run('iptables', ['-S'], { needsPriv: true });
    return r.ok ? { ok: true, tool: 'iptables', output: r.stdout } : r;
  }
  if (platform() === 'win32') {
    return run('netsh', ['advfirewall', 'show', 'allprofiles'], { needsPriv: true });
  }
  return { ok: false, error: 'Unsupported platform' };
}

async function nginxTest() {
  return run('nginx', ['-t'], { needsPriv: true });
}

async function apacheTest() {
  let r = await run('apachectl', ['configtest'], { needsPriv: true });
  if (r.ok) return r;
  return run('httpd', ['-t'], { needsPriv: true });
}

async function dockerInfo() {
  try {
    const Docker = require('dockerode');
    const docker = new Docker({ socketPath: process.env.DOCKER_SOCKET || '/var/run/docker.sock' });
    const info = await docker.info();
    const containers = await docker.listContainers({ all: true });
    return { ok: true, info, containers };
  } catch (err) {
    const r = await run('docker', ['ps', '-a']);
    return r.ok ? { ok: true, raw: r.stdout } : { ok: false, error: err.message };
  }
}

async function diskUsage(target = '/') {
  if (platform() === 'win32') {
    return run('powershell', ['-NoProfile', '-Command', 'Get-PSDrive -PSProvider FileSystem | ConvertTo-Json']);
  }
  return run('df', ['-h', target]);
}

async function certbotCertificates() {
  return run('certbot', ['certificates'], { needsPriv: true });
}

async function fail2banStatus() {
  return run('fail2ban-client', ['status'], { needsPriv: true });
}

function readLogTail(filePath, lines = 200) {
  try {
    if (!fs.existsSync(filePath)) return { ok: false, error: 'File not found: ' + filePath };
    const data = fs.readFileSync(filePath, 'utf8');
    const arr = data.split(/\r?\n/);
    return { ok: true, lines: arr.slice(Math.max(0, arr.length - lines)) };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function listDirectory(dirPath) {
  try {
    const resolved = path.resolve(dirPath);
    const entries = fs.readdirSync(resolved, { withFileTypes: true }).map((e) => ({
      name: e.name,
      type: e.isDirectory() ? 'dir' : 'file',
    }));
    return { ok: true, path: resolved, entries };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

module.exports = {
  run,
  privileged,
  platform,
  listServices,
  firewallStatus,
  nginxTest,
  apacheTest,
  dockerInfo,
  diskUsage,
  certbotCertificates,
  fail2banStatus,
  readLogTail,
  listDirectory,
  hostname: () => os.hostname(),
};
