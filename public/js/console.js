function panelConsole() {
  return {
    email: 'admin@example.com',
    password: 'password',
    token: localStorage.getItem('panel_token') || '',
    error: '',
    module: 'overview',
    modules: [],
    overview: {},
    live: {},
    output: 'Ready.',
    ws: null,
    boot() {
      if (this.token) this.afterAuth();
    },
    fmt(n) {
      const x = Number(n || 0);
      return Number.isFinite(x) ? x.toFixed(1) : '0.0';
    },
    async login() {
      this.error = '';
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: this.email, password: this.password }),
      });
      const data = await res.json();
      if (!data.ok) {
        this.error = data.error || 'Login failed';
        return;
      }
      this.token = data.token;
      localStorage.setItem('panel_token', this.token);
      this.afterAuth();
    },
    logout() {
      this.token = '';
      localStorage.removeItem('panel_token');
      if (this.ws) this.ws.close();
    },
    headers() {
      return { Authorization: 'Bearer ' + this.token, 'Content-Type': 'application/json' };
    },
    async afterAuth() {
      const mods = await fetch('/api/modules', { headers: this.headers() }).then((r) => r.json());
      this.modules = mods.modules || [];
      await this.refreshOverview();
      this.connectWs();
      this.selectModule(this.module);
    },
    async refreshOverview() {
      const data = await fetch('/api/overview', { headers: this.headers() }).then((r) => r.json());
      this.overview = data;
      this.live = data.metrics || {};
    },
    connectWs() {
      const proto = location.protocol === 'https:' ? 'wss' : 'ws';
      this.ws = new WebSocket(proto + '://' + location.host + '/ws/metrics');
      this.ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === 'metrics') this.live = msg.data;
        } catch {}
      };
    },
    async selectModule(id) {
      this.module = id;
      const map = {
        overview: '/api/overview',
        monitoring: '/api/metrics',
        processes: '/api/processes',
        services: '/api/services',
        firewall: '/api/firewall',
        docker: '/api/docker',
        ssl: '/api/ssl',
        fail2ban: '/api/fail2ban',
        disk: '/api/disk',
        files: '/api/files?path=.',
        logs: '/api/audit',
        audit: '/api/audit',
        servers: '/api/servers',
        tickets: '/api/tickets',
        billing: '/api/invoices',
      };
      const url = map[id] || '/api/modules';
      const data = await fetch(url, { headers: this.headers() }).then((r) => r.json());
      this.output = JSON.stringify(data, null, 2);
    },
    async runAction() {
      const data = await fetch('/api/actions/' + this.module, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify({ action: 'run' }),
      }).then((r) => r.json());
      this.output = JSON.stringify(data, null, 2);
    },
  };
}
