import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [viteSingleFile()],
  build: {
    outDir: 'web',
    emptyOutDir: true,
    target: 'es2019',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    rollupOptions: {
      input: { index: 'web.html' },
      output: { inlineDynamicImports: true },
    },
  },
});
