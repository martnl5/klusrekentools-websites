import { errors } from "./nl.js";
import { keys, inputError, toSite, fromSite, } from "./model.js";
function check(value, msg = errors.invalid) {
    if (!value)
        throw Error(msg);
}
const obj = (x, example) => check(x &&
    typeof x === "object" &&
    !Array.isArray(x) &&
    Object.keys(x).sort().join("|") ===
        Object.keys(example).sort().join("|") &&
    Object.keys(example).every((k) => Object.hasOwn(x, k)));
const int = (x, min = 0, max = 30000) => check(Number.isInteger(x) && x >= min && x <= max);
const bool = (x) => check(typeof x === "boolean");
function place(p) {
    obj(p, fromSite().place);
    int(p.wall, 0, 5);
    int(p.x);
    int(p.y);
    int(p.angle, -60, 60);
    bool(p.own);
    bool(p.flow);
}
export function validate(r) {
    const sample = fromSite();
    obj(r, sample);
    obj(r.calc, sample.calc);
    for (const n of [r.w, r.d, r.h])
        int(n, 500, 30000);
    for (const k of keys) {
        if (k in r.calc)
            check(typeof r.calc[k] === "number");
        const err = inputError(k, Number(toSite(r)[k]));
        check(!err, err);
    }
    bool(r.L);
    bool(r.example);
    int(r.cw, 1, r.L ? r.w - 1 : 30000);
    int(r.cd, 1, r.L ? r.d - 1 : 30000);
    int(r.skin, 0, 2);
    int(r.layout, 0, 2);
    check(Array.isArray(r.missing) &&
        r.missing.length <= keys.length &&
        r.missing.every((k) => keys.includes(k)));
    place(r.place);
    if (r.alt !== null)
        place(r.alt);
    int(r.outX);
    for (const u of [r.unit, r.ext]) {
        obj(u, sample.unit);
        int(u.w, 300, 3000);
        int(u.h, 100, 2500);
        int(u.d, 80, 1500);
        int(u.gap, 0, 3000);
    }
    check(Array.isArray(r.holes) &&
        r.holes.length <= 16 &&
        Array.isArray(r.objects) &&
        r.objects.length <= 16);
    for (const o of r.holes) {
        obj(o, sample.holes[0]);
        int(o.wall, 0, 5);
        int(o.x);
        int(o.w, 150);
        int(o.h, 100);
        int(o.y, 0, o.door ? 0 : 30000);
        bool(o.door);
    }
    for (const o of r.objects) {
        obj(o, sample.objects[0]);
        int(o.kind, 0, 3);
        int(o.x);
        int(o.z);
        int(o.w, 100);
        int(o.h, 100);
        int(o.d, 100);
    }
}
export function decode(s) {
    check(s.length <= 64000, errors.size);
    let p;
    try {
        p = JSON.parse(s);
    }
    catch {
        throw Error(errors.syntax);
    }
    check(p?.format === "KRT-airco", errors.format);
    check(p.version === 1, errors.version);
    obj(p, { format: 0, version: 0, active: 0, rooms: 0 });
    check(Array.isArray(p.rooms) && p.rooms.length >= 1 && p.rooms.length <= 2);
    int(p.active, 0, p.rooms.length - 1);
    p.rooms.forEach(validate);
    return p;
}
const prefix = "KRT:airco:1:";
export function save(p, id) {
    const key = prefix + id, raw = JSON.stringify(p);
    decode(raw);
    localStorage.setItem(key, raw);
    if (localStorage.getItem(key) !== raw)
        throw Error(errors.save);
    localStorage.setItem("KRT:airco:last", key);
}
export function list() {
    try {
        const last = localStorage.getItem("KRT:airco:last");
        return Object.keys(localStorage)
            .filter((k) => k.startsWith(prefix))
            .sort()
            .reverse()
            .sort((a, b) => Number(b === last) - Number(a === last))
            .map((k) => k.slice(prefix.length));
    }
    catch {
        return [];
    }
}
export const load = (id) => decode(localStorage.getItem(prefix + id) || "");
export const unique = () => new Date().toISOString() + "_" + Math.random().toString(36).slice(2, 8);
