// Not an icon font: for two icons it is about as small (0.7 KB against 0.9) and adds a tool and a binary source.
// Worth another look with about five icons.
// Draws the white key icons in src/images/, in FHD and HD. Compress them after: oxipng -o max --strip all <files>
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';

// Distances to the edge of a shape in FHD pixels, negative inside.
const line = (x1, y1, x2, y2, thickness) => (x, y) => {
    const t = Math.min(1, Math.max(0, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)));
    return Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1)) - thickness / 2;
};
const frame = (width, height, radius, thickness) => (x, y) => {
    const dx = Math.abs(x - width / 2) - width / 2 + radius;
    const dy = Math.abs(y - height / 2) - height / 2 + radius;
    const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
    return Math.max(outside, -outside - thickness);
};

const icons = {
    back: { width: 54, height: 42, shapes: [frame(54, 42, 9, 3), line(15, 21, 39, 21, 4), line(15, 21, 24, 12, 4), line(15, 21, 24, 30, 4)] },
    previous: { width: 18, height: 30, shapes: [line(14, 4, 4, 15, 4.5), line(4, 15, 14, 26, 4.5)] }
};

const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
};

for (const [name, { width, height, shapes }] of Object.entries(icons)) {
    for (const [resolution, scale] of [['fhd', 1], ['hd', 2 / 3]]) {
        const [w, h] = [Math.round(width * scale), Math.round(height * scale)];
        const pixels = Buffer.alloc(h * (1 + w * 2)); // each row: filter 0, then gray and alpha
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const distance = Math.min(...shapes.map((shape) => shape((x + 0.5) / scale, (y + 0.5) / scale)));
                pixels.set([255, Math.round(255 * Math.min(1, Math.max(0, 0.5 - distance * scale)))], y * (1 + w * 2) + 1 + x * 2);
            }
        }
        const header = Buffer.alloc(13);
        header.writeUInt32BE(w, 0);
        header.writeUInt32BE(h, 4);
        header.set([8, 4], 8); // 8 bits, gray with alpha
        const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        writeFileSync(`src/images/${name}-${resolution}.png`, Buffer.concat([signature, chunk('IHDR', header), chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]));
    }
}
