import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      '@shared': path.resolve(import.meta.dirname, '../shared')
    }
  },
  preview: { host: '127.0.0.1', strictPort: true },
  server: {
    port: 5173,
    host: '127.0.0.1',
    strictPort: true,
    fs: { allow: [path.resolve(import.meta.dirname), path.resolve(import.meta.dirname, '../shared')] },
    watch: {
      ignored: ['**/backend/**']
    }
  }
});
