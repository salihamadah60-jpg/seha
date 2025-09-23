import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteStaticCopy } from 'vite-plugin-static-copy';

export default defineConfig({
  base: '/',
  plugins: [
    react(),
    // Copy public/fonts to dist/fonts so absolute /fonts/... works in production
    viteStaticCopy({
      targets: [
        { src: 'public/fonts/**/*', dest: 'fonts' },
      ],
    }),
  ],
  resolve: {
    alias: {
      process: 'process/browser',
    },
  },

  build: {
    copyPublicDir: true, // ensure /public (e.g., /fonts) copied to dist
    assetsDir: 'assets',
    outDir: 'dist'
  },

  server: {
    host: '0.0.0.0',
    port: 5177, // تأكد من تحديد المنفذ 5177 هنا
    fs: {
      allow: [
        '/home/ec2-user/seha',
        '/home/ec2-user/seha/client', // تحديد المجلد المسموح به
        '/home/ec2-user/seha/client/src',
        'C:/Users/ODEY TECH/Desktop/seha/client/src',
      ],
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
        secure: false,
      },
      '/auth': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});