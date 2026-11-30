'use strict';
const si = require('systeminformation');
const os = require('os');

async function snapshot() {
  const [cpu, mem, load, disk, net, currentLoad, processes, time, osInfo] = await Promise.all([
    si.cpu(),
    si.mem(),
    si.currentLoad(),
    si.fsSize(),
    si.networkStats(),
    si.currentLoad(),
    si.processes(),
    si.time(),
    si.osInfo(),
  ]);
  return {
    collectedAt: new Date().toISOString(),
    host: {
      hostname: os.hostname(),
      platform: os.platform(),
      release: os.release(),
      arch: os.arch(),
      uptime: os.uptime(),
      os: osInfo,
    },
    cpu: {
      manufacturer: cpu.manufacturer,
      brand: cpu.brand,
      cores: cpu.cores,
      physicalCores: cpu.physicalCores,
      speed: cpu.speed,
      load: currentLoad.currentLoad,
      loadUser: currentLoad.currentLoadUser,
      loadSystem: currentLoad.currentLoadSystem,
    },
    memory: {
      total: mem.total,
      free: mem.free,
      used: mem.used,
      active: mem.active,
      available: mem.available,
      percent: mem.total ? (mem.used / mem.total) * 100 : 0,
    },
    load,
    disks: disk,
    network: net,
    topProcesses: (processes.list || [])
      .sort((a, b) => (b.cpu || 0) - (a.cpu || 0))
      .slice(0, 25)
      .map((p) => ({
        pid: p.pid,
        name: p.name,
        cpu: p.cpu,
        mem: p.mem,
        user: p.user,
        command: p.command,
      })),
    time,
  };
}

module.exports = { snapshot };
