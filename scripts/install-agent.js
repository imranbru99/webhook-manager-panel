'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

if (process.platform !== 'linux') {
  console.log('Systemd installer is Linux-only. On Windows use nssm or Task Scheduler to run: npm start');
  process.exit(0);
}

const root = path.resolve(__dirname, '..');
const unit = `[Unit]
Description=WebhookCobalt Node Live Panel
After=network.target

[Service]
Type=simple
WorkingDirectory=${root}
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=5
Environment=NODE_ENV=production
EnvironmentFile=${root}/.env

[Install]
WantedBy=multi-user.target
`;

const dest = `/etc/systemd/system/webhook-manager-panel.service`;
fs.writeFileSync('/tmp/webhook-manager-panel.service', unit);
execSync(`sudo cp /tmp/webhook-manager-panel.service ${dest}`);
execSync('sudo systemctl daemon-reload');
execSync(`sudo systemctl enable --now webhook-manager-panel.service`);
console.log('Installed systemd unit:', dest);
