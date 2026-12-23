// Draws the 9-patch images in src/images. Run: node scripts/make-images.mjs
// White shapes, so blendColor can tint them.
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

const png = (size, pixel) => {
    const rows = [];
    for (let y = 0; y < size; y++) {
        const row = Buffer.alloc(1 + size * 4);
        for (let x = 0; x < size; x++) {
            row.set(pixel(x, y), 1 + x * 4);
        }
        rows.push(row);
    }
    const header = Buffer.alloc(13);
    header.writeUInt32BE(size, 0);
    header.writeUInt32BE(size, 4);
    header.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', header), chunk('IDAT', deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))
    ]);
};

const inRoundedRect = (x, y, inset, size, radius) => {
    if (x < inset || y < inset || x > size - inset || y > size - inset) {
        return false;
    }
    const dx = Math.max(inset + radius - x, x - (size - inset - radius), 0);
    const dy = Math.max(inset + radius - y, y - (size - inset - radius), 0);
    return dx * dx + dy * dy <= radius * radius;
};

// lineWidth 0 fills the shape
const ninePatch = (radius, lineWidth) => {
    const size = radius * 2 + 4; // 4 stretchable pixels in the middle
    const inside = (x, y) => inRoundedRect(x, y, 0, size, radius) &&
        !(lineWidth && inRoundedRect(x, y, lineWidth, size, radius - lineWidth));
    return png(size + 2, (px, py) => {
        const x = px - 1;
        const y = py - 1;
        const onEdge = px === 0 || py === 0 || px === size + 1 || py === size + 1;
        if (onEdge) {
            // black marks: top and left = stretchable, bottom and right = content
            const along = (px === 0 || px === size + 1) ? y : x;
            const corner = (px === 0 || px === size + 1) && (py === 0 || py === size + 1);
            return !corner && along >= radius && along < radius + 4 ? [0, 0, 0, 255] : [0, 0, 0, 0];
        }
        let hits = 0;
        for (let i = 0; i < 64; i++) {
            hits += inside(x + (i % 8 + 0.5) / 8, y + (Math.floor(i / 8) + 0.5) / 8) ? 1 : 0;
        }
        return [255, 255, 255, Math.round(hits * 255 / 64)];
    });
};

for (const [name, radius, lineWidth] of [['fhd', 18, 6], ['hd', 12, 4]]) {
    writeFileSync(new URL(`../src/images/border-${name}.9.png`, import.meta.url), ninePatch(radius, lineWidth));
    writeFileSync(new URL(`../src/images/card-${name}.9.png`, import.meta.url), ninePatch(radius, 0));
}
