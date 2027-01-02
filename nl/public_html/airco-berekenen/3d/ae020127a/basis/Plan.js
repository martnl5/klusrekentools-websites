import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "/airco-berekenen/3d/ae020127a/lib/react-jsx-runtime.js";
import { useRef } from "/airco-berekenen/3d/ae020127a/lib/react.js";
import { previewPlace, zone } from "./geometry.js";
import { geometry, conflict, footprint, badItem, rays, badHole, } from "./geometry.js";
import { items, meters } from "./nl.js";
export function Plan({ r, choose, edit, out = false, zoom = 1, }) {
    const { points, sides, edges } = geometry(r), p = r.place, w = r.w, d = out ? r.h : r.d, n = Math.max(w, d) / 26, pad = n * 2.1, scale = 1 / zoom;
    const ok = !conflict(r, p, out);
    const opening = zone(r, p, out).opening;
    const wall = sides.find((a) => a.id === opening?.wall);
    const shown = previewPlace(r, out);
    const b = out
        ? { x: w - shown.x - r.ext.w, z: d - r.ext.h, w: r.ext.w, d: r.ext.h }
        : footprint(r, shown);
    const focus = zoom > 1 && !r.alt && b ? [b.x + b.w / 2, b.z + b.d / 2] : [w / 2, d / 2];
    const drag = useRef(null);
    function local(e) {
        const svg = e.currentTarget, pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        return pt.matrixTransform(svg.getScreenCTM().inverse());
    }
    function move(e) {
        if (drag.current?.id !== e.pointerId)
            return;
        const pt = local(e);
        const x = out
            ? w - pt.x
            : sides.find((s) => s.id === shown.wall).local(pt.x, pt.y)[0];
        edit?.("unit", Math.round(x - drag.current.offset));
    }
    function up(e) {
        if (drag.current?.id === e.pointerId) {
            if (e.type === "pointerup")
                move(e);
            drag.current = null;
            edit?.("end", 0);
        }
    }
    return (_jsxs("svg", { xmlns: "http://www.w3.org/2000/svg", className: "plan", role: "img", style: { touchAction: edit ? "none" : "auto" }, onPointerDown: (e) => {
            if (!edit || !e.isPrimary || e.button !== 0)
                return;
            const pt = local(e), s = sides.find((s) => s.id === shown.wall);
            const [x, z] = out ? [w - pt.x, d - pt.y] : s.local(pt.x, pt.y), u = out ? r.ext : r.unit;
            const tolerance = 22 / (e.currentTarget.getScreenCTM()?.a || 1);
            const hit = x >= shown.x - tolerance * 0.35 &&
                x <= shown.x + u.w + tolerance * 0.35 &&
                z >= -tolerance * 0.55 &&
                z <= (out ? u.h : u.d) + tolerance * 0.55;
            if (!hit && !out) {
                const near = sides
                    .map((w) => {
                    const [along, depth] = w.local(pt.x, pt.y);
                    return {
                        w,
                        along,
                        dist: Math.hypot(depth, Math.max(0, -along, along - w.len)),
                    };
                })
                    .sort((a, b) => a.dist - b.dist)[0];
                if (near.dist > tolerance)
                    return;
                if (near.w.id !== shown.wall) {
                    choose?.(near.w.id);
                    return;
                }
            }
            drag.current = { id: e.pointerId, offset: hit ? x - shown.x : u.w / 2 };
            e.currentTarget.setPointerCapture(e.pointerId);
            if (!hit)
                move(e);
        }, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onLostPointerCapture: up, "aria-label": out
            ? "Achtergevel van buiten"
            : "Plattegrond met airco, boven is de achterwand", viewBox: [
            focus[0] - ((w + pad * 2) * scale) / 2,
            focus[1] - ((d + pad * 2) * scale) / 2,
            (w + pad * 2) * scale,
            (d + pad * 2) * scale,
        ].join(" "), fontSize: n, textAnchor: "middle", fill: "#144c3b", children: [_jsx("rect", { x: -w * 2, y: -d * 2, width: w * 5, height: d * 5, fill: "#f3f2e9" }), out ? (_jsxs(_Fragment, { children: [_jsx("rect", { width: w, height: d, fill: "#dac1a6" }), r.holes.map((o, i) => o.wall === 0 &&
                        !badHole(r, o) && (_jsx("rect", { x: w - o.x - o.w, y: d - o.h - o.y, width: o.w, height: o.h, fill: opening === o ? "#ffb8ad" : "#ecf8ff", stroke: opening === o ? "#b31b09" : "#154c3b", strokeWidth: 25 }, i)))] })) : (_jsxs(_Fragment, { children: [_jsx("polygon", { points: points.join(" "), fill: "white", stroke: "#537468", strokeWidth: 60 }), r.objects.map((o, i) => !badItem(r, o) && (_jsxs("g", { children: [_jsx("rect", { x: o.x, y: o.z, width: o.w, height: o.d, rx: 60, fill: "#ece2cf", stroke: "#9e9179", strokeWidth: 14 }), o.w > n * items[o.kind].length * 0.64 && o.d > n * 1.3 && (_jsx("text", { x: o.x + o.w / 2, y: o.z + o.d / 2 + n / 3, children: items[o.kind] }))] }, i))), sides.map((a) => (_jsxs("g", { style: { cursor: choose ? "pointer" : "default" }, children: [_jsx("line", { x1: a.x, y1: a.z, x2: a.point(a.len)[0], y2: a.point(a.len)[1], stroke: a.id === p.wall ? "#dc7935" : "#214b41", strokeWidth: n * 0.65 }), _jsx("line", { x1: a.x, y1: a.z, x2: a.point(a.len)[0], y2: a.point(a.len)[1], stroke: "transparent", strokeWidth: n * 3 })] }, a.id))), edges.map((e, i) => (_jsx("line", { x1: e.from[0], y1: e.from[1], x2: e.to[0], y2: e.to[1], stroke: e.kind === "door" ? "#d59063" : "#85d5f3", strokeWidth: n * 0.65 }, i))), opening && wall && (_jsx("line", { className: "collision", stroke: "#be240a", strokeWidth: n, x1: wall.point(opening.x)[0], y1: wall.point(opening.x)[1], x2: wall.point(opening.x + opening.w)[0], y2: wall.point(opening.x + opening.w)[1] })), rays(r).map(({ from, to }, i) => (_jsxs("g", { children: [_jsx("line", { x1: from[0], y1: from[1], x2: to[0], y2: to[1], stroke: "#0087b8", strokeWidth: 30 }), _jsx("circle", { cx: to[0], cy: to[1], r: 38, fill: "#0087b8" })] }, i)))] })), b && (_jsx("rect", { x: b.x, y: b.z, width: b.w, height: b.d, className: "flatUnit", style: { cursor: edit ? "grab" : "default" }, fill: ok ? "#117560" : "#d4341b", stroke: "#053e2f", strokeWidth: 18, rx: 28 })), _jsxs("text", { x: w / 2, y: -n * 0.8, children: [meters(w), " \u00B7 Achter"] }), _jsx("text", { transform: `translate(${-n * 0.72} ${d / 2}) rotate(-90)`, children: meters(d) })] }));
}
