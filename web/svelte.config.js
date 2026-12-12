import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

export default {
    preprocess: vitePreprocess(),
    kit: {
        appDir: 'boda-web',
        adapter: adapter({ pages: 'dist', assets: 'dist' }),
        prerender: { entries: ['/'], crawl: false }
    }
};
