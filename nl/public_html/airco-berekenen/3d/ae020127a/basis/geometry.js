import { area, boundary, } from "/airco-berekenen/3d/ae020127a/shared/core/room.js";
import { openingEdges } from "/airco-berekenen/3d/ae020127a/shared/core/openings.js";
import { segments, occupied, placement, overlap, } from "./core/wall.js";
export { overlap };
import { msg, wallNames } from "./nl.js";
export function walls(r) {
    const { w, d, cw, cd, L } = r;
    const ids = L ? [0, 1, 2, 3, 4, 5] : [0, 1, 4, 5];
    const points = [
        [0, 0],
        [w, 0],
        ...(L
            ? [
                [w, d - cd],
                [w - cw, d - cd],
                [w - cw, d],
            ]
            : [[w, d]]),
        [0, d],
    ];
    return segments(points, ids).map((w) => ({ ...w, name: wallNames[w.id] }));
}
export function geometry(r) {
    const sides = walls(r), points = sides.map((w) => [w.x, w.z]);
    const core = {
        w: r.w,
        d: r.d,
        h: r.h,
        shape: "poly",
        poly: { points, blocks: [] },
        openings: r.holes
            .filter((o) => !badHole(r, o))
            .map((o) => ({
            kind: o.door ? "door" : "window",
            wall: sides.findIndex((w) => w.id === o.wall),
            offset: o.x,
            width: o.w,
            height: o.h,
            sill: o.y,
        })),
    };
    const square = area(boundary(core, 0)) / 1e6;
    return {
        sides,
        points,
        square,
        volume: (square * r.h) / 1000,
        edges: openingEdges(core),
    };
}
export function badHole(r, o) {
    const wall = walls(r).find((w) => w.id === o.wall);
    return (!wall ||
        o.x + o.w > wall.len ||
        o.y + o.h > r.h ||
        r.holes.some((q) => q !== o &&
            q.wall === o.wall &&
            overlap(q.x, q.w, o.x, o.w) &&
            overlap(q.y, q.h, o.y, o.h)));
}
export function inside(r, o) {
    return (o.x >= 0 &&
        o.z >= 0 &&
        o.x + o.w <= r.w &&
        o.z + o.d <= r.d &&
        !(r.L && o.x + o.w > r.w - r.cw && o.z + o.d > r.d - r.cd));
}
export function badItem(r, o) {
    return (!inside(r, o) ||
        o.h > r.h ||
        r.objects.some((q) => q !== o && overlap(o.x, o.w, q.x, q.w) && overlap(o.z, o.d, q.z, q.d)));
}
export function footprint(r, p, g = 0) {
    const a = walls(r).find((w) => w.id === p.wall), u = r.unit, [x, z] = a.point(p.x - g), [X, Z] = a.point(p.x + u.w + g, u.d + g);
    return {
        x: Math.min(x, X),
        z: Math.min(z, Z),
        w: Math.abs(X - x),
        d: Math.abs(Z - z),
    };
}
export function zone(r, p = r.place, out = false) {
    const u = out ? r.ext : r.unit, g = u.gap, y = out ? 0 : p.y, sides = walls(r), idx = sides.findIndex((w) => w.id === (out ? 0 : p.wall)), a = sides[idx];
    const blocks = [];
    const openings = new Map();
    const all = (reason) => blocks.push({ lo: 0, hi: 30000, reason });
    if (y + u.h + g > r.h)
        all(msg.high);
    if (a) {
        for (const o of r.holes) {
            if (!overlap(y - g, u.h + 2 * g, o.y, o.h))
                continue;
            const reason = msg.opening(o.door, o.wall);
            const add = (b) => {
                blocks.push(b);
                openings.set(b, o);
            };
            if (o.wall === a.id)
                add(occupied(o.x, o.w, u.w, g, reason));
            else if (!out) {
                const next = sides[(idx + 1) % sides.length], prev = sides[(idx + sides.length - 1) % sides.length];
                // At the seam the chosen margin touches the next face. Treat a return
                // opening in the corner strip as a conflict even at exact contact.
                if (next.id === o.wall && o.x < Math.max(1, g))
                    add({ lo: a.len - u.w - g, hi: a.len, reason });
                if (prev.id === o.wall && prev.len - o.x - o.w < Math.max(1, g))
                    add({ lo: 0, hi: g, reason });
            }
        }
        if (!out) {
            const blockRect = (x, z, w, d, reason) => {
                const [s, t] = a.local(x, z), [S, T] = a.local(x + w, z + d);
                if (Math.max(t, T) > 0 && Math.min(t, T) < u.d + g)
                    blocks.push(occupied(Math.min(s, S), Math.abs(S - s), u.w, g, reason));
            };
            const [xx, zz] = a.point(0, u.d + g);
            if (xx < 0 || zz < 0 || xx > r.w || zz > r.d)
                all(msg.outside);
            if (r.L)
                blockRect(r.w - r.cw, r.d - r.cd, r.cw, r.cd, msg.outside);
            for (const o of r.objects)
                if (y - g < o.h)
                    blockRect(o.x, o.z, o.w, o.d, msg.item(o.kind));
        }
    }
    const result = placement(a?.len || 0, u.w, g, blocks, {
        short: msg.short,
        edge: msg.edge,
    });
    const x = out ? r.outX : p.x;
    const cause = blocks.find((b) => b.lo <= x && x <= b.hi);
    return {
        ...result,
        opening: cause && result.conflict(x) === cause.reason
            ? openings.get(cause)
            : undefined,
    };
}
export function conflict(r, p = r.place, out = false) {
    return zone(r, p, out).conflict(out ? r.outX : p.x) || "";
}
/** Projection used only for the red preview after shrink or removal of a wall. */
export function previewPlace(r, out = false) {
    const a = walls(r).find((w) => w.id === (out ? 0 : r.place.wall)) || walls(r)[0], u = out ? r.ext : r.unit;
    return {
        ...r.place,
        wall: a.id,
        x: Math.max(0, Math.min(out ? r.outX : r.place.x, a.len - u.w)),
        y: out ? 0 : Math.max(0, Math.min(r.place.y, r.h - u.h)),
    };
}
export function newOpening(r, door) {
    const o = {
        wall: r.place.wall,
        x: 0,
        door,
        w: 900,
        h: door ? 2100 : 1300,
        y: door ? 0 : 800,
    };
    if (o.y + o.h > r.h)
        return null;
    const sides = walls(r);
    for (const a of [...sides].sort((a, b) => Number(b.id === o.wall) - Number(a.id === o.wall))) {
        const blocks = r.holes
            .filter((q) => q.wall === a.id && overlap(q.y, q.h, o.y, o.h))
            .map((q) => occupied(q.x, q.w, o.w, 0, true));
        for (const [id, x, y, u] of [
            [r.place.wall, r.place.x, r.place.y, r.unit],
            [0, r.outX, 0, r.ext],
        ]) {
            if (id === a.id && overlap(y - u.gap, u.h + 2 * u.gap, o.y, o.h))
                blocks.push(occupied(x, u.w, o.w, u.gap, true));
        }
        const { ranges } = placement(a.len, o.w, 0, blocks, {
            short: true,
            edge: true,
        });
        for (const { lo, hi } of ranges.sort((p, q) => q.hi - q.lo - (p.hi - p.lo))) {
            for (const x of [Math.round((lo + hi) / 2), lo, hi]) {
                const candidate = { ...o, x, wall: a.id }, next = { ...r, holes: [...r.holes, candidate] };
                if (!badHole(next, candidate) &&
                    !conflict(next) &&
                    !conflict(next, r.place, true))
                    return candidate;
            }
        }
    }
    return null;
}
export function issues(r) {
    return [
        ...r.holes.flatMap((o, i) => badHole(r, o) ? [msg.badHole(o.door, i)] : []),
        ...r.objects.flatMap((o, i) => badItem(r, o) ? [msg.badItem(o.kind, i)] : []),
    ];
}
export function free(r, id, out = false) {
    const a = walls(r).find((w) => w.id === id), u = out ? r.ext : r.unit;
    if (!a)
        return null;
    const p = {
        ...r.place,
        wall: id,
        y: Math.max(0, Math.min(r.place.y, r.h - u.h - u.gap)),
        own: true,
    };
    const x = zone(r, p, out).nearest((a.len - u.w) / 2);
    return x === null ? null : { ...p, x };
}
export function rays(r) {
    const p = r.place, u = r.unit, a = walls(r).find((w) => w.id === p.wall);
    if (!a || !p.flow || conflict(r))
        return [];
    const rad = (p.angle * Math.PI) / 180;
    return [-0.32, 0, 0.32]
        .map((k) => {
        const s = p.x + u.w * (0.5 + k), from = a.point(s, u.d), vx = Math.sin(rad) * a.dx - Math.cos(rad) * a.dz, vz = Math.sin(rad) * a.dz + Math.cos(rad) * a.dx;
        let length = Math.min(3000, Math.max(0, p.y * 1.6));
        for (const w of walls(r)) {
            if (w === a || w.id === a.id)
                continue;
            const t = w.dx ? (w.z - from[1]) / vz : (w.x - from[0]) / vx;
            if (!Number.isFinite(t) || t < 0)
                continue;
            const along = (from[0] + vx * t - w.x) * w.dx + (from[1] + vz * t - w.z) * w.dz;
            if (along >= -1e-6 && along <= w.len + 1e-6)
                length = Math.min(length, Math.max(0, t - 45));
        }
        const to = [from[0] + vx * length, from[1] + vz * length];
        const bed = r.objects.some((o) => o.kind === 0 &&
            !badItem(r, o) &&
            Array.from({ length: 101 }, (_, i) => (i * length) / 100).some((t) => overlap(from[0] + vx * t, 1, o.x, o.w) &&
                overlap(from[1] + vz * t, 1, o.z, o.d)));
        return { from, to, length, bed };
    })
        .filter((l) => l.length > 80);
}
