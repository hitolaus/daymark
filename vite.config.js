import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('./public/', import.meta.url));

export default defineConfig({
  root,
  publicDir: false,
  server: {
    strictPort: true,
    fs: { allow: [root] },
    proxy: { '/api': 'http://127.0.0.1:3000' }
  }
});
