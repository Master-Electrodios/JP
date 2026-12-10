import { build } from 'esbuild';
await build({ entryPoints: ['deploy/bootstrap.ts'], outfile: '.build/bootstrap.cjs', bundle: true, platform: 'node', target: 'node22', format: 'cjs', external: ['pg-native'], legalComments: 'eof', minify: true });
