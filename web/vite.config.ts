import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
    const target = loadEnv(mode, process.cwd(), '').BODA_API_LOCAL_ORIGIN || 'http://127.0.0.1:4174';
    const proxy = { '/v1/stats': { target, changeOrigin: true }, '/download': { target, changeOrigin: true }, '/apk': { target, changeOrigin: true } };
    return { plugins: [sveltekit()], server: { proxy }, preview: { proxy } };
});
