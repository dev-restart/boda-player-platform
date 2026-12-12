import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ command, mode }) => {
    if (command === 'serve') Object.assign(process.env, loadEnv(mode, process.cwd(), 'BODA_SOURCE_'));
    return { plugins: [tailwindcss(), sveltekit()] };
});
