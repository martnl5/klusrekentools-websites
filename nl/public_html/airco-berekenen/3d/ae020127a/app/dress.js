import * as T from "/airco-berekenen/3d/ae020127a/lib/three/build/three.module.js";
import { badItem, inside } from "/airco-berekenen/3d/ae020127a/basis/geometry.js";
// Illustratief uitzicht achter het glas. Geen uitzicht of bezonning uit de invoer afgeleid.
export function makeWindow() {
    const cv = document.createElement("canvas");
    cv.width = 384;
    cv.height = 448;
    const g = cv.getContext("2d"), sky = g.createLinearGradient(0, 0, 0, 448);
    sky.addColorStop(0, '#a5d6ef');
    sky.addColorStop(.63, '#f8fcf8');
    sky.addColorStop(1, '#c7e4c4');
    g.fillStyle = sky;
    g.fillRect(0, 0, 384, 448);
    for (let i = 0; i < 70; i++) {
        const x = (i * 173) % 430 - 20, y = 284 + Math.sin(i * 17) * 32 + Math.cos(i * 13) * 24;
        g.fillStyle = i < 38 ? '#a0c69644' : '#7eb38b3b';
        g.beginPath();
        g.arc(x, y, 30 + i % 34, 0, Math.PI * 2);
        g.fill();
    }
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    return new T.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: .75, roughness: .36 });
}
export function dress(root, r, wood, block, shade, furnish) {
    const kitchen = r.calc.roomType === 1.1;
    const counter = kitchen && r.objects.find(o => o.kind === 2 && o.w >= 1200 && o.d >= 460 && o.h >= 600 && o.h <= 1200 && !badItem(r, o));
    furnish(root, counter ? { ...r, objects: r.objects.filter(o => o !== counter) } : r, wood, block, shade);
    const box = block.bind(null, root);
    if (counter) {
        const { x, z, w, d, h } = counter;
        const middle = x + w / 2, cz = z + d / 2, front = z + d;
        shade(root, middle, cz, w, d);
        box('#3c524d', middle, h / 2 - 24, cz, w - 40, h - 56, d - 60);
        box('#f3e7d6', middle, h - 24, cz, w, 48, d, 10);
        const n = Math.max(2, Math.round(w / 560));
        for (let j = 0; j < n; j++) {
            const cx = x + w / n * (j + .5);
            box('#577d72', cx, h / 2 + 12, front - 27, w / n - 10, h - 134, 32, 8);
            box('#e0b370', cx, h - 138, front - 6, 146, 12, 12, 5);
        }
        box('#343f46', x + w * .74, h + 4, cz, 500, 12, 400, 6);
        for (let i of [-1, 1])
            for (let j of [-1, 1]) {
                const ring = new T.Mesh(new T.TorusGeometry(72, 3, 6, 36), new T.MeshStandardMaterial({ color: '#b8bdbd' }));
                ring.position.set(x + w * .74 + i * 119, h + 11, cz + j * 95);
                ring.rotation.x = Math.PI / 2;
                root.add(ring);
            }
        box('#a2afb0', x + w * .24, h + 2, cz, 436, 8, 325, 6);
        box('#596e74', x + w * .24, h + 6, cz, 394, 6, 294, 6);
        if (r.h > h + 300) {
            box('#788685', x + w * .24, h + 132, cz - 190, 28, 270, 28, 9);
            box('#88999c', x + w * .24, h + 260, cz - 113, 28, 24, 178, 9);
        }
    }
    const sofa = r.objects.find(o => (o.kind === 0 || o.kind === 1) && !badItem(r, o));
    if (sofa) {
        const w = sofa.w + 660, d = sofa.kind === 0 ? 1610 : 1400, x = sofa.x - 330, z = sofa.z + sofa.d - (sofa.kind === 0 ? 840 : 125);
        if (inside(r, { x, z, w, d })) {
            box('#e3d5bb', x + w / 2, 5, z + d / 2, w, 9, d, 5).castShadow = false;
            for (const edge of [70, 94, 122, d - 70, d - 94, d - 122])
                box('#b59574', x + w / 2, 10, z + edge, w - 70, 2, edge % 2 ? 7 : 11).castShadow = false;
        }
    }
    // Small potted foliage only in a free part of an illustrated interior.
    const x = r.w - 520, z = r.d - 710;
    if (r.objects.length && r.h > 1550 && inside(r, { x: x - 385, z: z - 385, w: 770, d: 770 }) &&
        r.objects.every(o => o.x + o.w < x - 385 || o.x > x + 385 || o.z + o.d < z - 385 || o.z > z + 385) &&
        !r.holes.some(o => o.door && (o.wall === 4 || o.wall === 1 && o.x + o.w > z - 385))) {
        const plant = new T.Group();
        root.add(plant);
        plant.position.set(x, 0, z);
        const mesh = (geometry, color, y) => {
            const m = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, roughness: .8 }));
            m.position.y = y;
            m.castShadow = m.receiveShadow = true;
            plant.add(m);
            return m;
        };
        shade(plant, 0, 0, 390, 390);
        mesh(new T.CylinderGeometry(171, 129, 320, 28), '#ecdbc4', 160);
        mesh(new T.CylinderGeometry(157, 157, 8, 28), '#62442d', 321);
        for (let j = 0; j < 14; j++) {
            const length = 300 + j * 39, rad = 270 - j * 14, a = j * 2.39996;
            const to = new T.Vector3(rad * Math.cos(a), length, rad * Math.sin(a));
            const branch = mesh(new T.CylinderGeometry(5, 8, to.length(), 6), '#496744', 0);
            branch.position.copy(to).multiplyScalar(.5);
            branch.position.y += 320;
            branch.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().normalize());
            const leaf = mesh(new T.SphereGeometry(1, 9, 7), ['#3a7761', '#6b9964', '#447455'][j % 3], 0);
            leaf.scale.set(79, 152, 20);
            leaf.position.copy(to);
            leaf.position.y += 320;
            leaf.rotation.set(.72, a + .9, .4);
        }
    }
}
