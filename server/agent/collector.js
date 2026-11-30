'use strict';
require('dotenv').config();
const { snapshot } = require('../services/hardware');

async function loop() {
  const data = await snapshot();
  console.log(JSON.stringify({
    at: data.collectedAt,
    host: data.host.hostname,
    cpu: Number(data.cpu.load || 0).toFixed(2),
    mem: Number(data.memory.percent || 0).toFixed(2),
    disks: (data.disks || []).length,
    top: (data.topProcesses || []).slice(0, 3).map((p) => p.name),
  }));
}

console.log('[agent] collector started');
loop();
setInterval(loop, Number(process.env.METRICS_INTERVAL_MS || 5000));
