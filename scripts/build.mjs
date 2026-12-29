import { build } from 'vite';
import { rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await build();
await import('./check-build.mjs');
