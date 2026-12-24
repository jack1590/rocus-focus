// Draws the picture of the sample's welcome card: a cinema, 696 x 392. Compress it after: oxipng -o max --strip all <file>
import { mkdirSync } from 'node:fs';
import { box, cover, writePng } from './png.mjs';

const [width, height] = [696, 392];
const screen = box(396, 204, 6);
const seat = box(64, 76, 20);
const mix = (from, towards, share) => from.map((value, i) => value + (towards[i] - value) * share);

mkdirSync('sample/images', { recursive: true });
writePng('sample/images/welcome.png', width, height, (left, top) => {
    const [x, y] = [left + 0.5, top + 0.5];
    const toScreen = screen(x - 150, y - 42);
    // The wall, lit by the screen
    let color = mix([22, 26, 52], [150, 96, 84], Math.exp(-Math.max(toScreen, 0) / 70) * 0.6);
    // On the screen: an evening with hills
    let film = mix([72, 62, 120], [255, 190, 120], Math.min(1, Math.max(0, (y - 42) / 170)));
    film = mix(film, [255, 236, 190], cover(Math.hypot(x - 420, y - 168) - 34));
    film = mix(film, [122, 74, 108], cover(196 + 22 * Math.sin(x / 48) - y));
    film = mix(film, [58, 44, 84], cover(218 + 14 * Math.sin(x / 34 + 2) - y));
    color = mix(color, film, cover(toScreen));
    // Three rows of seats, the nearest one last
    for (const [row, size] of [[0, 0.8], [1, 1], [2, 1.25]]) {
        const pitch = 74 * size;
        const place = ((x - width / 2 + row * pitch / 2) % pitch + pitch) % pitch;
        const back = seat(place / size - 5, (y - 262 - row * 40) / size) * size;
        const legs = 262 + row * 40 + 50 * size - y;
        color = mix(color, [[92, 42, 62], [66, 30, 52], [36, 19, 38]][row], Math.max(cover(back), cover(legs)));
    }
    return color.map(Math.round);
});
