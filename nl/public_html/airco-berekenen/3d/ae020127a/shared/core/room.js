import { polygonRings } from "./polygon.js";
export const rectangle = (w, d, h) => ({
    w,
    d,
    h,
    shape: "rect",
});
import { legacy } from "./legacy.js";
export function boundary(c, g) {
    if (c.shape === "poly" && c.poly)
        return polygonRings(c.poly, g);
    const { w, d, x, y, cw, cd } = legacy(c);
    const outer = [
        [g, g],
        [w - g, g],
    ];
    if (c.shape === "L")
        outer.push([w - g, d - cd - g], [w - cw - g, d - cd - g], [w - cw - g, d - g]);
    else
        outer.push([w - g, d - g]);
    outer.push([g, d - g], [g, g]);
    return c.shape === "hole"
        ? [
            outer,
            [
                [x - g, y - g],
                [x - g, y + cd + g],
                [x + cw + g, y + cd + g],
                [x + cw + g, y - g],
                [x - g, y - g],
            ],
        ]
        : [outer];
}
export function area(rings) {
    return rings.reduce((total, ring, i) => {
        let sum = 0;
        for (let j = 1; j < ring.length; j++) {
            const [x, y] = ring[j - 1], [xx, yy] = ring[j];
            sum += x * yy - xx * y;
        }
        return total + ((i ? -1 : 1) * Math.abs(sum)) / 2;
    }, 0);
}
export function local(point, origin, axis) {
    return (point[0] - origin[0]) * axis[0] + (point[1] - origin[1]) * axis[1];
}
export function room(model) {
    const c = legacy(model);
    const { w, d, h, shape, cw, cd } = c;
    const x = shape === "L" ? w - cw : c.x, y = shape === "L" ? d - cd : c.y;
    const rect = (x0, y0, x1, y1) => ({
        x0,
        y0,
        x1,
        y1,
    });
    const rects = shape === "poly"
        ? []
        : shape === "rect"
            ? [rect(0, 0, w, d)]
            : [
                rect(0, 0, w, y),
                rect(0, y, x, y + cd),
                ...(shape === "hole"
                    ? [rect(x + cw, y, w, y + cd), rect(0, y + cd, w, d)]
                    : []),
            ];
    return {
        w,
        d,
        h,
        shape,
        cw,
        cd,
        hx: x,
        hy: y,
        rects,
        polygon: shape === "poly" ? c.poly : undefined,
        outline: boundary(c, 0)[0].slice(0, -1),
        openings: c.openings,
        winW: c.window,
        winPos: c.windowX,
        winH: c.windowH,
        sill: c.sill,
        doorW: c.door,
        doorPos: c.doorX,
        window: !!c.window,
        door: !!c.door,
    };
}
export function geometry(r) {
    return r.pieces.map((p) => {
        const path = new Path2D();
        p.rings.forEach((ring) => {
            ring.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
            path.closePath();
        });
        return path;
    });
}
