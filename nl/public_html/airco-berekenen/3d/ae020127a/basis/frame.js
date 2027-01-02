import { previewPlace, walls } from "./geometry.js";
// Screen bounds from the physical box, including depth for oblique views.
export function bounds(r, out, project) {
    const p = previewPlace(r, out), u = out ? r.ext : r.unit;
    const a = walls(r).find((w) => w.id === p.wall);
    const pts = [p.x, p.x + u.w].flatMap((s) => [0, u.d].flatMap((t) => {
        const [x, z] = out ? [r.w - s, t + Math.max(40, u.gap)] : a.point(s, t);
        return [p.y, p.y + u.h].map((y) => project(x / 1000, y / 1000, z / 1000));
    }));
    const xs = pts.map((v) => v.x), ys = pts.map((v) => v.y);
    const l = Math.min(...xs), h = Math.max(...xs), top = Math.min(...ys), b = Math.max(...ys);
    return {
        l,
        h,
        x: (l + h) / 2,
        y: (top + b) / 2,
        width: h - l,
        height: b - top,
    };
}
// In the plan the empty SVG padding on the opposite side can be reused.
// Keep the outer wall stroke in view and leave room for the 44 px step key.
export function fitPlan(r, out, project, w, fixed, zoom) {
    const side = r.place.wall;
    if (out || fixed || zoom !== 1 || (side !== 1 && side !== 5))
        return fit(r, out, project, w, fixed);
    const origin = project(0, 0, 0).x;
    const width = project(r.w / 1000, 0, 0).x - origin;
    const depth = project(0, 0, r.d / 1000).y - project(0, 0, 0).y;
    const strokeMargin = Math.max(width, depth) / 80 + 1;
    const stepMargin = 50;
    const scale = Math.min(1, (w - stepMargin - strokeMargin) / width);
    const margin = Math.max(stepMargin, (w - width * scale) / 2);
    const start = side === 5 ? margin : w - margin - width * scale;
    return { scale, offset: start - origin * scale };
}
// Reserve a full button on each side. In overview map the whole original
// viewport into the new one. During comparison constrain both places equally.
export function fit(r, out, project, w, fixed) {
    const boxes = [bounds(r, out, project)];
    if (fixed && r.alt && !out)
        boxes.push(bounds({ ...r, place: r.alt }, out, project));
    const min = Math.min(...boxes.map((b) => b.l)), max = Math.max(...boxes.map((b) => b.h));
    const left = Math.min(...boxes.map((b) => b.x)), right = Math.max(...boxes.map((b) => b.x));
    const scale = Math.min(1, (w - 54) / Math.max(1, w - min, max), (w - 73) / Math.max(1, w - left, right), (w - 108) / Math.max(1, max - min), (w - 146) / Math.max(1, right - left), (w - 127) / Math.max(1, right - min, max - left));
    const start = Math.max(0, 54 - min * scale, 73 - left * scale);
    const end = Math.min(w * (1 - scale), w - 54 - max * scale, w - 73 - right * scale);
    return {
        scale,
        offset: Math.min(end, Math.max(start, (w * (1 - scale)) / 2)),
    };
}
