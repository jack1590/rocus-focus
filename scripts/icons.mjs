// Not an icon font: for two icons it is about as small (0.7 KB against 0.9) and adds a tool and a binary source.
// Worth another look with about five icons.
// Draws the white key icons in src/images/, in FHD and HD. Compress them after: oxipng -o max --strip all <files>
import { box, cover, writePng } from './png.mjs';

// Distances to the edge of a shape in FHD pixels, negative inside.
const line = (x1, y1, x2, y2, thickness) => (x, y) => {
    const t = Math.min(1, Math.max(0, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)));
    return Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1)) - thickness / 2;
};
const frame = (width, height, radius, thickness) => (x, y) => {
    const outside = box(width, height, radius)(x, y);
    return Math.max(outside, -outside - thickness);
};

const icons = {
    back: { width: 54, height: 42, shapes: [frame(54, 42, 9, 3), line(15, 21, 39, 21, 4), line(15, 21, 24, 12, 4), line(15, 21, 24, 30, 4)] },
    previous: { width: 18, height: 30, shapes: [line(14, 4, 4, 15, 4.5), line(4, 15, 14, 26, 4.5)] }
};

for (const [name, { width, height, shapes }] of Object.entries(icons)) {
    for (const [resolution, scale] of [['fhd', 1], ['hd', 2 / 3]]) {
        writePng(`src/images/${name}-${resolution}.png`, Math.round(width * scale), Math.round(height * scale), (x, y) => {
            const distance = Math.min(...shapes.map((shape) => shape((x + 0.5) / scale, (y + 0.5) / scale)));
            return [255, Math.round(255 * cover(distance * scale))];
        });
    }
}
