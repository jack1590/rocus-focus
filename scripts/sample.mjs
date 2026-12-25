// Installs the packed library into a copy of the sample app with ropm, checks what was installed and builds the app.
// --deploy sideloads it (needs ROKU_IP and ROKU_DEV_PASSWORD, from the environment or .env).
// --hd builds it with an HD design resolution, to test the library in one.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const app = resolve('out/sample');
const bin = (name) => resolve('node_modules/.bin', name);
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], shell: process.platform === 'win32' });

rmSync(app, { recursive: true, force: true });
mkdirSync('out', { recursive: true });
cpSync('sample', app, { recursive: true });
if (process.argv.includes('--hd')) {
    const manifest = readFileSync(join(app, 'manifest'), 'utf8');
    writeFileSync(join(app, 'manifest'), manifest.replace('ui_resolutions=fhd', 'ui_resolutions=hd'));
    // The pages' FHD sizes and positions, not a scale: Roku's system fonts are already smaller in HD.
    const toHd = (numbers) => numbers.replace(/\d+/g, (number) => {
        assert.equal(number % 3, 0, `${number} is not a multiple of 3`);
        return number / 3 * 2;
    });
    for (const file of ['HomeScene.xml', 'FilmCard.xml']) {
        const page = join(app, 'components', file);
        writeFileSync(page, readFileSync(page, 'utf8').replace(/(width|height|translation|itemSize|rowItemSize|rowItemSpacing)="[^"]*"/g, toHd));
    }
}
writeFileSync(join(app, 'package.json'), '{ "name": "sample", "version": "1.0.0", "private": true }');
const [{ filename }] = JSON.parse(run('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', app]));
run(bin('ropm'), ['install', join(app, filename)], app);

const installed = readdirSync(app, { recursive: true })
    .filter((file) => /roku_modules.*\.(brs|xml)$/.test(file) && !file.startsWith('node_modules'))
    .map((file) => [file, readFileSync(join(app, file), 'utf8')]);
assert.ok(installed.some(([, text]) => text.includes('name="rocusfocus_RocusFocus"')), 'RocusFocus was not installed');
for (const [file, text] of installed) {
    assert.ok(!text.includes('bslib_'), `${file} needs bslib`);
    assert.ok(!/pkg:\/images\/(?!roku_modules)/.test(text), `${file} has an image path ropm did not rewrite`);
    // What is in source/ is global in the app that installs the library.
    const names = /^source\W/.test(file) ? [...text.matchAll(/^\s*(?:sub|function)\s+(\w+)/gim)].map(([, name]) => name) : [];
    assert.deepEqual(names.filter((name) => !name.startsWith('rocusfocus_')), [], `${file} has functions without ropm's prefix`);
    // ropm adds the prefix to every read of a name that is also a function, so a variable with that name is lost.
    const code = file.endsWith('.brs') ? text.replace(/"[^"\n]*"/g, '""').replace(/'.*/g, '') : '';
    assert.deepEqual(code.match(/\brocusfocus_\w+\b(?!\s*\()/gi) ?? [], [], `${file} has a variable with the name of a function`);
    assert.ok(!/roku_modules\/rocusfocus\/MyApp/.test(text), `${file} has an example path that ropm rewrote`);
}

run(bin('bsc'), ['--project', 'bsconfig.json'], app);
assert.ok(existsSync(join(app, 'build/components/HomeScene.brs')), 'the sample was not built');
const rokuDeploy = createRequire(import.meta.url)('roku-deploy');
await rokuDeploy.zipFolder(join(app, 'build'), 'out/sample.zip');
console.log(`Sample built in out/sample.zip: ${installed.length} library files installed with ropm`);

if (process.argv.includes('--deploy')) {
    if (existsSync('.env')) {
        process.loadEnvFile('.env');
    }
    const { ROKU_IP: host, ROKU_DEV_PASSWORD: password } = process.env;
    assert.ok(host && password, 'Set ROKU_IP and ROKU_DEV_PASSWORD');
    // Only the message: the error itself has the password in it.
    await rokuDeploy.publish({ host, password, outDir: 'out', outFile: 'sample.zip' }).catch((error) => {
        console.error(`Install failed: ${error.message}`);
        process.exit(1);
    });
    console.log(`Sample sideloaded to ${host}`);
}
