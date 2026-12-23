// Sideloads the built unit tests and passes only if Rooibos prints a success result.
// The Rooibos CLI is not used: 5.17.0 exits 0 on any app exit, even one replayed from an old session.
// Needs ROKU_IP and ROKU_DEV_PASSWORD, from the environment or .env.
import { connect } from 'node:net';
import { existsSync } from 'node:fs';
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

let listening = false;
let output = '';
const socket = connect(8085, host);
socket.setEncoding('utf8');
socket.on('error', (error) => finish(1, `Debug console: ${error.message}`));
socket.on('close', () => finish(1, 'Debug console closed. Is another client connected to port 8085?'));
socket.on('data', (text) => {
    if (!listening) {
        return; // the console replays the previous session on connect
    }
    process.stdout.write(text.replaceAll('\r', ''));
    output += text;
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
listening = true;
await rokuDeploy.publish({ host, password, outDir: 'out', outFile: 'tests.zip' });
await sleep(60000);
finish(1, '\nUnit tests: no result after 60 s');
