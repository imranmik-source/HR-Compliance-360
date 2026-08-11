import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parsing middlewares
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // n8n Chat Webhook Proxy Route
  app.all(['/api/chat-proxy/:webhookId', '/api/chat-proxy/:webhookId/*'], async (req, res) => {
    const params = req.params as any;
    const webhookId = params.webhookId;
    const subPath = params[0] ? '/' + params[0] : '';
    const host = (req.query.host as string) || 'imranikn8n.app.n8n.cloud';
    
    // Construct target URL
    const targetUrl = `https://${host}/webhook/${webhookId}/chat${subPath}`;
    
    console.log(`[Chat Proxy] Forwarding ${req.method} request to: ${targetUrl}`);

    try {
      const headers = new Headers();
      // Copy headers from incoming request, excluding host, origin, and referer to prevent CORS/security blocks on the target n8n instance
      for (const [key, val] of Object.entries(req.headers)) {
        if (
          typeof val === 'string' &&
          !['host', 'origin', 'referer', 'content-length', 'connection', 'keep-alive'].includes(key.toLowerCase())
        ) {
          headers.set(key, val);
        }
      }
      
      // Ensure we set the correct content type
      if (req.method === 'POST') {
        headers.set('content-type', req.headers['content-type'] || 'application/json');
      }

      const fetchOptions: RequestInit = {
        method: req.method,
        headers: headers,
      };

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        // Forward JSON body or raw body if available
        fetchOptions.body = typeof req.body === 'object' ? JSON.stringify(req.body) : req.body;
      }

      const targetResponse = await fetch(targetUrl, fetchOptions);
      const contentType = targetResponse.headers.get('content-type') || '';
      
      // Copy response headers back, avoiding transfer encoding or content length compression mismatches
      targetResponse.headers.forEach((val, key) => {
        if (!['content-encoding', 'content-length', 'transfer-encoding'].includes(key.toLowerCase())) {
          res.setHeader(key, val);
        }
      });

      res.status(targetResponse.status);

      if (contentType.includes('application/json')) {
        const data = await targetResponse.json();
        res.json(data);
      } else {
        const text = await targetResponse.text();
        res.send(text);
      }
    } catch (error: any) {
      console.error(`[Chat Proxy] Error forwarding request to n8n:`, error);
      res.status(500).json({ error: 'Failed to connect to n8n chat server', details: error.message });
    }
  });

  // Health check API
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Compliance360 HR Server running on http://localhost:${PORT}`);
  });
}

startServer();
