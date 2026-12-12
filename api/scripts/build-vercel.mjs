import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../../', import.meta.url)));
for (const project of ['web', 'api']) {
    execFileSync('pnpm', ['--dir', project, 'build'], {
        stdio: 'inherit', env: { ...process.env, BODA_VERCEL_BUILD: '1' }
    });
}

// The static site and the SvelteKit server have distinct client asset directories.
const output = '.vercel/output';
mkdirSync(output, { recursive: true });
cpSync('api/.vercel/output', output, { recursive: true, verbatimSymlinks: true });
cpSync('web/dist', output + '/static', { recursive: true });
const file = output + '/config.json';
const config = JSON.parse(readFileSync(file, 'utf8'));
config.routes.unshift({ src: '^/$', dest: '/index.html' });
writeFileSync(file, JSON.stringify(config, null, 2));
