import { defineConfig } from 'vite-plus'

export default defineConfig({
  pack: {
    dts: true,
    format: ['esm'],
    sourcemap: true,
    entry: {
      cli: 'src/cli/cli.ts',
      'stride/snapshot': 'src/stride/snapshot.ts',
      'stride/debugManifest': 'src/stride/debugManifest.ts',
    },
  },
})
