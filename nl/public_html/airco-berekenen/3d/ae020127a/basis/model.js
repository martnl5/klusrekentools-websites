import { errors } from "./nl.js";
import { names, options } from "./nl.js";
export const keys = Object.keys(names);
export function furniture(w, d, layout) {
    if (layout === 2 || w < 1850 || d < 1100)
        return [];
    const bed = layout === 0, width = bed ? 1600 : Math.min(w - 200, 2150);
    if (bed && d < 2050)
        return [];
    const x = Math.round((w - width) * 0.37);
    const pieces = [
        {
            kind: layout,
            x,
            z: 30,
            w: width,
            d: bed ? 2000 : 900,
            h: bed ? 1050 : 840,
        },
    ];
    if (x > 540 && bed)
        pieces.push({ kind: 3, x: x - 510, z: 55, w: 448, d: 395, h: 928 });
    if (w - x - width > 520)
        pieces.push({ kind: 3, x: x + width + 60, z: 55, w: 448, d: 395, h: 928 });
    return pieces;
}
export function defaults() {
    return {
        l: "5",
        b: "4",
        h: "2.5",
        roomType: "1",
        load: "40",
        sun: "1.1",
        people: "2",
        extra: "0",
        seer: "5.4",
        hours: "500",
        price: "0.00",
    };
}
export function fromSite(input = {}, edited = false) {
    const a = defaults(), missing = keys.filter((k) => !input[k]);
    for (const k of keys)
        if (input[k])
            a[k] = input[k];
    const w = Math.round(+a.l * 1000), d = Math.round(+a.b * 1000), h = Math.round(+a.h * 1000), layout = +a.roomType === 1 ? 0 : 2, objects = furniture(w, d, layout);
    return {
        w,
        d,
        h,
        L: false,
        cw: Math.min(2000, Math.floor(w * 0.4)),
        cd: Math.min(1000, Math.floor(d * 0.25)),
        layout,
        skin: 0,
        example: !edited,
        missing,
        calc: {
            roomType: +a.roomType,
            load: +a.load,
            sun: +a.sun,
            people: +a.people,
            extra: +a.extra,
            seer: +a.seer,
            hours: +a.hours,
            price: +a.price,
        },
        place: {
            wall: 0,
            x: objects[0]
                ? objects[0].x + 415
                : Math.max(0, Math.round((w - 770) / 2)),
            y: Math.max(0, h - 486),
            angle: 0,
            flow: true,
            own: false,
        },
        unit: { w: 770, h: 286, d: 225, gap: 100 },
        alt: null,
        ext: { w: 740, h: 556, d: 343, gap: 100 },
        outX: Math.max(0, Math.round(w * 0.16)),
        objects,
        holes: d >= 2400 && h >= 2150
            ? [
                {
                    wall: 5,
                    x: Math.round((d - 1400) * 0.26),
                    w: 1400,
                    y: 800,
                    h: 1250,
                    door: false,
                },
                { wall: 1, x: 250, w: 880, y: 0, h: 2100, door: true },
                ...(w >= 3500 && h >= 2450
                    ? [{ wall: 0, x: w - 1280, w: 1060, y: 800, h: 950, door: false }]
                    : []),
            ]
            : [],
    };
}
export const project = (r) => ({
    format: "KRT-airco",
    version: 1,
    rooms: [r],
    active: 0,
});
export const toSite = (r) => Object.fromEntries(keys.map((k) => [
    k,
    String(k === "l"
        ? r.w / 1000
        : k === "b"
            ? r.d / 1000
            : k === "h"
                ? r.h / 1000
                : r.calc[k]),
]));
export function inputError(k, n) {
    if (!Number.isFinite(n) || n < 0)
        return errors.nonNegative;
    if (k in options)
        return Object.hasOwn(options[k], n)
            ? ""
            : errors.select;
    if (["l", "b", "h"].includes(k) && (n < 0.5 || n > 30))
        return errors.dimension;
    if (k === "seer" && (n <= 0 || n > 100))
        return errors.seer;
    if (n > 100000)
        return errors.maximum;
    const digits = k === "price" ? 4 : ["people", "hours", "extra"].includes(k) ? 0 : 2;
    return +n.toFixed(digits) === n
        ? ""
        : digits
            ? errors.precision(digits)
            : errors.integer;
}
