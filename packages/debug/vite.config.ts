import { defineConfig } from 'vite-plus'
export default defineConfig({
  pack: { entry: ['src/index.ts', 'src/observer.ts'], dts: true, format: ['esm'] },
})
