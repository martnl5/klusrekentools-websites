import { makeWindow } from "/airco-berekenen/3d/ae020127a/app/dress.js";
import { walls, badHole } from "./geometry.js";
export function surfaces(block) {
    const snow = "#fffdf6", trim = "#e1ddcf", dark = "#29393a";
    function windowFrame(g, x, y, w, h, door) {
        const b = block.bind(null, g);
        if (door) {
            b(trim, x, y + h / 2, 0, w, h, 50);
            b("#d5c3a9", x, y + h / 2, 32, w * 0.88, h * 0.94, 18, 8);
            b(dark, x + w * 0.31, y + h * 0.46, 65, 112, 25, 48, 9);
        }
        else {
            const sky = makeWindow();
            b(sky, x, y + h / 2, -35, w, h, 8).castShadow = false;
            for (const i of [-1, 0, 1])
                b(snow, x + (i * (w - 48)) / 2, y + h / 2, 0, 48, h, 100, 4);
            for (const i of [0, 1])
                b(snow, x, y + 22 + (h - 44) * i, 0, w, 44, 106, 4);
            b(snow, x, y, 15, w, 32, 175, 5);
            for (let j = 0; j < 4; j++)
                b("#d8d1c1", x, y + h - 25 - j * 27, 62, w - 30, 20, 42, 3).rotation.x =
                    0.32;
            b("#a39b85", x, y + h - 9, 58, w, 22, 44, 4);
        }
    }
    function wall(g, r, id, ext = false) {
        const a = walls(r).find((w) => w.id === id), b = block.bind(null, g), h = r.h;
        const paint = ext
            ? "#c29779"
            : id === 0
                ? ["#78988a", "#8397a8", "#bd9376"][r.skin]
                : "#eee8da";
        const holes = r.holes
            .filter((o) => o.wall === id && !badHole(r, o))
            .map((o) => ({ ...o, x: ext ? r.w - o.x - o.w : o.x }))
            .sort((a, b) => a.x - b.x);
        const xs = [
            ...new Set([0, a.len, ...holes.flatMap((o) => [o.x, o.x + o.w])]),
        ].sort((a, b) => a - b);
        for (let i = 1; i < xs.length; i++) {
            const w = xs[i] - xs[i - 1], x = xs[i] - w / 2;
            let y = 0;
            function panel(stop) {
                if (stop <= y)
                    return;
                b(paint, x, (y + stop) / 2, -60, w, stop - y, 120);
                if (!y)
                    b(ext ? "#6c6862" : snow, x, 42, 6, w, 84, 12);
                if (ext) {
                    const pitch = Math.max(225, Math.ceil(r.w / 34)), course = Math.max(75, Math.ceil(h / 50));
                    for (let k = Math.floor(y / course); k * course < stop; k++) {
                        const top = Math.min((k + 1) * course, stop), base = Math.max(y, k * course);
                        for (let s = pitch * (k % 2 ? 0.5 : 1); s < a.len; s += pitch)
                            if (s > x - w / 2 + 3 && s < x + w / 2 - 3)
                                b("#ddbaa0", s, (base + top) / 2, 1, 6, top - base, 3).castShadow = false;
                    }
                }
                if (ext)
                    for (let k = Math.ceil((y + 1) / Math.max(75, Math.ceil(h / 50))) *
                        Math.max(75, Math.ceil(h / 50)); k < stop; k += Math.max(75, Math.ceil(h / 50)))
                        b("#d8b7a0", x, k, 1, w, 5, 3).castShadow = false;
            }
            for (const o of holes
                .filter((o) => x > o.x && x < o.x + o.w)
                .sort((a, b) => a.y - b.y)) {
                panel(o.y);
                y = o.y + o.h;
            }
            panel(h);
        }
        for (const o of holes)
            windowFrame(g, o.x + o.w / 2, o.y, o.w, o.h, o.door);
        b(ext ? "#605c55" : trim, a.len / 2, h - 7, -61, a.len + 4, 18, 127, 3);
    }
    return wall;
}
