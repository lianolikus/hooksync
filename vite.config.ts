import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { Readable } from 'node:stream';
import { handleApi } from './backend/index.ts';

// Local dev and preview only. In production the Vercel functions call handleApi
// with process.env, and identity comes only from the signed session cookie.
function localApi(server) {
  // Vite only exposes VITE_* variables to the browser. Never use that prefix for these values.
  const loaded = loadEnv(server.config.mode, server.config.root, 'HOOKYARN_');
  const env = {
    SUBTEXT_API_KEY: loadEnv(server.config.mode, server.config.root, 'SUBTEXT_').SUBTEXT_API_KEY,
    HOOKYARN_VAULT_KEY: loaded.HOOKYARN_VAULT_KEY,
    HOOKYARN_BASE_URL: loaded.HOOKYARN_BASE_URL,
    HOOKYARN_MODEL_ID: loaded.HOOKYARN_MODEL_ID,
    HOOKYARN_SESSION_SECRET: loaded.HOOKYARN_SESSION_SECRET,
    HOOKYARN_APP_PASSWORD: loaded.HOOKYARN_APP_PASSWORD,
    // With no password configured locally, keep `npm run dev` usable by trusting
    // the local request only. Deployed functions never set this variable.
    HOOKYARN_DEV_USER:
      loaded.HOOKYARN_SESSION_SECRET && loaded.HOOKYARN_APP_PASSWORD ? '' : 'local',
  };
  server.middlewares.use(async (req, res, next) => {
    if (!req.url?.startsWith('/api/')) return next();
    try {
      const r = new Request('http://' + req.headers.host + req.url, {
        method: req.method, headers: new Headers(req.headers),
        ...(req.method === 'POST' ? { body: Readable.toWeb(req), duplex: 'half' } : {}),
      });
      const out = await handleApi(r, env);
      res.writeHead(out.status, Object.fromEntries(out.headers));
      res.end(Buffer.from(await out.arrayBuffer()));
    } catch {
      res.writeHead(500);
      res.end();
    }
  });
}
const api = {
  name: 'hookyarn-local-api',
  configureServer: localApi,
  configurePreviewServer: localApi,
};
export default defineConfig({
  plugins: [react(), api],
  server: {
    host: '127.0.0.1',
    allowedHosts: ['terminal.local'],
    fs: { deny: ['.env', '.env.*', '.dev.vars*', '*.{crt,pem}', '**/.git/**', '**/.sites-runtime/**'] },
  },
  base: '/',
  build: {
    outDir: 'dist/client',
    target: ['chrome87', 'edge88', 'firefox78', 'safari14'],
  },
});
