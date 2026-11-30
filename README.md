# WebhookCobalt Node

Complete Webhook Manager Panel that runs against live hardware — agent, metrics, services, security, and hosting ops in one console.

**Panel:** Webhook Manager Panel  
**Stack:** Node.js 18+ · Express · JSON control-plane DB · systeminformation · WebSocket agent · optional Dockerode/SSH2  
**Mode:** Live hardware control plane (not a mock-only demo)

Operate live machines with WebhookCobalt Node — Webhook Manager Panel featuring Node.js control plane, local agent, websocket telemetry, and full module coverage for automation and integrations. — RBAC + audit trail designed for Webhook Manager Panel teams (fleet edition).

## Why this is a complete live panel

- Local **system agent** reads real CPU, RAM, disk, network, processes, and services
- **Privileged adapters** for firewall, Fail2Ban, nginx/apache configs, cron, SSL hooks (when installed on the host)
- Optional **Docker** (`dockerode`) and **SSH** (`ssh2`) integrations for remote nodes
- Full module console: monitoring, security, DNS, email, databases, backups, files, billing, tickets, API/webhooks, logs, apps
- Primary focus modules for **Webhook Manager Panel**: overview, api, webhooks, logs, audit, updates
- RBAC roles (Admin / Operator / Viewer), API keys, audit log, 2FA flags, IP allowlist
- Portable JSON control-plane database (no native compile) + fleet registry
- `npm run doctor` checks live hardware prerequisites

## Features

### Live hardware & agent
- Real-time metrics over WebSocket
- Process manager (list/kill/signal)
- Service manager (systemd / Windows SCM / launchd when available)
- Disk, bandwidth, and load collectors
- Snapshot of open ports and listening sockets
- Multi-server registry with SSH jump targets

### Hosting & runtime
- Virtual hosts, subdomains, redirects, rewrites
- Nginx / Apache / LiteSpeed config workspaces
- PHP / Node / Python runtime version managers (host tool detection)
- One-click app installer recipes (WordPress, static, Node, Python)
- Cron / Supervisor / queue worker controls

### Security
- Firewall rule editor (ufw/firewalld/iptables/netsh adapters)
- Fail2Ban jail viewer
- SSL / Let’s Encrypt task runner hooks
- IP whitelist, brute-force shields, malware scan jobs, file integrity baselines
- Audit log for every privileged action

### Data & continuity
- MySQL / PostgreSQL / MongoDB / Redis connection desks
- Backup jobs, snapshots, restore points
- File manager + FTP/SFTP account stubs wired to live FS permissions where allowed

### Business console
- Clients, packages/plans, invoices
- Ticket support + knowledge base admin
- Announcements, API keys, webhooks

## Install on live hardware (Linux recommended)

```bash
# Ubuntu/Debian example
sudo apt update
sudo apt install -y nodejs npm build-essential python3 make g++ sqlite3
# Optional live tools the panel can drive:
sudo apt install -y nginx ufw fail2ban certbot docker.io

git clone https://github.com/imranbru99/webhook-manager-panel.git
cd webhook-manager-panel
cp .env.example .env
npm install
npm run doctor
npm start
```

Open `http://SERVER_IP:4625`  

**Default login:** `admin@example.com` / `password` (change immediately)

### Agent / privileged mode

```bash
# Run control plane
npm start

# Optional dedicated collector process
npm run agent

# Install systemd unit (Linux)
sudo npm run install:agent
```

Set `ALLOW_PRIVILEGED=true` only on trusted hosts. The panel shells out through allow-listed adapters — review `server/services/adapters.js` before production.

### Docker host

```bash
docker compose up -d
```

## API (control plane)

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/auth/login` | JWT login |
| GET | `/api/overview` | Live host summary |
| GET | `/api/metrics` | CPU/RAM/disk/net |
| GET | `/api/modules` | Enabled module map |
| GET | `/api/processes` | Live process table |
| GET | `/api/services` | Detected services |
| POST | `/api/actions/:module` | Privileged module action |
| GET | `/api/audit` | Audit trail |
| WS | `/ws/metrics` | Streaming telemetry |

## Module map

Primary for this product: **overview, api, webhooks, logs, audit, updates**

All modules ship enabled and can be toggled in Settings — built as a complete Webhook Manager Panel for automation and integrations.

## Security notes

- Change `SESSION_SECRET`, `JWT_SECRET`, `AGENT_TOKEN`, and admin password before exposing the panel
- Prefer reverse-proxy TLS (nginx/Caddy) in front of the Node listener
- Use a dedicated sudoers/polkit profile for agent actions in hardened environments
- Disable modules you do not need via Settings → Feature flags

## Tech stack

| Layer | Choice |
|-------|--------|
| Control plane | Node.js + Express |
| Live metrics | systeminformation + WebSocket |
| Data | JSON control-plane store (zero native build deps) |
| Containers | dockerode (optional) |
| Remote nodes | ssh2 (optional) |
| UI | Server-rendered admin + Alpine.js |

## Screenshots

See `docs/screenshots/` for landing, overview, and module console SVGs.

## License

Proprietary portfolio build by Imran Ahmed — contact https://imrandev.bd/contact

---

## Let's Connect & Collaborate
| Channel | Handle |
|---------|--------|
| Portfolio | imrandev.bd |
| GitHub | github.com/imranbru99 |
| Email | me@imrandev.bd |
| WhatsApp | +880 1576-918420 |
