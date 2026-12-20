import * as esbuild from 'esbuild';
import * as fs from 'fs';

const production = process.argv.includes('--production');

async function main() {
  if (production) {
    fs.rmSync('./out', { recursive: true, force: true });
  }

  await esbuild.build({
    entryPoints: ['./src/extension.ts'],
    external: ['vscode', 'typescript'],
    outfile: './out/extension.js',
    platform: 'node',

    bundle: true,
    minify: production,
    keepNames: true,
    sourcemap: !production,
    sourcesContent: false,

    alias: {
      // Needed until jsonc-parser 4 removes the UMD build.
      'jsonc-parser': 'jsonc-parser/lib/esm/main.js',
    },
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});