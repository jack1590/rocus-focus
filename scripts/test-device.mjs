// Sideloads the built unit tests and passes only if Rooibos prints a success result.
// The Rooibos CLI is not used: 5.17.0 exits 0 on any app exit, even one replayed from an old session.
// Needs ROKU_IP and ROKU_DEV_PASSWORD, from the environment or .env.
import { connect } from 'node:net';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { createRequire } from 'node:module';

const rokuDeploy = createRequire(import.meta.url)('roku-deploy');
if (existsSync('.env')) {
    process.loadEnvFile('.env');
}
const { ROKU_IP: host, ROKU_DEV_PASSWORD: password } = process.env;
if (!host || !password) {
    console.error('Set ROKU_IP and ROKU_DEV_PASSWORD');
    process.exit(2);
}

const finish = (code, message) => {
    console.log(message);
    process.exit(code);
};

// On connect the console replays the session before, on a slow network even seconds later. Roku prints the app's title
// when it starts, so a title of its own tells this run's output from an old result.
const title = `RocusFocusTests-${Date.now()}`;
const manifest = readFileSync('out/tests/manifest', 'utf8');
writeFileSync('out/tests/manifest', manifest.replace(/^title=.*$/m, `title=${title}`));

let started = false;
let output = '';
const socket = connect(8085, host);
socket.setEncoding('utf8');
socket.on('error', (error) => finish(1, `Debug console: ${error.message}`));
socket.on('close', () => finish(1, 'Debug console closed. Is another client connected to port 8085?'));
socket.on('data', (text) => {
    output += text;
    if (!started) {
        const start = output.indexOf(`Compiling dev '${title}'`);
        if (start < 0) {
            return;
        }
        started = true;
        text = output = output.slice(start);
    }
    process.stdout.write(text.replaceAll('\r', ''));
    const result = /RESULT: (\w+)\s/.exec(output);
    if (result) {
        finish(result[1] === 'Success' ? 0 : 1, `\nUnit tests: ${result[1]}`);
    }
    if (output.includes('Brightscript Debugger>')) {
        finish(1, '\nUnit tests: crashed');
    }
});

await rokuDeploy.zipFolder('out/tests', 'out/tests.zip');
await rokuDeploy.pressHomeButton(host);
await sleep(2000);
// Only the message: the error itself has the password in it.
await rokuDeploy.publish({ host, password, outDir: 'out', outFile: 'tests.zip' })
    .catch((error) => finish(1, `Install failed: ${error.message}`));
await sleep(120000);
finish(1, '\nUnit tests: no result after 120 s');
