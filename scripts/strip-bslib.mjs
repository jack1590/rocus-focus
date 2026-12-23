// bsc adds bslib to every build, used or not. This library never calls it, so apps don't need to install it.
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

for (const file of readdirSync('dist', { recursive: true })) {
    const path = `dist/${file}`;
    if (file === 'source/bslib.brs') {
        rmSync(path);
    } else if (/\.(xml|brs)$/.test(file)) {
        const text = readFileSync(path, 'utf8');
        if (text.includes('bslib_')) {
            throw new Error(`${path} uses a BrighterScript feature that needs bslib`);
        }
        writeFileSync(path, text.replace(/^.*bslib\.brs.*\n/m, ''));
    }
}
