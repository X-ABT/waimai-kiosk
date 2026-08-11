import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// base 仅生产构建时启用子路径（Render 单服务整合 /admin），本地 dev 保持根路径不变
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'build' ? '/admin/' : '/',
  server: {
    host: '0.0.0.0',
    port: 5175,
    fs: {
      allow: ['..'],
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  },
  resolve: {
    alias: { '@shared': path.resolve(__dirname, '../../shared') }
  }
}));
