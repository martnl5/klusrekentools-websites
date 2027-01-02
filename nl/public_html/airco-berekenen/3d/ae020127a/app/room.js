import { fromSite, defaults, furniture, toSite } from '/airco-berekenen/3d/ae020127a/basis/model.js';
import { conflict, free } from '/airco-berekenen/3d/ae020127a/basis/geometry.js';
import { list } from '/airco-berekenen/3d/ae020127a/basis/storage.js';
export const resumeKey = list()[0];
export const names = ['Slaapkamer', 'Woonkamer', 'Keuken', 'Zolder/serre'];
export const axes = { w: 'Lengte', d: 'Breedte', h: 'Hoogte' };
export const category = r => r.calc.roomType === 1.1 ? 2 : r.calc.roomType === 1.15 ? 3 : r.layout === 1 ? 1 : 0;
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function decor(r) {
    if (r.calc.roomType === 1.1 && r.layout === 2 && r.w >= 1600 && r.d >= 900 && r.h >= 950)
        return [{ kind: 2, x: Math.round(r.w * .08), z: 0, w: Math.min(2900, Math.floor(r.w * .8)), d: 620, h: 920 }];
    return furniture(r.w, r.d, r.layout);
}
export function initialRoom() { return fromSite(defaults()); }
export function selectRoom(r, index) {
    const auto = equal(r.objects, decor(r));
    r.calc.roomType = [1, 1, 1.1, 1.15][index];
    r.layout = [0, 1, 2, 1][index];
    if (auto)
        r.objects = decor(r);
    r.missing = r.missing.filter(k => k !== 'roomType');
}
export function resize(r, key, mm) {
    const old = fromSite(toSite(r)), auto = equal(r.objects, decor(r));
    r[key] = mm;
    r.example = false;
    r.missing = r.missing.filter(k => k !== ({ w: 'l', d: 'b', h: 'h' })[key]);
    if (r.L) {
        r.cw = Math.min(r.w - 1, r.cw);
        r.cd = Math.min(r.d - 1, r.cd);
    }
    const next = fromSite(toSite(r));
    if (auto)
        r.objects = decor(r);
    if (equal(old.holes, r.holes))
        r.holes = next.holes;
    if (!r.place.own) {
        const { angle, flow } = r.place;
        r.place = { ...next.place, angle, flow };
        if (conflict(r)) {
            const pos = free(r, 0);
            if (pos)
                r.place = { ...pos, own: false };
        }
    }
}
export const metric = (mm) => String(+(mm / 1000).toFixed(2)).replace('.', ',');
export const number = (n) => n.toLocaleString('nl-NL', { maximumFractionDigits: 2 });
export function duplicateRoom(d) {
    const q = structuredClone(d.p);
    q.rooms.push(initialRoom());
    q.active = 1;
    d.commit(q);
    d.exterior(false);
    d.lock(false);
}
