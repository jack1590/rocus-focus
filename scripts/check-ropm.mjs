// Packs the library, installs it with ropm into a plain BrightScript app, and compiles that app.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const root = new URL('..', import.meta.url).pathname;
const bin = (name) => join(root, 'node_modules/.bin', name);
const app = mkdtempSync(join(tmpdir(), 'rocus-focus-app-'));
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const write = (path, text) => {
    mkdirSync(join(app, path, '..'), { recursive: true });
    writeFileSync(join(app, path), text);
};

try {
    const [{ filename }] = JSON.parse(run('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', app], root));
    write('package.json', '{ "name": "plain-app", "version": "1.0.0", "private": true }');
    write('manifest', 'title=Plain\nmajor_version=1\nminor_version=0\nbuild_version=0\nui_resolutions=fhd\n');
    write('source/main.brs', 'sub main()\nend sub\n');
    write('components/Home.xml', '<?xml version="1.0" encoding="utf-8" ?>\n<component name="Home" extends="Scene">\n<script type="text/brightscript" uri="pkg:/components/Home.brs"/>\n</component>\n');
    write('components/Home.brs', 'sub init()\n    tour = CreateObject("roSGNode", "rocusfocus_RocusFocus")\n    m.top.appendChild(tour)\nend sub\n');
    run(bin('ropm'), ['install', join(app, filename)], app);
    run(bin('bsc'), ['--create-package', 'false', '--staging-dir', 'out'], app);

    const component = readFileSync(join(app, 'components/roku_modules/rocusfocus/RocusFocus.xml'), 'utf8');
    assert.match(component, /name="rocusfocus_RocusFocus"/);
    const code = readdirSync(app, { recursive: true })
        .filter((f) => /roku_modules.*\.(brs|xml)$/.test(f) && !f.startsWith('node_modules'))
        .map((f) => [f, readFileSync(join(app, f), 'utf8')]);
    for (const [file, text] of code) {
        assert.ok(!text.includes('bslib_'), `${file} needs bslib`);
        assert.ok(!/pkg:\/images\/(?!roku_modules)/.test(text), `${file} has an image path ropm did not rewrite`);
    }
    console.log(`ropm check passed: ${code.length} files installed into a plain BrightScript app`);
} finally {
    rmSync(app, { recursive: true, force: true });
}
