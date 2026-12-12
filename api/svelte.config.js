import vercel from '@sveltejs/adapter-vercel';
import node from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const adapter = process.env.BODA_VERCEL_BUILD === '1' ? vercel({ runtime: 'nodejs24.x' }) : node();

export default { preprocess: vitePreprocess(), kit: { adapter } };
