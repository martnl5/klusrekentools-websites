import * as T from "/airco-berekenen/3d/ae020127a/lib/three/build/three.module.js";
import { badItem } from "./geometry.js";
export function furnish(root, r, wood, block, shade) {
    for (const o of r.objects) {
        if (badItem(r, o))
            continue;
        const g = new T.Group();
        root.add(g);
        g.position.set(o.x + o.w / 2, 0, o.z + o.d / 2);
        shade(g, 0, 0, o.kind === 3 ? 448 : o.kind === 2 ? o.w : o.kind === 0 ? 1600 : 2100, o.kind === 3 ? 395 : o.kind === 2 ? o.d : o.kind === 0 ? 2000 : 900);
        const bed = o.kind === 0, w = bed ? 1600 : 2100, d = bed ? 2000 : 900, h = bed ? 1050 : 840;
        const b = block.bind(null, g);
        if (o.kind === 3) {
            g.scale.set(o.w / 448, o.h / 928, o.d / 395);
            const oak = wood[2], brass = new T.MeshStandardMaterial({
                color: "#bc8743",
                metalness: 0.65,
                roughness: 0.38,
            });
            for (const s of [-1, 1])
                for (const t of [-1, 1])
                    b("#61462c", s * 180, 75, t * 150, 32, 150, 32, 6);
            b(oak, 0, 306, 0, 448, 355, 392, 14);
            for (const y of [224, 386]) {
                b("#b68858", 0, y, 192, 425, 152, 10, 5);
                b(brass, 0, y, 206, 98, 12, 16, 5);
            }
            b(oak, 0, 499, 0, 448, 36, 395, 9);
            b(brass, 0, 532, 0, 158, 30, 158, 14);
            b(brass, 0, 676, 0, 17, 260, 17, 8);
            const lamp = new T.Mesh(new T.CylinderGeometry(106, 145, 192, 40), new T.MeshStandardMaterial({
                color: "#ecd6a5",
                emissive: "#ffb857",
                emissiveIntensity: 0.3,
            }));
            lamp.position.y = 832;
            lamp.castShadow = true;
            g.add(lamp);
            continue;
        }
        if (o.kind === 2) {
            b("#99795a", 0, o.h / 2, 0, o.w, o.h, o.d, 10);
            for (const s of [-1, 1])
                b("#c7a882", s * o.w * 0.25, o.h * 0.51, o.d * 0.495, o.w * 0.49, o.h * 0.96, Math.min(12, o.d * 0.01), 6);
            continue;
        }
        g.scale.set(o.w / w, o.h / h, o.d / d);
        const textile = bed ? "#b4a592" : "#788d84", edge = bed ? "#92816a" : "#496c62";
        b(edge, 0, 195, 0, w, 252, d, 55);
        b(textile, 0, h / 2, -d / 2 + 68, w, h, 136, 68);
        for (const s of [-1, 1])
            for (const t of [-1, 1])
                b("#684a34", s * (w / 2 - 82), 45, t * (d / 2 - 100), 56, 90, 56, 12);
        if (bed) {
            b("#f2edde", 0, 410, 62, w - 16, 200, d - 132, 68);
            b("#f6f1e8", 0, 530, 267, w, 145, 1466, 70);
            for (const s of [-1, 1]) {
                b("#f1ece0", s * 772, 425, 283, 50, 290, 1390, 24);
                for (let j = 0; j < 4; j++)
                    b("#c5b7a3", s * (150 + j * 183), h * 0.78, -858, 13, 12, 6, 3);
            }
            b("#fdfaf4", 0, 596, -349, w, 71, 196, 32);
            b("#517970", 0, 583, 620, w, 100, 590, 44);
            b("#749a8d", 0, 619, 355, w, 65, 95, 32);
            for (const i of [406, 428, 855, 876])
                b("#a3beb1", 0, 633, i, w - 88, 3, 9);
            for (const s of [-1, 1])
                b("#436b63", s * 779, 471, 620, 48, 298, 558, 23);
            for (const s of [-1, 1]) {
                b("#f9f4e8", s * 365, 637, -646, 706, 255, 424, 112).rotation.x = 0.24;
                b("#d0a272", s * 318, 660, -420, 422, 238, 172, 80).rotation.x = -0.24;
            }
        }
        else {
            for (const s of [-1, 1]) {
                b(edge, s * 955, 340, 0, 190, 554, 900, 60);
                b(textile, s * 428, 370, 60, 845, 186, 758, 75);
                b(textile, s * 428, 604, -238, 852, 462, 218, 87).rotation.x = -0.15;
                b(s > 0 ? "#dca274" : "#f1e9d9", s * 638, 607, 0, 352, 390, 168, 77).rotation.z = s * 0.21;
            }
        }
    }
}
