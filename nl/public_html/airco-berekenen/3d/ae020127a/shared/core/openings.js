import { around, outline, distance } from "./polygon.js";
import { txt } from "./language.js";
import { legacy } from "./legacy.js";
export function openings(model) {
    const c = legacy(model);
    if (c.openings)
        return c.openings;
    const p = outline(c).points, items = [];
    p.forEach(([x, y], wall) => {
        const [u, v] = around(p, wall + 1);
        if (c.door && y === 0 && v === 0 && x <= c.doorX && u >= c.doorX + c.door)
            items.push({
                wall,
                offset: c.doorX - x,
                width: c.door,
                height: Math.round(Math.min(c.h - 100, 2110)),
                sill: 0,
                kind: "door",
            });
        if (c.window &&
            x === 0 &&
            u === 0 &&
            y >= c.windowX + c.window &&
            v <= c.windowX)
            items.push({
                wall,
                offset: y - c.windowX - c.window,
                width: c.window,
                height: c.windowH,
                sill: c.sill,
                kind: "window",
            });
    });
    return items;
}
export function openingEdges(c) {
    const p = outline(c).points;
    return openings(c).map((o) => {
        const [x, y] = p[o.wall], [u, v] = around(p, o.wall + 1), len = Math.hypot(u - x, v - y);
        const at = (d) => [
            x + ((u - x) * d) / len,
            y + ((v - y) * d) / len,
        ];
        return { ...o, from: at(o.offset), to: at(o.offset + o.width) };
    });
}
export function checkOpenings(c) {
    if (!c.openings)
        return "";
    const p = outline(c).points;
    if (!Array.isArray(c.openings) || c.openings.length > 64)
        return txt.fitOpening;
    for (const [i, o] of c.openings.entries()) {
        if (!o ||
            !Number.isInteger(o.wall) ||
            !p[o.wall] ||
            !["door", "window"].includes(o.kind) ||
            ![o.offset, o.width, o.height, o.sill].every(Number.isFinite) ||
            o.offset < 0 ||
            o.width < 150 ||
            o.height < 100 ||
            o.sill < 0 ||
            (o.kind === "door" && o.sill !== 0) ||
            o.height + o.sill > c.h ||
            o.offset + o.width > distance(p[o.wall], around(p, o.wall + 1)) + 0.001)
            return txt.fitOpening;
        if (c.openings
            .slice(0, i)
            .some((b) => b.wall === o.wall &&
            o.offset < b.offset + b.width &&
            b.offset < o.offset + o.width))
            return txt.overlapOpening;
    }
    return "";
}
export const doorWidth = (c) => c.openings
    ? c.openings.reduce((n, o) => n + (o.kind === "door" ? o.width : 0), 0)
    : legacy(c).door;
export function openingNotice(a, b) {
    const notes = [];
    for (const kind of ["door", "window"]) {
        const size = (room) => openings(room)
            .filter((x) => x.kind === kind)
            .reduce((sum, o) => sum + o.width, 0);
        if (size(a) && !size(b))
            notes.push(kind === "door" ? txt.lostDoor : txt.lostWindow);
        else if (b.automatic !== false && size(b) < size(a))
            notes.push(txt.narrow + " · " + txt[kind] + " " + size(b) + " mm");
    }
    return notes.join(" ");
}
export function relocate(c) {
    const p = outline(c).points, items = [], moved = [], lost = [];
    for (const [index, o] of openings(c).entries()) {
        const label = txt[o.kind] + " " + (index + 1);
        let placed = false;
        for (const wall of [o.wall, ...p.map((_, i) => i)]) {
            if (!p[wall])
                continue;
            const end = Math.floor(distance(p[wall], around(p, wall + 1))) - o.width;
            for (const offset of [
                Math.min(end, o.offset),
                0,
                ...items.filter((v) => v.wall === wall).map((v) => v.offset + v.width),
            ]) {
                const candidate = { ...o, wall, offset };
                if (checkOpenings({ ...c, openings: [...items, candidate] }))
                    continue;
                if (wall !== o.wall || offset !== o.offset)
                    moved.push(label + " → W" + (wall + 1));
                items.push(candidate);
                placed = true;
                break;
            }
            if (placed)
                break;
        }
        if (!placed)
            lost.push(label);
    }
    return {
        items,
        note: [
            moved.length ? txt.moveOpen + " · " + moved.join(", ") : "",
            lost.length ? txt.dropped + " · " + lost.join(", ") : "",
        ]
            .filter(Boolean)
            .join(" "),
    };
}
export function migrate(c) {
    // Keep the original convenience switches until the per-wall list is edited.
    return { ...c, openings: openings(c), automatic: !c.openings || c.automatic };
}
