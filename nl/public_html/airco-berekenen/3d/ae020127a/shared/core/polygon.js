import { txt } from "./language.js";
import { kinds, names } from "./language.js";
export { kinds, names };
export const presets = {
    rect: [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
    ],
    L: [
        [0, 0],
        [1, 0],
        [1, 0.55],
        [0.58, 0.55],
        [0.58, 1],
        [0, 1],
    ],
    T: [
        [0, 0],
        [1, 0],
        [1, 0.42],
        [0.7, 0.42],
        [0.7, 1],
        [0.3, 1],
        [0.3, 0.42],
        [0, 0.42],
    ],
    U: [
        [0, 0],
        [1, 0],
        [1, 1],
        [0.7, 1],
        [0.7, 0.42],
        [0.3, 0.42],
        [0.3, 1],
        [0, 1],
    ],
    slope: [
        [0, 0],
        [1, 0],
        [1, 0.6],
        [0.68, 1],
        [0, 1],
    ],
    bay: [
        [0, 0],
        [1, 0],
        [1, 0.78],
        [0.82, 0.78],
        [0.67, 1],
        [0.33, 1],
        [0.18, 0.78],
        [0, 0.78],
    ],
};
export const preset = (id, w, d) => ({
    points: presets[id].map(([x, y]) => [Math.round(x * w), Math.round(y * d)]),
    blocks: [],
});
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export const around = (p, i) => p[(i + p.length) % p.length];
export const signed = (p) => p.reduce((s, [x, y], i) => {
    const [u, v] = around(p, i + 1);
    return s + x * v - y * u;
}, 0) / 2;
export function bounds(p) {
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x = Math.min(...xs), y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, d: Math.max(...ys) - y };
}
export function normalize(poly) {
    const { x, y, w, d } = bounds(poly.points);
    const points = poly.points.map(([u, v]) => [u - x, v - y]);
    if (signed(points) < 0)
        points.reverse();
    return {
        shape: "poly",
        w,
        d,
        poly: {
            points,
            blocks: poly.blocks.map((b) => ({ ...b, x: b.x - x, y: b.y - y })),
        },
    };
}
export function scaled(poly, w, d, scaleBlocks = false) {
    const old = bounds(poly.points);
    const X = (x) => Math.round((x * w) / old.w), Y = (y) => Math.round((y * d) / old.d);
    return {
        points: poly.points.map(([x, y]) => [X(x), Y(y)]),
        blocks: poly.blocks.map((b) => ({
            ...b,
            x: X(b.x),
            y: Y(b.y),
            w: scaleBlocks ? X(b.w) : Math.round(b.w),
            d: scaleBlocks ? Y(b.d) : Math.round(b.d),
        })),
    };
}
import { legacy } from "./legacy.js";
export function chooseOutline(model, id) {
    const next = preset(id, model.w, model.d);
    next.blocks = outline(model).blocks;
    return id === "rect" && !next.blocks.length ? { shape: "rect", poly: undefined } : normalize(next);
}
export function outline(model) {
    const c = legacy(model);
    if (c.shape === "poly" && c.poly)
        return c.poly;
    const { w, d, cw, cd } = c;
    if (c.shape === "L")
        return {
            points: [
                [0, 0],
                [w, 0],
                [w, d - cd],
                [w - cw, d - cd],
                [w - cw, d],
                [0, d],
            ],
            blocks: [],
        };
    const form = preset("rect", w, d);
    if (c.shape === "hole")
        form.blocks.push({ kind: "Uitsparing", x: c.x, y: c.y, w: cw, d: cd });
    return form;
}
export function blockRing(b, g = 0) {
    const x = b.x - g, y = b.y - g, u = b.x + b.w + g, v = b.y + b.d + g;
    return [
        [x, y],
        [x, v],
        [u, v],
        [u, y],
    ];
}
function crosses(a, b, c, d) {
    const e = 1e-6;
    return ([0, 1].every((i) => Math.max(a[i], b[i]) + e >= Math.min(c[i], d[i]) &&
        Math.max(c[i], d[i]) + e >= Math.min(a[i], b[i])) &&
        cross(a, b, c) * cross(a, b, d) <= e &&
        cross(c, d, a) * cross(c, d, b) <= e);
}
export function contains(p, [x, y]) {
    let inside = false;
    p.forEach(([a, b], i) => {
        const [c, d] = around(p, i + 1);
        if (b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b))
            inside = !inside;
    });
    return inside;
}
function collide(p, q) {
    return p.some((a, i) => q.some((b, j) => crosses(a, around(p, i + 1), b, around(q, j + 1))));
}
export function fitsInside(p, box) {
    return contains(p, box[0]) && !collide(p, box);
}
export function conflicts(p, q) {
    return collide(p, q) || contains(p, q[0]) || contains(q, p[0]);
}
function simple(p) {
    return p.every((a, i) => {
        const b = around(p, i + 1), prev = around(p, i - 1);
        if (distance(a, b) < 0.01 || !Number.isFinite(a[0] + a[1]))
            return false;
        if (Math.abs(cross(prev, a, b)) < 0.00001 &&
            (a[0] - prev[0]) * (b[0] - a[0]) + (a[1] - prev[1]) * (b[1] - a[1]) < 0)
            return false;
        return !p.some((c, j) => j > i + 1 &&
            !(i === 0 && j === p.length - 1) &&
            crosses(a, b, c, around(p, j + 1)));
    });
}
// Intersection of two adjacent parallel-offset lines, including a straight split wall.
export function inset(p, g) {
    if (!g)
        return p;
    return p.map((a, i) => {
        const b = around(p, i + 1), c = around(p, i - 1);
        const unit = (s, t) => [
            (s[1] - t[1]) / distance(s, t),
            (t[0] - s[0]) / distance(s, t),
        ];
        const n = unit(c, a), m = unit(a, b), k = g / (1 + n[0] * m[0] + n[1] * m[1]);
        return [a[0] + k * (n[0] + m[0]), a[1] + k * (n[1] + m[1])];
    });
}
export function polygonRings(poly, g = 0) {
    return [
        inset(poly.points, g),
        ...poly.blocks.map((b) => blockRing(b, g)),
    ].map((r) => [...r, r[0]]);
}
export const perimeter = (rings) => rings.reduce((sum, r) => sum + r.slice(1).reduce((n, a, i) => n + distance(a, r[i]), 0), 0);
export function problem(poly, g = 0) {
    if (!poly ||
        !Array.isArray(poly.points) ||
        !Array.isArray(poly.blocks) ||
        poly.points.length < 3 ||
        poly.points.length > 96 ||
        poly.blocks.length > 24)
        return txt.limit;
    const p = poly.points;
    if (!p.every((a) => Array.isArray(a) &&
        a.length === 2 &&
        a.every((n) => Number.isFinite(n) && Math.abs(n) <= 30000)))
        return txt.points;
    if (simple(p) && signed(p) < 0)
        return txt.direction;
    if (!simple(p) || signed(p) <= 1)
        return txt.cross;
    const q = inset(p, g);
    if (!simple(q) ||
        signed(q) <= 1 ||
        q.some(([x, y], i) => {
            const a = p[i], b = around(p, i + 1), u = around(q, i + 1);
            return (u[0] - x) * (b[0] - a[0]) + (u[1] - y) * (b[1] - a[1]) <= 0;
        }) ||
        (g > 0 && !fitsInside(p, q)))
        return txt.clearance;
    const holes = [];
    for (const b of poly.blocks) {
        if (!b ||
            !kinds.includes(b.kind) ||
            ![b.x, b.y, b.w, b.d].every(Number.isFinite) ||
            b.w < 1 ||
            b.d < 1)
            return txt.check;
        const ring = blockRing(b, g);
        if (!fitsInside(q, ring))
            return txt.apart;
        if (holes.some((h) => conflicts(h, ring)))
            return txt.collision;
        holes.push(ring);
    }
    return "";
}
export function bestWall(p, axis) {
    let start = 0, end = 0;
    p.forEach((a, i) => {
        const b = around(p, i + 1);
        if (a[1 - axis] === 0 &&
            b[1 - axis] === 0 &&
            Math.abs(a[axis] - b[axis]) > end - start) {
            start = Math.min(a[axis], b[axis]);
            end = Math.max(a[axis], b[axis]);
        }
    });
    return { start, end, length: end - start };
}
export function addBlock(poly, kind, g) {
    const { w, d } = bounds(poly.points);
    const [bw, bd] = {
        Kookeiland: [1600, 850],
        Pilaar: [350, 350],
        Trapgat: [1100, 2000],
        Schoorsteen: [600, 500],
        "Vaste kast": [1500, 600],
        Uitsparing: [1000, 800],
    }[kind];
    for (const factor of [1, 0.75, 0.5, 0.25, 0.125]) {
        const width = Math.round(bw * factor), depth = Math.round(bd * factor);
        // Prefer working space around new objects before trying a tighter fit.
        for (const clearance of g ? [g + 50, g] : [0])
            for (const u of [0.5, 0.3, 0.7, 0.15, 0.85, 0.25, 0.75, 0.22, 0.78])
                for (const v of [0.5, 0.3, 0.7, 0.15, 0.85, 0.25, 0.75, 0.22, 0.78]) {
                    const b = {
                        kind,
                        x: Math.round(w * u - width / 2),
                        y: Math.round(d * v - depth / 2),
                        w: width,
                        d: depth,
                    };
                    const ring = blockRing(b, clearance);
                    if (fitsInside(inset(poly.points, g), ring) &&
                        !poly.blocks.some((t) => conflicts(blockRing(t, g), ring)))
                        return { ...poly, blocks: [...poly.blocks, b] };
                }
    }
    return null;
}
export function freeBox(poly, x, y, u, v) {
    const box = [
        [x, y],
        [u, y],
        [u, v],
        [x, v],
    ];
    return (fitsInside(poly.points, box) &&
        !poly.blocks.some((t) => conflicts(blockRing(t), box)));
}
export function eyePlace(poly) {
    const { w, d } = bounds(poly.points);
    const candidates = [];
    for (let j = 11; j >= 1; j--)
        for (let i = 11; i >= 1; i--) {
            const x = (w * i) / 12, y = (d * j) / 12;
            if (freeBox(poly, x - 50, y - 50, x + 50, y + 50))
                candidates.push([x, y]);
        }
    const start = candidates[0];
    if (!start)
        return;
    const look = candidates
        .filter((b) => !poly.blocks.some((t) => collide([start, b], blockRing(t))) &&
        !collide([start, b], poly.points))
        .sort((a, b) => distance(start, b) - distance(start, a))[0];
    if (look && distance(start, look) > 0)
        return { start, look };
}
export function openPathValid(p) {
    return p.every((a, i) => !i ||
        (distance(a, p[i - 1]) >= 1 &&
            p.slice(1, i - 1).every((b, j) => !crosses(p[j], b, p[i - 1], a))));
}
