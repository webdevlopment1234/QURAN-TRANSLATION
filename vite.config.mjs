import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

const serverDirectory = fileURLToPath(new URL('./server/', import.meta.url));

export default defineConfig(({ mode }) => {
  const { PORT } = loadEnv(mode, serverDirectory, 'PORT');
  const api = `http://127.0.0.1:${Number(PORT) || 3000}`;

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api/login': api,
        '/signup': api,
        '/health': api
      }
    }
  };
});
