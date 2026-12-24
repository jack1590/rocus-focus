import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
};

// `pixel(x, y)` returns the values of one pixel: [gray, alpha] or [red, green, blue], from 0 to 255.
export const writePng = (file, width, height, pixel) => {
    const values = pixel(0, 0).length;
    const pixels = Buffer.alloc(height * (1 + width * values)); // each row: filter 0, then its pixels
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            pixels.set(pixel(x, y), y * (1 + width * values) + 1 + x * values);
        }
    }
    const header = Buffer.alloc(13);
    header.writeUInt32BE(width, 0);
    header.writeUInt32BE(height, 4);
    header.set([8, values === 2 ? 4 : 2], 8); // 8 bits, gray with alpha or RGB
    const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    writeFileSync(file, Buffer.concat([signature, chunk('IHDR', header), chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]));
};

// The distance to the edge of a box with round corners in pixels, negative inside.
export const box = (width, height, radius) => (x, y) => {
    const dx = Math.abs(x - width / 2) - width / 2 + radius;
    const dy = Math.abs(y - height / 2) - height / 2 + radius;
    return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
};
// How much of a pixel a shape covers, from 0 to 1.
export const cover = (distance) => Math.min(1, Math.max(0, 0.5 - distance));
