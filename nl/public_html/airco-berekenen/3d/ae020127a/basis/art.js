import { dress } from "/airco-berekenen/3d/ae020127a/app/dress.js";
import { surfaces } from "./surfaces.js";
import { furnish } from "./furniture.js";
import * as T from "/airco-berekenen/3d/ae020127a/lib/three/build/three.module.js";
import { mergeGeometries } from "/airco-berekenen/3d/ae020127a/lib/three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "/airco-berekenen/3d/ae020127a/lib/three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { contact } from "/airco-berekenen/3d/ae020127a/Warmtepomp/src/art/build-site.js";
import { outdoor } from "/airco-berekenen/3d/ae020127a/Warmtepomp/src/art/meshes.js";
import { previewPlace, zone, conflict, rays, walls } from "./geometry.js";
export const V = T.Vector3;
export function makeArt(refresh) {
    const grain = new T.TextureLoader().load("/s-diff.jpg", refresh);
    grain.colorSpace = T.SRGBColorSpace;
    grain.anisotropy = 4;
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext("2d");
    for (let i = 0; i < 256; i++) {
        ctx.fillStyle = i % 2 ? "#918576" : "#c6b7a5";
        ctx.fillRect(0, i, 256, 1);
        ctx.fillStyle = i % 3 ? "#8f877933" : "#fff9e040";
        ctx.fillRect(i, 0, 1, 256);
    }
    const cloth = new T.CanvasTexture(cv);
    cloth.wrapS = cloth.wrapT = T.RepeatWrapping;
    cloth.repeat.set(3, 3);
    const colors = new Map();
    function mat(c) {
        if (typeof c !== "string")
            return c;
        if (!colors.has(c)) {
            const fabric = [
                "#92816a",
                "#b4a592",
                "#517970",
                "#d0a272",
                "#f6f1e8",
                "#788d84",
            ].includes(c);
            colors.set(c, new T.MeshStandardMaterial({
                color: c,
                roughness: fabric ? 0.97 : 0.72,
                ...(fabric ? { bumpMap: cloth, bumpScale: 0.0015 } : {}),
            }));
        }
        reusable.add(colors.get(c));
        return colors.get(c);
    }
    const shapes = new Map(), reusable = new WeakSet();
    function rounded(w, h, d, r) {
        const key = [w, h, d, r].join('/');
        if (shapes.has(key))
            return shapes.get(key);
        const shape = new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d, r * 2) * .49);
        if (shapes.size < 80) {
            shapes.set(key, shape);
            reusable.add(shape);
        }
        return shape;
    }
    function block(g, c, x, y, z, w, h, d, r = 0) {
        const m = new T.Mesh(r
            ? rounded(w, h, d, r)
            : new T.BoxGeometry(w, h, d), mat(c));
        m.position.set(x, y, z);
        m.castShadow = m.receiveShadow = true;
        g.add(m);
        return m;
    }
    function shade(g, x, z, w, d, y = 3) {
        const m = contact(w, d, 0.36);
        m.position.set(x, y, z);
        g.add(m);
    }
    const wall = surfaces(block);
    const dark = "#29393a";
    // Consolidate static surfaces per parent so the wall cuts stay independent.
    function batch(root) {
        const buckets = new Map();
        for (const o of root.children) {
            if (o instanceof T.Group) {
                batch(o);
                continue;
            }
            if (!(o instanceof T.Mesh) ||
                o.material.transparent ||
                o.userData.wall !== undefined)
                continue;
            const key = [
                o.material.uuid,
                o.castShadow,
                o.receiveShadow,
                !!o.geometry.index,
                Object.keys(o.geometry.attributes).sort(),
            ].join();
            if (!buckets.has(key))
                buckets.set(key, []);
            buckets.get(key).push(o);
        }
        for (const group of buckets.values()) {
            if (group.length < 3)
                continue;
            const first = group[0], parts = group.map((o) => {
                o.updateMatrix();
                return new T.BufferGeometry().copy(o.geometry).applyMatrix4(o.matrix);
            });
            const geometry = mergeGeometries(parts);
            for (const p of parts)
                p.dispose();
            if (!geometry)
                continue;
            const mesh = new T.Mesh(geometry, first.material);
            mesh.castShadow = first.castShadow;
            mesh.receiveShadow = first.receiveShadow;
            for (const o of group) {
                o.removeFromParent();
                if (!reusable.has(o.geometry))
                    o.geometry.dispose();
            }
            root.add(mesh);
        }
    }
    function room(r, out) {
        const root = new T.Group(), cuts = [];
        root.scale.setScalar(0.001);
        if (out) {
            wall(root, r, 0, true);
            block(root, "#465253", r.w / 2, r.h + 16, -12, r.w + 110, 44, 260, 8);
            block(root, "#b5b2a5", r.w / 2, r.h + 49, -15, r.w + 132, 23, 294, 6);
            const pipe = new T.Mesh(new T.CylinderGeometry(43, 43, r.h, 24), mat("#566360"));
            pipe.position.set(-45, r.h / 2, 36);
            pipe.castShadow = true;
            root.add(pipe);
            for (const y of [0.12, 0.76])
                block(root, "#313d3f", -45, y * r.h, 36, 98, 28, 98, 13);
            block(root, "#b3b0a7", r.w / 2, -60, 700, r.w + 380, 120, 1800);
            for (let x = 0; x < r.w; x += 500)
                block(root, "#89877f", x, 1, 700, 5, 2, 1800);
            for (let z = 430; z < 1600; z += 500)
                block(root, "#89877f", r.w / 2, 1, z, r.w + 370, 2, 5);
            return { root, cuts };
        }
        let index = 1;
        const rnd = () => (index = (index * 16807) % 2147483647) / 2147483647;
        const wood = Array.from({ length: 7 }, () => new T.MeshStandardMaterial({
            map: grain,
            color: new T.Color("#f4dec6").multiplyScalar(0.78 + rnd() * 0.28),
            roughness: 0.66,
        }));
        const board = Math.max(192, Math.ceil(r.d / 50)), plank = Math.max(1650, Math.ceil(r.w / 10));
        for (let z = 0; z < r.d;) {
            let end = Math.min(r.d, z + board);
            if (r.L && z < r.d - r.cd && end > r.d - r.cd)
                end = r.d - r.cd;
            const max = r.L && z >= r.d - r.cd ? r.w - r.cw : r.w;
            block(root, "#957354", max / 2, -80, (z + end) / 2, max, 140, end - z);
            for (let x = 0; x < max;) {
                const width = Math.min(max - x, x === 0 ? Math.round(plank * (0.28 + rnd() * 0.72)) : plank);
                const m = block(root, wood[Math.floor(rnd() * 7)], x + width / 2, -6, (z + end) / 2, Math.max(1, width - 2), 12, Math.max(1, end - z - 2));
                const uv = m.geometry.attributes.uv, offset = rnd() * 0.84;
                for (let j = 0; j < uv.count; j++)
                    uv.setXY(j, (uv.getX(j) * width) / plank, offset + uv.getY(j) * 0.14);
                m.castShadow = false;
                x += width;
            }
            z = end;
        }
        for (const a of walls(r)) {
            const g = new T.Group();
            root.add(g);
            g.position.set(a.x, 0, a.z);
            g.rotation.y = -Math.atan2(a.dz, a.dx);
            g.userData.wall = a.id;
            wall(g, r, a.id);
            cuts.push({ g, dx: a.dx, dz: a.dz });
            const strip = block(root, "#b5a58e", ...[
                a.point(a.len / 2, -52)[0],
                -18,
                a.point(a.len / 2, -52)[1],
                a.len,
                85,
                105,
            ]);
            strip.rotation.y = g.rotation.y;
            strip.userData.wall = a.id;
        }
        dress(root, r, wood, block, shade, furnish);
        return { root, cuts };
    }
    function device(r, out) {
        const root = new T.Group();
        root.scale.setScalar(0.001);
        const preview = previewPlace(r, out);
        if (out) {
            const u = r.ext;
            const unit = outdoor({ size: { w: 0.74, h: 0.556, d: 0.343 }, fans: 1 }, {
                std: (opts) => new T.MeshStandardMaterial(opts),
                cv: (w, h) => Object.assign(document.createElement("canvas"), {
                    width: w,
                    height: h,
                }),
                tex: (c) => new T.CanvasTexture(c),
            });
            unit.scale.set(u.w / 0.74, u.h / 0.556, u.d / 0.343);
            unit.position.set(r.w - preview.x - u.w / 2, 0, u.d / 2 + Math.max(40, u.gap));
            root.add(unit);
            shade(root, unit.position.x, unit.position.z, u.w, u.d);
            return root;
        }
        const p = preview, u = r.unit, a = walls(r).find((w) => w.id === p.wall), g = new T.Group(), [x, z] = a.point(p.x + u.w / 2);
        root.add(g);
        g.position.set(x, p.y, z);
        g.rotation.y = -Math.atan2(a.dz, a.dx);
        g.scale.set(u.w / 770, u.h / 286, u.d / 225);
        g.userData.wall = p.wall;
        const b = block.bind(null, g), face = new T.MeshStandardMaterial({
            color: "#fafafa",
            roughness: 0.29,
            metalness: 0.09,
        });
        b("#e5e8e6", 0, 143, 105, 770, 286, 210, 39);
        b(face, 0, 176, 187, 765, 207, 76, 34);
        b(dark, 0, 54, 201, 682, 52, 21, 9);
        for (let i = -9; i <= 9; i++)
            b("#657777", i * 34, 54, 212, 4, 43, 9, 1).rotation.y =
                (p.angle * Math.PI) / 180;
        for (const y of [26, 54])
            b("#cfd6d3", 0, y, 209, 674, 6, 30, 3).rotation.x = 0.27;
        for (let j = 0; j < 7; j++)
            b("#85918f", 0, 285, 40 + j * 15, 640, 2, 7);
        b("#47605d", 280, 112, 224, 68, 16, 2, 1);
        b("#71ecaf", 300, 112, 225, 10, 6, 1);
        for (const line of rays(r)) {
            const { from, to, length } = line;
            const start = new V(from[0], p.y + u.h * 0.17, from[1]), end = new V(to[0], Math.max(32, start.y - length * 0.56), to[1]);
            const curve = new T.QuadraticBezierCurve3(start, start
                .clone()
                .lerp(end, 0.52)
                .add(new V(0, length * 0.13, 0)), end);
            const material = new T.MeshBasicMaterial({
                color: "#008fc9",
                transparent: true,
                opacity: 0.68,
            });
            const tube = new T.Mesh(new T.TubeGeometry(curve, 24, 11, 8, false), material);
            root.add(tube);
            const cone = new T.Mesh(new T.ConeGeometry(Math.min(54, length * 0.05), Math.min(135, length * 0.1), 16), material);
            cone.position.copy(curve.getPoint(0.94));
            cone.quaternion.setFromUnitVectors(new V(0, 1, 0), curve.getTangent(0.94));
            root.add(cone);
        }
        return root;
    }
    function dispose(g) {
        g.removeFromParent();
        g.traverse((o) => {
            if (o instanceof T.Mesh) {
                if (!reusable.has(o.geometry))
                    o.geometry.dispose();
                if (o.material.map &&
                    o.material.map !== grain &&
                    !(o.material instanceof T.MeshBasicMaterial))
                    o.material.map.dispose();
                if (!reusable.has(o.material))
                    o.material.dispose();
            }
        });
    }
    return {
        room: (r, out) => {
            const env = room(r, out);
            batch(env.root);
            return env;
        },
        device: (r, out) => {
            const g = device(r, out);
            if (conflict(r, r.place, out))
                g.traverse((m) => {
                    if (m instanceof T.Mesh &&
                        m.material.color &&
                        !m.material.transparent) {
                        const orig = m.material;
                        m.material = orig.clone();
                        m.material.color.lerp(new T.Color("#ef351f"), 0.87);
                        if (![...colors.values()].includes(orig))
                            orig.dispose();
                    }
                });
            batch(g);
            // The offending opening stays visible when its wall is cut away.
            const o = zone(r, r.place, out).opening;
            if (o) {
                const a = walls(r).find((w) => w.id === o.wall);
                const [x, z] = out ? [r.w - o.x - o.w / 2, 0] : a.point(o.x + o.w / 2);
                const mark = new T.Group();
                mark.position.set(x, o.y + o.h / 2, z);
                mark.rotation.y = out ? 0 : -Math.atan2(a.dz, a.dx);
                function panel(cx, cy, w, h, fill = false) {
                    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({
                        color: fill ? "#ff4924" : "#b81805",
                        transparent: true,
                        opacity: fill ? 0.25 : 1,
                        depthWrite: false,
                        depthTest: false,
                        side: T.DoubleSide,
                        toneMapped: false,
                    }));
                    mesh.renderOrder = fill ? 10 : 11;
                    mesh.position.set(cx, cy, 0);
                    mark.add(mesh);
                }
                panel(0, 0, o.w, o.h, true);
                for (const sign of [-1, 1]) {
                    panel((sign * o.w) / 2, 0, 38, o.h);
                    panel(0, (sign * o.h) / 2, o.w, 38);
                }
                if (o.door)
                    panel(o.w * 0.32, 0, o.w * 0.22, 46);
                g.add(mark);
            }
            return g;
        },
        dispose,
        close: () => {
            for (const item of [...shapes.values(), ...colors.values()])
                item.dispose();
            shapes.clear();
            colors.clear();
            grain.dispose();
            cloth.dispose();
        },
    };
}
