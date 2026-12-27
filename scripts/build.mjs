// Builds the unpacked extension into dist/unpacked, which the iPhone and iPad app (ios/) carries too, and the store upload into dist/no-cookie-banners-<version>.zip.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const out = join(dist, 'unpacked');
/** @param {string} path */
const readJson = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));

const { version } = readJson('package.json');
const autoconsentVersion = readJson('node_modules/@duckduckgo/autoconsent/package.json').version;

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(out, 'icons'), { recursive: true });

await build({
  entryPoints: {
    background: join(root, 'src/background.ts'),
    content: join(root, 'src/content.ts'),
    popup: join(root, 'src/popup.ts'),
  },
  outdir: out,
  bundle: true,
  format: 'iife',
  target: ['chrome120', 'safari26.2'],
  // Readable output keeps the store review simple; the store forbids obfuscated code.
  minify: false,
  legalComments: 'inline',
  logLevel: 'warning',
});

const manifest = readJson('src/manifest.json');
writeFileSync(join(out, 'manifest.json'), `${JSON.stringify({ ...manifest, version }, null, 2)}\n`);
cpSync(join(root, 'src/popup.html'), join(out, 'popup.html'));
for (const size of [16, 32, 48, 128]) {
  cpSync(join(root, `src/icons/icon-${size}.png`), join(out, `icons/icon-${size}.png`));
}

// autoconsent is MPL-2.0: ship its licence and say where its source is (MPL 2.0, section 3.2).
cpSync(join(root, 'node_modules/@duckduckgo/autoconsent/LICENSE'), join(out, 'LICENSE-autoconsent.txt'));
writeFileSync(
  join(out, 'THIRD_PARTY_NOTICES.txt'),
  [
    `This extension includes @duckduckgo/autoconsent ${autoconsentVersion}, unmodified,`,
    'licensed under the Mozilla Public License 2.0 (LICENSE-autoconsent.txt).',
    `Its source code is available at https://github.com/duckduckgo/autoconsent/tree/v${autoconsentVersion}`,
    '',
  ].join('\n'),
);

const zipPath = join(dist, `no-cookie-banners-${version}.zip`);
execFileSync('zip', ['-r', '-X', '-q', zipPath, '.'], { cwd: out });

console.log(`Built ${out}\nBuilt ${zipPath}`);
