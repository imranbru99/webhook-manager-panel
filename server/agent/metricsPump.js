'use strict';
const { snapshot } = require('../services/hardware');

function startMetricsPump(wss) {
  const interval = Number(process.env.METRICS_INTERVAL_MS || 3000);
  setInterval(async () => {
    try {
      const data = await snapshot();
      const msg = JSON.stringify({ type: 'metrics', data });
      for (const client of wss.clients) {
        if (client.readyState === 1) client.send(msg);
      }
    } catch (err) {
      const msg = JSON.stringify({ type: 'error', error: err.message });
      for (const client of wss.clients) {
        if (client.readyState === 1) client.send(msg);
      }
    }
  }, interval);

  wss.on('connection', (socket) => {
    socket.send(JSON.stringify({ type: 'hello', panel: process.env.PANEL_NAME || 'Live Panel' }));
  });
}

module.exports = { startMetricsPump };
