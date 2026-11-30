'use strict';
require('dotenv').config();
const si = require('systeminformation');
const adapters = require('../server/services/adapters');

async function main() {
  console.log('=== Live Panel Doctor ===');
  console.log('App:', process.env.APP_NAME);
  console.log('Panel:', process.env.PANEL_NAME);
  console.log('Platform:', adapters.platform(), adapters.hostname());
  console.log('Privileged:', adapters.privileged);
  const mem = await si.mem();
  const load = await si.currentLoad();
  console.log('CPU load %:', Number(load.currentLoad || 0).toFixed(2));
  console.log('Memory used %:', ((mem.used / mem.total) * 100).toFixed(2));
  for (const [name, fn] of [
    ['services', () => adapters.listServices()],
    ['firewall', () => adapters.firewallStatus()],
    ['docker', () => adapters.dockerInfo()],
  ]) {
    const r = await fn();
    console.log(name + ':', r.ok ? 'ok' : (r.error || 'fail'));
  }
  console.log('Doctor complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
