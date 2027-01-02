// VAKMODULE warmtepomp. Eigen, merkloze modellen op ware maat. Voorzijde (uitblaas) = +Z, oorsprong onder in het midden.
import * as THREE from "/airco-berekenen/3d/ae020127a/lib/three/build/three.module.js";
import { RoundedBoxGeometry } from "/airco-berekenen/3d/ae020127a/lib/three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { contact } from "./build-site.js";
const T = THREE;
export function mats(M) {
  return (
    M._wp ||
    (M._wp = {
      body: M.std({ color: "#efeeea", roughness: 0.45, metalness: 0.06 }),
      face: M.std({ color: "#f4f3ef", roughness: 0.42, metalness: 0.06 }),
      front: M.std({ color: "#30363b", roughness: 0.5, metalness: 0.25 }),
      black: M.std({ color: "#111417", roughness: 0.6 }),
      guard: M.std({ color: "#3d454a", roughness: 0.42, metalness: 0.4 }),
      blade: M.std({
        color: "#8d979c",
        emissive: "#4a5256",
        emissiveIntensity: 0.3,
        roughness: 0.5,
        side: T.DoubleSide,
      }),
      rubber: M.std({ color: "#17191b", roughness: 0.95 }),
      rail: M.std({ color: "#9aa1a5", roughness: 0.4, metalness: 0.7 }),
      foam: M.std({ color: "#26292c", roughness: 0.95 }),
      copper: M.std({ color: "#b36b43", roughness: 0.32, metalness: 0.85 }),
      white: M.std({ color: "#f1f1ee", roughness: 0.35 }),
      seam: M.std({ color: "#a7a8a4", roughness: 0.6 }),
      concrete: M.std({ color: "#a5a29b", roughness: 0.92 }),
      fins: (() => {
        const c = M.cv(256, 256),
          g = c.getContext("2d");
        g.fillStyle = "#23282b";
        g.fillRect(0, 0, 256, 256);
        for (let x = 0; x < 256; x += 4) {
          g.fillStyle = x % 8 ? "#5b6468" : "#39424a";
          g.fillRect(x, 0, 2, 256);
        }
        for (let y = 12; y < 256; y += 32) {
          g.fillStyle = "rgba(15,18,20,.7)";
          g.fillRect(0, y, 256, 3);
        }
        return M.std({ map: M.tex(c, 1, 1, true), roughness: 0.55, metalness: 0.35 });
      })(),
    })
  );
}
const mesh = (g, geo, mat, x = 0, y = 0, z = 0) => {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
};
const rb = (w, h, d, r = 0.01) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const tube = (pts, r, mat, seg = 40) => {
  const c = new T.CatmullRomCurve3(
      pts.map((p) => new T.Vector3(...p)),
      false,
      "catmullrom",
      0.12,
    ),
    m = new T.Mesh(new T.TubeGeometry(c, seg, r, 10), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
};
export function outdoor(unit, M) {
  const { w, h, d } = unit.size,
    X = mats(M),
    G = new T.Group(),
    n = unit.fans,
    bh = h,
    R = Math.min((bh / n) * 0.41, w * 0.31),
    fx = -w * 0.5 + w * 0.07 + R + 0.02,
    fans = [];
  // kast: rug, zijpanelen, bovenplaat met overstek
  mesh(G, rb(w - 0.012, bh - 0.05, d - 0.155, 0.012), X.black, 0, bh / 2, -0.06);
  mesh(G, rb(0.02, bh - 0.05, d - 0.03, 0.008), X.body, -w / 2 + 0.01, bh / 2 - 0.005, 0);
  mesh(G, rb(0.02, bh - 0.05, d - 0.03, 0.008), X.body, w / 2 - 0.01, bh / 2 - 0.005, 0);
  mesh(G, rb(w, 0.032, d, 0.014), X.body, 0, bh - 0.016, 0);
  mesh(G, rb(w - 0.004, 0.03, d - 0.02, 0.008), X.body, 0, 0.02, 0);
  // voorplaat met ronde uitsparing(en)
  const s = new T.Shape(),
    a = w / 2 - 0.02,
    y0 = 0.035,
    y1 = bh - 0.033;
  s.moveTo(-a, y0);
  s.lineTo(a, y0);
  s.lineTo(a, y1);
  s.lineTo(-a, y1);
  s.lineTo(-a, y0);
  const cy = (i) => (n === 1 ? bh / 2 : bh * (i ? 0.735 : 0.265));
  for (let i = 0; i < n; i++) {
    const p = new T.Path();
    p.absarc(fx, cy(i), R, 0, Math.PI * 2, true);
    s.holes.push(p);
  }
  mesh(
    G,
    new T.ExtrudeGeometry(s, {
      depth: 0.018,
      bevelEnabled: true,
      bevelSize: 0.003,
      bevelThickness: 0.003,
      bevelSegments: 2,
      curveSegments: 64,
    }),
    X.face,
    0,
    0,
    d / 2 - 0.03,
  );
  for (let i = 0; i < n; i++) {
    const y = cy(i),
      z = d / 2 - 0.012;
    const sh = mesh(G, new T.CylinderGeometry(R, R * 0.97, 0.1, 64, 1, true), X.black, fx, y, z - 0.055);
    sh.rotation.x = Math.PI / 2;
    sh.material = X.shroud || (X.shroud = M.std({ color: "#1b1f22", roughness: 0.7, side: T.DoubleSide }));
    sh.castShadow = false;
    const disc = mesh(G, new T.CircleGeometry(R, 48), X.black, fx, y, z - 0.1);
    disc.castShadow = false;
    const f = new T.Group();
    f.position.set(fx, y, z - 0.062);
    G.add(f);
    fans.push(f);
    const hub = mesh(f, new T.CylinderGeometry(R * 0.2, R * 0.23, 0.045, 32), X.blade);
    hub.rotation.x = Math.PI / 2;
    for (let k = 0; k < 3; k++) {
      const g = new T.BufferGeometry(),
        p = [],
        ix = [],
        A = 12,
        B = 6;
      for (let q = 0; q <= A; q++)
        for (let r = 0; r <= B; r++) {
          const t = r / B,
            rad = R * (0.2 + t * 0.73),
            sweep = 0.55 * t * t,
            half = 0.34 + 0.3 * Math.sin(Math.PI * (t * 0.75 + 0.1)),
            u = (q / A - 0.5) * 2,
            an = (k * Math.PI * 2) / 3 + sweep + u * half;
          p.push(Math.cos(an) * rad, Math.sin(an) * rad, u * 0.024 * (1.2 - t * 0.5) + (1 - u * u) * 0.006);
        }
      for (let q = 0; q < A; q++)
        for (let r = 0; r < B; r++) {
          const c = q * (B + 1) + r;
          ix.push(c, c + 1, c + B + 1, c + 1, c + B + 2, c + B + 1);
        }
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      mesh(f, g, X.blade);
    }
    // beschermrooster: ringen en gebogen spaken
    for (let r = R * 0.16; r < R * 0.99; r += R * 0.082)
      mesh(G, new T.TorusGeometry(r, 0.0026, 4, 48), X.guard, fx, y, z + 0.004 + (1 - (r / R) ** 2) * 0.012);
    mesh(G, new T.TorusGeometry(R + 0.006, 0.012, 6, 56), X.front, fx, y, z + 0.003);
    mesh(G, new T.CylinderGeometry(R * 0.16, R * 0.16, 0.008, 32), X.guard, fx, y, z + 0.016).rotation.x =
      Math.PI / 2;
    for (let k = 0; k < 8; k++) {
      const an = (k * Math.PI) / 4 + 0.2,
        pts = [0.12, 0.4, 0.7, 1].map((t) => [
          fx + Math.cos(an + t * 0.5) * R * t,
          y + Math.sin(an + t * 0.5) * R * t,
          z + 0.006 + (1 - t * t) * 0.012,
        ]);
      G.add(tube(pts, 0.0036, X.guard, 14));
    }
  }
  // servicepaneel, naad, handgreep, lamellen
  const sx = fx + R + 0.035;
  mesh(G, new T.BoxGeometry(0.003, bh - 0.09, 0.004), X.seam, sx, bh / 2, d / 2 - 0.007);
  const px = (sx + a) / 2,
    pw = a - sx - 0.05;
  for (let i = 0; i < Math.floor((bh - 0.3) / 0.034); i++)
    mesh(G, rb(pw, 0.008, 0.012, 0.003), X.seam, px, 0.15 + i * 0.034, d / 2 - 0.004);
  for (let i = 0; i < 9; i++)
    for (const q of [-1, 1])
      mesh(G, rb(0.006, 0.012, d * 0.42, 0.003), X.front, q * (w / 2 + 0.001), bh * 0.56 + i * 0.026, -0.02);
  mesh(G, rb(0.008, 0.03, 0.13, 0.004), X.black, w / 2 + 0.001, bh * 0.42, 0.03);
  // verdamper achter en aan de zijkant, met draadrooster
  const fin = mesh(G, new T.PlaneGeometry(w - 0.06, bh - 0.1), X.fins, 0, bh / 2, -d / 2 + 0.012);
  fin.rotation.y = Math.PI;
  for (let x = -w / 2 + 0.06; x < w / 2 - 0.03; x += 0.06)
    mesh(G, new T.CylinderGeometry(0.0022, 0.0022, bh - 0.08, 5), X.guard, x, bh / 2, -d / 2 + 0.004);
  for (let y = 0.08; y < bh - 0.04; y += 0.11) {
    const m = mesh(G, new T.CylinderGeometry(0.0026, 0.0026, w - 0.05, 5), X.guard, 0, y, -d / 2 + 0.003);
    m.rotation.z = Math.PI / 2;
  }
  // aansluitingen
  for (const [i, y] of [
    [0, 0.12],
    [1, 0.2],
  ]) {
    const m = mesh(G, new T.CylinderGeometry(0.024, 0.024, 0.03, 6), X.copper, w * 0.36, y, -d / 2 - 0.005);
    m.rotation.x = Math.PI / 2;
  }
  G.userData.fans = fans;
  return G;
}
// Voet, demper of beugel onder het toestel. base = hoogte onderkant toestel boven het vlak.
export function support(unit, kind, base, M) {
  const { w, d } = unit.size,
    X = mats(M),
    G = new T.Group();
  if (kind === "beugel") {
    for (const x of [-w * 0.32, w * 0.32]) {
      mesh(G, rb(0.05, 0.62, 0.025, 0.004), X.rail, x, -0.12, -d / 2 - 0.185);
      mesh(G, rb(0.05, 0.045, d + 0.2, 0.004), X.rail, x, -0.055, -0.09);
      const b = mesh(G, rb(0.03, 0.03, 0.5, 0.004), X.rail, x, -0.24, -d * 0.5 + 0.04);
      b.rotation.x = -0.75;
      for (const z of [-d * 0.34, d * 0.34]) {
        mesh(G, new T.CylinderGeometry(0.026, 0.03, 0.03, 20), X.rubber, x, -0.017, z);
        mesh(G, new T.CylinderGeometry(0.007, 0.007, 0.02, 6), X.rail, x, 0.002, z);
      }
      for (const y of [0.12, -0.36]) {
        const q = mesh(G, new T.CylinderGeometry(0.011, 0.011, 0.012, 6), X.rail, x, y, -d / 2 - 0.17);
        q.rotation.x = Math.PI / 2;
      }
    }
    return G;
  }
  const bh = Math.max(0.05, base - 0.035);
  for (const x of [-w * 0.33, w * 0.33]) {
    const s = new T.Shape(
        [
          [-0.075, 0],
          [0.075, 0],
          [0.05, bh],
          [-0.05, bh],
        ].map((p) => new T.Vector2(...p)),
      ),
      g = new T.ExtrudeGeometry(s, {
        depth: d + 0.08,
        bevelEnabled: true,
        bevelSize: 0.004,
        bevelThickness: 0.004,
        bevelSegments: 2,
      });
    mesh(G, g, kind === "dak" ? X.concrete : X.rubber, x, -base, -(d + 0.08) / 2);
    mesh(G, rb(0.05, 0.014, d + 0.04, 0.003), X.rail, x, -base + bh + 0.008, 0);
    for (const z of [-d * 0.36, d * 0.36]) {
      mesh(G, new T.CylinderGeometry(0.022, 0.026, 0.022, 18), X.rubber, x, -0.012, z);
    }
  }
  if (kind === "dak") mesh(G, rb(w + 0.1, 0.012, d + 0.16, 0.004), X.rubber, 0, -base + 0.003, 0);
  else {
    const m = mesh(G, new T.BoxGeometry(w + 0.22, 0.05, d + 0.22), M.concrete(), 0, -base + 0.012, 0);
    m.castShadow = false;
  }
  const c = contact(w, d, 0.55);
  c.position.y = -base + (kind === "dak" ? 0.014 : 0.04);
  G.add(c);
  return G;
}
export function indoor(kind, spec, M) {
  const { w, h, d } = spec.size,
    X = mats(M),
    G = new T.Group();
  const copper = M.plain("leiding", { color: "#aa6139", roughness: 0.38, metalness: 0.63 });
  const run = (a, b) => {
    const v = b.clone().sub(a);
    const m = mesh(
      G,
      new T.CylinderGeometry(0.013, 0.013, v.length(), 10),
      copper,
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      (a.z + b.z) / 2,
    );
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
  };
  for (const sign of [-1, 1]) {
    const x = 0.073 * sign,
      z = -d * 0.24,
      y = spec.round ? h : 0,
      end = y + (spec.round ? 0.128 : -0.19),
      v = new T.Vector3(x, end, z);
    run(new T.Vector3(x, y, z), v);
    run(v, new T.Vector3(x, end, -d / 2 - (spec.round ? 0.14 : 0.05)));
    mesh(
      G,
      new T.CylinderGeometry(0.023, 0.023, 0.04, 10),
      M.plain("kraan" + sign, { color: sign > 0 ? "#41617c" : "#903430" }),
      x,
      (end + y) / 2,
      z,
    );
  }
  if (spec.round) {
    const r = w / 2;
    mesh(G, new T.CylinderGeometry(r, r, h - 0.1, 64), X.white, 0, h / 2, 0);
    const pts = [
      [0, h],
      [r * 0.55, h - 0.008],
      [r * 0.86, h - 0.028],
      [r, h - 0.06],
    ].map((p) => new T.Vector2(...p));
    mesh(G, new T.LatheGeometry(pts.reverse(), 64), X.body);
    mesh(G, new T.CylinderGeometry(r * 1.004, r * 1.004, 0.012, 64), X.seam, 0, h - 0.075, 0);
    mesh(G, new T.CylinderGeometry(r * 0.96, r * 0.96, 0.05, 48), X.front, 0, 0.025, 0);
    mesh(G, rb(0.15, 0.1, 0.03, 0.008), X.front, 0, h * 0.66, r - 0.008);
    mesh(G, new T.CylinderGeometry(0.028, 0.028, 0.01, 32), X.white, 0, h * 0.66, r + 0.008).rotation.x =
      Math.PI / 2;
    for (const x of [-0.12, 0.02, 0.14]) {
      mesh(G, new T.CylinderGeometry(0.015, 0.015, 0.12, 16), X.copper, x, h + 0.04, -0.05);
      mesh(G, new T.CylinderGeometry(0.021, 0.021, 0.025, 6), X.rail, x, h + 0.01, -0.05);
    }
    const c = contact(w, d, 0.5);
    c.position.y = 0.004;
    G.add(c);
    return G;
  }
  mesh(G, rb(w, h, d, 0.02), kind === "boiler" ? X.body : X.white, 0, h / 2, 0);
  mesh(G, rb(w * 0.985, 0.004, 0.004, 0.001), X.seam, 0, h * 0.24, d / 2);
  mesh(
    G,
    rb(kind === "boiler" ? w * 0.5 : w * 0.42, 0.05, 0.008, 0.004),
    X.front,
    0,
    h * (kind === "boiler" ? 0.13 : 0.72),
    d / 2,
  );
  const l = mesh(
    G,
    new T.CylinderGeometry(0.004, 0.004, 0.004, 12),
    M.plain("led", { color: "#59c48b", emissive: "#59c48b", emissiveIntensity: 1.5 }),
    w * 0.14,
    h * (kind === "boiler" ? 0.13 : 0.72),
    d / 2 + 0.005,
  );
  l.rotation.x = Math.PI / 2;
  if (kind === "boiler") mesh(G, new T.CylinderGeometry(0.05, 0.05, 0.5, 28), X.white, 0, h + 0.24, -0.02);
  return G;
}
