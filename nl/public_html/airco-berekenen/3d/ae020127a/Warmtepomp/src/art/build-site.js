import { houseDetail } from "./furnish.js";
// KERN · neutraal. Tekent de buitenruimte uit het site-model: gevel, dak, tuin, schuttingen, beplanting.
import * as THREE from "/airco-berekenen/3d/ae020127a/lib/three/build/three.module.js";
import { RoundedBoxGeometry } from "/airco-berekenen/3d/ae020127a/lib/three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { leafGeo, foliage, rng } from "./materials.js";
const HOUSE_DEPTH = 8.4;
export function worldUV(m) {
  // UV in meters, per vlak
  m.updateMatrixWorld(true);
  let g = m.geometry;
  if (g.index) g = m.geometry = g.toNonIndexed();
  const p = g.attributes.position,
    uv = new Float32Array(p.count * 2),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3(),
    n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    const T = [a, b, c];
    T.forEach((v, k) => v.fromBufferAttribute(p, i + k).applyMatrix4(m.matrixWorld));
    n.subVectors(b, a).cross(c.clone().sub(a)).normalize();
    const X = Math.abs(n.x),
      Y = Math.abs(n.y),
      Z = Math.abs(n.z);
    T.forEach((v, k) => {
      let u, w;
      if (Y > 0.9) {
        u = v.x;
        w = -v.z;
      } else if (X > Z && X > 0.7) {
        u = -v.z * Math.sign(n.x);
        w = v.y;
      } else {
        u = v.x * (Z ? Math.sign(n.z) || 1 : 1);
        w = Y > 0.1 ? Math.hypot(v.y, v.z) * Math.sign(v.y) : v.y;
      }
      uv[(i + k) * 2] = u;
      uv[(i + k) * 2 + 1] = w;
    });
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return m;
}
export const boxer =
  (group, uv = true) =>
  (w, h, d, mat, x, y, z, o = {}) => {
    const m = new THREE.Mesh(
      o.r ? new RoundedBoxGeometry(w, h, d, 1, o.r) : new THREE.BoxGeometry(w, h, d),
      mat,
    );
    m.position.set(x, y, z);
    if (o.ry) m.rotation.y = o.ry;
    if (o.rx) m.rotation.x = o.rx;
    if (o.rz) m.rotation.z = o.rz;
    m.castShadow = o.cast !== false;
    m.receiveShadow = true;
    if (mat.map && uv && o.uv !== false) {
      group.add(m);
      worldUV(m);
    } else group.add(m);
    return m;
  };
let blob = null;
export function contact(w, d, a = 0.5) {
  // zachte contactschaduw
  if (!blob) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.filter = "blur(11px)";
    g.fillStyle = "#000";
    g.fillRect(28, 28, 72, 72);
    blob = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.75, d * 1.75),
    new THREE.MeshBasicMaterial({
      map: blob,
      transparent: true,
      opacity: a,
      depthWrite: false,
      color: "#1a140c",
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 1;
  return m;
}
function interior(mats, warm) {
  const key = warm ? "_lit" : "_in";
  // kamer achter het glas: getekend, iets onscherp, zodat het raam diepte krijgt
  return (
    mats[key] ||
    (mats[key] = (() => {
      const N = 512,
        d = document.createElement("canvas");
      d.width = d.height = N;
      const g = d.getContext("2d", { willReadFrequently: true }),
        R = (c, x, y, w, h, r = 0) => {
          g.fillStyle = c;
          g.beginPath();
          g.roundRect(x, y, w, h, r);
          g.fill();
        };
      let q = g.createLinearGradient(0, 0, 0, N);
      q.addColorStop(0, "#a08b6c");
      q.addColorStop(0.72, "#7d6b52");
      q.addColorStop(0.73, "#5a4431");
      q.addColorStop(1, "#46331f");
      g.fillStyle = q;
      g.fillRect(0, 0, N, N);
      R("#e8dcc4", 0, 0, N, 26);
      R("#e6dbc6", 0, 366, N, 9);
      R("#ece3d2", 70, 120, 92, 74, 2);
      R("#6e8a72", 79, 129, 74, 56);
      R("#c79a5b", 79, 160, 74, 25);
      R("#4d6656", 40, 300, 250, 92, 18);
      R("#58735f", 52, 268, 226, 60, 16);
      R("#c98b4e", 66, 286, 52, 42, 10);
      R("#e9dfca", 206, 284, 54, 44, 10);
      R("#2f2118", 56, 388, 10, 18);
      R("#2f2118", 264, 388, 10, 18);
      R("#2c2620", 392, 196, 5, 200);
      R("#2c2620", 372, 394, 46, 6, 3);
      g.fillStyle = "#ffe3ae";
      g.beginPath();
      g.moveTo(370, 150);
      g.lineTo(420, 150);
      g.lineTo(438, 200);
      g.lineTo(352, 200);
      g.fill();
      q = g.createRadialGradient(395, 180, 10, 395, 180, 230);
      q.addColorStop(0, "rgba(255,222,160,.6)");
      q.addColorStop(1, "rgba(255,214,150,0)");
      g.fillStyle = q;
      g.fillRect(0, 0, N, N);
      R("#b9654a", 316, 372, 38, 36, 5);
      g.strokeStyle = "#4d7044";
      g.lineCap = "round";
      for (let k = 0; k < 13; k++) {
        const a = -Math.PI / 2 + (k - 6) * 0.2;
        g.lineWidth = 8 - Math.abs(k - 6) * 0.5;
        g.beginPath();
        g.moveTo(335, 374);
        g.quadraticCurveTo(
          335 + Math.cos(a) * 34,
          374 + Math.sin(a) * 60,
          335 + Math.cos(a) * 66,
          374 + Math.sin(a) * 82 + 12,
        );
        g.stroke();
      }
      const c = document.createElement("canvas");
      c.width = c.height = N;
      const e = c.getContext("2d", { willReadFrequently: true });
      e.filter = "blur(2.200px)";
      e.drawImage(d, 0, 0);
      e.filter = "none";
      e.fillStyle = "rgba(28,24,18,.34)";
      e.fillRect(0, 0, N, N);
      if (warm) {
        const light = e.createRadialGradient(185, 245, 16, 185, 245, 236);
        light.addColorStop(0, "rgba(255,221,141,.92)");
        light.addColorStop(0.52, "rgba(252,177,73,.50)");
        light.addColorStop(1, "rgba(245,157,48,.04)");
        e.fillStyle = light;
        e.fillRect(0, 0, N, N);
        e.fillStyle = "#654731";
        e.fillRect(182, 238, 6, 104);
        e.fillRect(151, 340, 68, 6);
        e.fillStyle = "#fff3ba";
        e.beginPath();
        e.moveTo(132, 252);
        e.lineTo(156, 187);
        e.lineTo(214, 187);
        e.lineTo(238, 252);
        e.fill();
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshBasicMaterial({ map: t });
    })())
  );
}
function addWindow(G, M, o, z, box) {
  const w = o.x1 - o.x0,
    h = o.y1 - o.y0,
    x = (o.x0 + o.x1) / 2,
    y = (o.y0 + o.y1) / 2,
    F = M.frame(),
    f = 0.06,
    zf = z - 0.14;
  const inn = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.7, h + 0.5), interior(M, o.lit));
  inn.position.set(x, y, z - 0.34);
  G.add(inn);
  const bar = (bw, bh, bx, by, dz = 0, m = F, t = 0.06) =>
    box(bw, bh, t, m, bx, by, zf + dz, { cast: false });
  bar(w, f, x, o.y1 - f / 2);
  bar(w, f, x, o.y0 + f / 2);
  bar(f, h, o.x0 + f / 2, y);
  bar(f, h, o.x1 - f / 2, y);
  const bead = M.plain("houtprofiel", { color: "#e1ddc6", roughness: 0.47 });
  for (const a of [-1, 1]) bar(0.042, h, x + a * (w / 2 - 0.022), y, 0.076, bead, 0.154);
  bar(w + 0.1, 0.058, x, o.y1 + 0.012, 0.08, bead, 0.175);
  if (o.kind === "window") {
    bar(w + 0.16, 0.055, x, o.y0 - 0.018, 0.176, M.stone(), 0.267);
    bar(w - 0.065, 0.045, x, o.y1 - 0.285, 0.047, F, 0.065);
    if (w > 1) {
      bar(0.036, h - 0.1, x, y, 0.048, F, 0.062);
    }
  }
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(w - f, h - f),
    M.plain("glas", {
      color: "#b9ccd3",
      roughness: 0.03,
      metalness: 0.25,
      transparent: true,
      opacity: 0.31,
      envMapIntensity: 2.4,
    }),
  );
  glass.position.set(x, y, zf);
  G.add(glass);
  if (o.kind === "door") {
    const D = M.plain("voordeur", { color: "#1d4a37", roughness: 0.45 });
    box(w - 0.12, h - 0.1, 0.05, D, x, y, zf - 0.01, { r: 0.008 });
    for (const k of [0, 1, 2])
      bar(
        w * 0.5,
        0.14,
        x,
        o.y0 + 0.95 + k * 0.38,
        0.03,
        M.plain("glasdeur", { color: "#a9bcc4", roughness: 0.1, metalness: 0.3 }),
        0.01,
      );
    box(0.03, 0.3, 0.05, M.zinc(), o.x1 - 0.2, y - 0.05, zf + 0.05, { r: 0.01 });
    return;
  }
  const n = o.kind === "window" ? (w > 1.4 ? 2 : 1) : Math.max(2, Math.round(w / 0.95));
  for (let i = 0; i < n; i++) {
    const a = o.x0 + f + ((w - 2 * f) / n) * i,
      b = a + (w - 2 * f) / n,
      s = o.kind === "window" ? 0.055 : 0.085,
      S = M.plain("pui", { color: "#21503c", roughness: 0.42 });
    if (o.kind === "window" && n > 1 && i) {
      bar(0.05, h - 2 * f, a, y, 0.005);
      continue;
    }
    bar(b - a, s, (a + b) / 2, o.y1 - f - s / 2, 0.02, S, 0.05);
    bar(b - a, s + (o.kind === "window" ? 0 : 0.04), (a + b) / 2, o.y0 + f + s / 2, 0.02, S, 0.05);
    bar(s, h - 2 * f, a + s / 2, y, 0.02, S, 0.05);
    bar(s, h - 2 * f, b - s / 2, y, 0.02, S, 0.05);
    if (o.kind !== "window" && i === 0)
      box(0.02, 0.16, 0.05, M.zinc(), b - 0.045, o.y0 + 1.05, zf + 0.07, { r: 0.008 });
  }
  if (o.kind === "window") {
    box(w + 0.1, 0.05, 0.17, M.stone(), x, o.y0 - 0.025, z + 0.02);
    if (o.y0 > 2.6) {
      const g = foliage({
        n: 1,
        geo: new THREE.PlaneGeometry(0.001, 0.001),
        cols: ["#fff"],
        place: () => ({ x, y, z }),
      });
      G.add(g);
      for (const s of [-1, 1]) {
        const C = new THREE.Mesh(
          new THREE.PlaneGeometry(w * 0.2, h - 0.1, 12, 1),
          M.plain("gordijn", { color: "#e9e2d4", roughness: 0.95, side: THREE.DoubleSide }),
        );
        const p = C.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 60) * 0.02);
        C.geometry.computeVertexNormals();
        C.position.set(x + s * w * 0.38, y, z - 0.2);
        G.add(C);
      }
    }
  }
}
function facade(G, M, mat, x0, x1, y0, y1, z, holes) {
  const s = new THREE.Shape(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ].map((p) => new THREE.Vector2(...p)),
  );
  for (const o of holes)
    s.holes.push(
      new THREE.Path(
        [
          [o.x0, o.y0],
          [o.x0, o.y1],
          [o.x1, o.y1],
          [o.x1, o.y0],
        ].map((p) => new THREE.Vector2(...p)),
      ),
    );
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false }), mat);
  m.position.z = z - 0.18;
  m.castShadow = m.receiveShadow = true;
  G.add(m);
  worldUV(m);
  return m;
}
function lintel(G, M, mat, o, z) {
  // rollaag: staande stenen boven de opening
  const w = o.x1 - o.x0 + 0.12,
    g = new THREE.PlaneGeometry(w, 0.21),
    m = new THREE.Mesh(g, mat),
    uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i) * w,
      v = uv.getY(i) * 0.21;
    uv.setXY(i, v + 0.005, u);
  }
  m.position.set((o.x0 + o.x1) / 2, o.y1 + 0.105, z + 0.004);
  m.receiveShadow = true;
  G.add(m);
}
// The opposite elevation is scenery only. Collision tests stay on the selected side.
function streetElevation(parent, M, s, depth, W, P, N) {
  const g = new THREE.Group(),
    b = boxer(g);
  const w = s.x1 - s.x0;
  const holes = [
    { kind: "door", x0: 0.45, x1: 1.45, y0: 0.02, y1: 2.3 },
    { kind: "window", x0: Math.max(1.95, w - 2.7), x1: w - 0.5, y0: 0.75, y1: 2.4, lit: true },
    { kind: "window", x0: 0.5, x1: 1.75, y0: 3.35, y1: 4.75 },
    { kind: "window", x0: w - 1.8, x1: w - 0.55, y0: 3.35, y1: 4.75, lit: true },
  ];
  facade(g, M, W, 0, w, 0, s.eaves, 0, holes);
  for (const o of holes) {
    addWindow(g, M, o, 0, b);
    lintel(g, M, W, o, 0);
  }
  b(1.46, 0.096, 0.53, M.zinc(), 0.96, 2.52, 0.23);
  b(1.38, 0.13, 0.43, M.stone(), 0.96, 0.008, 0.18);
  b(0.14, 0.28, 0.1, M.plain("porch", { color: "#fbe1af", emissive: "#e79949" }), 1.69, 1.81, 0.062);
  for (const x of s.type === "rij" ? [-N / 2, w + N / 2] : s.type === "twee" ? [w + N / 2] : []) {
    const windows = [0.81, 3.35].map((y) => ({
      kind: "window",
      x0: x - 0.38,
      x1: x + 0.38,
      y0: y,
      y1: y + 1.35,
    }));
    facade(g, M, P, x - N / 2, x + N / 2, 0, s.eaves, 0, windows);
    for (const window of windows) addWindow(g, M, window, 0, b);
  }
  g.rotation.y = Math.PI;
  g.position.set(s.x1, 0, -depth);
  parent.add(g);
}
export function buildSite(s, M, small, opt = {}) {
  const G = new THREE.Group(),
    box = boxer(G),
    clumps = [],
    cut = { links: [], rechts: [], achter: [] },
    N = s.type === "vrij" ? 0 : 1.3,
    W = M.wall(),
    P = M.wallPale(),
    hd = HOUSE_DEPTH;
  const L0 = s.type === "vrij" ? 0 : -N,
    R0 = s.type === "rij" ? s.w + N : s.w;
  const add = (m, sh = true) => {
    m.castShadow = m.receiveShadow = sh;
    G.add(m);
    return m;
  };
  const poly = (pts, mat) => {
    const g = new THREE.BufferGeometry(),
      v = [],
      tri =
        pts.length === 4 ? [0, 1, 2, 0, 2, 3] : pts.length === 5 ? [0, 1, 4, 1, 3, 4, 1, 2, 3] : [0, 1, 2];
    for (const i of tri) v.push(...pts[i]);
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    add(m);
    if (mat.map) worldUV(m);
    return m;
  };
  if (s.app) {
    houseDetail(G, box, M, s);
    for (const x of [-2.26, s.w + 2.26]) box(0.08, 8.8, 0.56, W, x, 1.35, -0.28);
    for (const y of [-3.04, 5.72]) box(s.w + 4.6, 0.09, 0.62, M.stone(), s.w / 2, y, -0.28);
    const a = -2.3,
      b = s.w + 2.3,
      side = [
        { kind: "window", x0: a + 0.5, x1: -0.5, y0: 0.7, y1: 2.35 },
        { kind: "window", x0: s.w + 0.5, x1: b - 0.5, y0: 0.7, y1: 2.35 },
      ],
      lay = [-2.9, 0, 2.9];
    const holes = lay.flatMap((y) =>
      [...s.openings, ...side].map((o) => ({ ...o, y0: o.y0 + y, y1: o.y1 + y })),
    );
    facade(G, M, W, a, b, -3.05, 5.75, 0, holes);
    holes.forEach((o) => {
      addWindow(G, M, o, 0, box);
      lintel(G, M, W, o, 0);
    });
    // Build the rear with the same reveals, glass, joinery and lintels.
    const rear = new THREE.Group(),
      rb = boxer(rear);
    const rearHoles = lay.flatMap((dy, j) =>
      [-1.12, s.w * 0.26, s.w * 0.74, s.w + 1.12].map((x, i) => ({
        kind: "window",
        x0: x - 0.604,
        x1: x + 0.604,
        y0: dy + 0.575,
        y1: dy + 2.165,
        lit: (i + 2 * j) % 3 === 1,
      })),
    );
    facade(rear, M, W, a, b, -3.05, 5.75, 0, rearHoles);
    for (const o of rearHoles) {
      addWindow(rear, M, o, 0, rb);
      lintel(rear, M, W, o, 0);
    }
    rear.rotation.y = Math.PI;
    rear.position.set(s.w, 0, -0.56);
    G.add(rear);
    const con = M.plain("balkonbeton", { color: "#c4c1ba", roughness: 0.85 }),
      dk = M.dark();
    for (const y of [-2.9, 0, 2.9]) {
      box(s.w + 0.16, 0.2, s.d + 0.04, con, s.w / 2, y - 0.1, s.d / 2);
      const H = 1.1,
        first = G.children.length;
      const bar = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.012, H - 0.12, 0.03),
        dk,
        Math.floor(s.w / 0.1),
      );
      const m4 = new THREE.Matrix4();
      for (let i = 0; i < bar.count; i++)
        bar.setMatrixAt(i, m4.makeTranslation(0.05 + i * 0.1, y + H / 2, s.d - 0.03));
      add(bar);
      box(s.w, 0.045, 0.06, dk, s.w / 2, y + H, s.d - 0.03);
      box(s.w, 0.03, 0.03, dk, s.w / 2, y + 0.06, s.d - 0.03);
      if (y === 0) G.userData.rail = G.children.slice(first);
    }
    for (const [x, k] of [
      [0, "links"],
      [s.w, "rechts"],
    ]) {
      const g = box(
        0.03,
        1.8,
        s.d - 0.05,
        M.plain("matglas", { color: "#dfe7e8", roughness: 0.5, transparent: true, opacity: 0.55 }),
        x,
        0.9,
        s.d / 2,
      );
      cut[k].push(g);
    }
    const t = M.paving("balkontegel", 0.4, 0.4, ["#8f8a82", "#99948b", "#88837b"], "#55514a");
    box(s.w, 0.02, s.d, t, s.w / 2, 0.01, s.d / 2);
    Object.assign(G.userData, { clumps, cut });
    return G;
  }
  // ---- grond met aardrand
  const thick = 0.22,
    gx0 = L0,
    gx1 = R0,
    ground = (x0, x1, z0, z1, mat, y = 0, h = 0.02) =>
      box(x1 - x0, h, z1 - z0, mat, (x0 + x1) / 2, y - h / 2, (z0 + z1) / 2, { cast: false });
  box(
    gx1 - gx0,
    thick,
    s.d + hd * (s.type === "rij" ? 0 : 1) + (s.front ? 1.7 : 0),
    M.plain("aarde", { color: "#6a5a49", roughness: 1 }),
    (gx0 + gx1) / 2,
    -thick / 2 - 0.02,
    s.type === "rij" ? (s.d + (s.front ? 1.7 : 0)) / 2 : (s.d - hd + (s.front ? 1.7 : 0)) / 2,
    { cast: false },
  );
  const grass = M.grass(),
    pave = M.concrete(),
    tz = s.front ? 0 : (s.ext ? s.ext.z : 0) + Math.min(2.4, s.d * 0.38);
  if (gx0 < 0) ground(gx0, 0, 0, s.d, grass, -0.004);
  if (gx1 > s.w) ground(s.w, gx1, 0, s.d, grass, -0.004);
  if (s.front) {
    const k = M.paving(
      "klinker",
      0.21,
      0.105,
      ["#7d4a3a", "#8a5342", "#70463a", "#93604e"],
      "#4a4038",
      0.5,
      6,
      12,
    );
    ground(s.x0 + 0.3, s.x0 + 1.6, 0, s.d, k, 0.004);
    ground(0, s.x0 + 0.3, 0, s.d, grass);
    ground(s.x0 + 1.6, s.w, 0, s.d, grass);
    ground(gx0, gx1, s.d, s.d + 0.12, M.stone(), 0.02, 0.05);
    ground(
      gx0,
      gx1,
      s.d + 0.12,
      s.d + 1.7,
      M.paving("stoep", 0.3, 0.3, ["#9d9a93", "#a6a39c", "#94918a"], "#605d57", 0, 6, 6),
      0,
    );
    if (s.type !== "rij") {
      ground(s.x1, s.w, -hd, 0, pave);
      if (s.x0) ground(0, s.x0, -hd, 0, grass);
    }
  } else {
    ground(0, s.w, 0, tz, pave);
    ground(0, s.w, tz, s.d, grass);
    if (s.type !== "rij") ground(s.x1, s.w, -hd, 0, pave);
    if (s.x0) ground(0, s.x0, -hd, 0, pave);
  }
  // ---- huis
  const holes = s.openings.filter((o) => !o.z),
    walls = [[s.x0, s.x1, W, holes]];
  if (s.type !== "vrij") walls.push([-N, s.x0, P, []]);
  if (s.type === "rij") walls.push([s.w, s.w + N, P, []]);
  for (const [a, b, m, h] of walls) facade(G, M, m, a, b, 0, s.eaves, 0, h);
  for (const o of holes) {
    addWindow(G, M, { ...o, lit: o.y0 > 3 }, 0, box);
    lintel(G, M, W, o, 0);
  }
  const hx0 = s.type === "vrij" ? s.x0 : -N,
    hx1 = s.type === "rij" ? s.w + N : s.x1,
    mz = -hd / 2;
  streetElevation(G, M, s, hd, W, P, N);
  houseDetail(G, box, M, s);
  box(hx1 - hx0, 0.24, hd, W, (hx1 + hx0) / 2, -0.12, -hd / 2);
  for (const y of [2.67, 5.32]) box(hx1 - hx0, 0.11, hd - 0.22, M.stone(), (hx1 + hx0) / 2, y, -hd / 2);
  const gm = (m) => {
    if (!m._ds) {
      m._ds = m.clone();
      m._ds.side = THREE.DoubleSide;
    }
    return m._ds;
  };
  {
    const b = new THREE.Shape(
      [
        [0, 0],
        [hd, 0],
        [hd, s.eaves],
        [hd / 2, s.ridge],
        [0, s.eaves],
      ].map((p) => new THREE.Vector2(...p)),
    );
    const put = (x, mat) => {
      const m = new THREE.Mesh(new THREE.ShapeGeometry(b), gm(mat));
      m.rotation.y = Math.PI / 2;
      m.position.set(x, 0, 0);
      add(m);
      if (mat.userData.eigenUV) {
        const uv = m.geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++)
          uv.setXY(i, uv.getX(i) * mat.userData.eigenUV, uv.getY(i) * mat.userData.eigenUV);
      } else if (mat.map) worldUV(m);
    };
    put(hx1, s.type === "rij" ? P : W);
    put(hx0, s.type === "vrij" ? W : P);
  }
  const slope = (a, b, mat, pale) => {
    for (const f of [1, -1]) {
      const ov = 0.38,
        k = (s.ridge - s.eaves) / (hd / 2),
        ez = f > 0 ? ov : -hd - ov,
        ey = s.eaves - k * ov,
        m = new THREE.Mesh(new THREE.BufferGeometry(), mat),
        v =
          f > 0
            ? [
                [a, ey, ez],
                [b, ey, ez],
                [b, s.ridge, mz],
                [a, s.ridge, mz],
              ]
            : [
                [b, ey, ez],
                [a, ey, ez],
                [a, s.ridge, mz],
                [b, s.ridge, mz],
              ];
      const pos = [],
        uv = [],
        len = Math.hypot(hd / 2 + ov, s.ridge - ey);
      for (const i of [0, 1, 2, 0, 2, 3]) {
        pos.push(...v[i]);
        uv.push(v[i][0], i < 2 ? 0 : len);
      }
      m.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      m.geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      m.geometry.computeVertexNormals();
      add(m);
    }
  };
  const slate = s.type === "vrij",
    rm = M.roof(slate),
    rp =
      rm._p ||
      (rm._p = Object.assign(rm.clone(), {
        color: new THREE.Color("#aeb6bc"),
        emissive: new THREE.Color("#817466"),
        emissiveIntensity: 0.68,
      })),
    e = s.type === "vrij" ? 0.18 : 0;
  slope(s.x0 - e, s.x1 + (s.type === "rij" ? 0 : 0.18), rm);
  if (s.type !== "vrij") slope(-N, s.x0, rp);
  if (s.type === "rij") slope(s.w, s.w + N, rp);
  for (let x = hx0; x < hx1; x += 0.33) {
    const t = new THREE.Mesh(
      M._rg || (M._rg = new THREE.CylinderGeometry(0.11, 0.12, 0.35, 10, 1, true, -1.7, 3.4)),
      rm,
    );
    t.rotation.set(0, 0, Math.PI / 2);
    t.rotation.order = "XYZ";
    t.position.set(x + 0.16, s.ridge - 0.03, mz);
    t.rotation.x = (Math.PI / 2) * 0;
    add(t);
  }
  const k = (s.ridge - s.eaves) / (hd / 2),
    gy = s.eaves - k * 0.38;
  const trim = M.plain("daklijst", { color: "#ebe4cf", roughness: 0.63 });
  for (const side of [1, -1]) {
    const z = side === 1 ? 0.32 : -hd - 0.32;
    box(hx1 - hx0 + 0.06, 0.116, 0.099, trim, (hx1 + hx0) / 2, gy - 0.113, z - 0.026 * side);
    box(hx1 - hx0, 0.065, 0.37, M.dark(), (hx1 + hx0) / 2, gy - 0.12, z - side * 0.16);
    for (const x of [hx0, hx1])
      box(
        0.12,
        0.17,
        Math.hypot(hd / 2 + 0.38, s.ridge - gy),
        trim,
        x,
        (s.ridge + gy) / 2 - 0.049,
        mz + (side * (hd / 2 + 0.38)) / 2,
        { rx: side * Math.atan(k) },
      );
  }
  // Party-wall flashing follows both pitches. A separate downpipe marks each party line.
  for (const x of s.type === "rij" ? [0, s.w] : s.type === "twee" ? [0] : []) {
    for (const side of [-1, 1]) {
      box(
        0.112,
        0.09,
        Math.hypot(hd / 2 + 0.38, s.ridge - gy),
        M.zinc(),
        x,
        (s.ridge + gy) / 2 + 0.049,
        mz + (side * (hd / 2 + 0.38)) / 2,
        { rx: side * Math.atan(k) },
      );
      const z = side === 1 ? 0.051 : -hd - 0.051;
      box(0.14, gy, 0.082, trim, x, gy / 2, z);
      box(0.071, gy, 0.072, M.zinc(), x, gy / 2, z + 0.065 * side);
    }
  }
  for (const dir of [-1, 1]) {
    const x = dir === 1 ? hx1 : hx0;
    for (const z of [-2.4, -5.95]) {
      box(0.08, 1.36, 1.02, trim, x + dir * 0.018, 4.03, z);
      box(
        0.036,
        1.22,
        0.91,
        M.plain("gableGlass", { color: "#475651", roughness: 0.24 }),
        x + dir * 0.074,
        4.03,
        z,
      );
      box(0.05, 0.05, 0.97, trim, x + dir * 0.1, 4.29, z);
      box(0.2, 0.07, 1.16, M.stone(), x + dir * 0.06, 3.33, z);
    }
  }
  const edgeCount = Math.ceil((hx1 - hx0) / 0.3);
  const lips = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.092, 0.092, 0.13, 7, 1, true, -1.45, 2.9),
    M.plain(slate ? "slateEdge" : "panrand", {
      color: slate ? "#333d47" : "#944b31",
      side: THREE.DoubleSide,
    }),
    edgeCount,
  );
  for (let i = 0; i < edgeCount; i++)
    lips.setMatrixAt(
      i,
      new THREE.Matrix4()
        .makeRotationX(-Math.PI / 2 + 0.69)
        .setPosition(hx0 + ((i + 0.5) * (hx1 - hx0)) / edgeCount, gy + 0.024, 0.326),
    );
  add(lips);
  // A set-back dormer, integrated flashing and fascia on the garden elevation.
  if (!opt.solar && s.type === "twee" && s.x1 - s.x0 >= 4) {
    const glass = M.plain("roofGlass", {
      color: "#30474d",
      metalness: 0.37,
      roughness: 0.16,
      envMapIntensity: 1.55,
    });
    const angle = Math.atan(k),
      sa = Math.sin(angle),
      ca = Math.cos(angle);
    const rotation = { rx: angle - Math.PI / 2 };
    for (const dir of [-1, 1]) {
      const x = (s.x0 + s.x1) / 2 + dir * 1.14;
      const panel = (w, h, mat, t, offset) =>
        box(w, h, 0.072, mat, x, s.eaves + sa * t + ca * offset, -ca * t + sa * offset, rotation);
      panel(1.11, 1.58, M.zinc(), 2.33, 0.08);
      panel(0.96, 1.4, trim, 2.33, 0.124);
      panel(0.86, 1.3, glass, 2.33, 0.143);
      panel(0.93, 0.05, trim, 2.59, 0.182);
    }
  } else if (!opt.solar && s.x1 - s.x0 >= 4) {
    const x = (s.x0 + s.x1) / 2 + 0.24,
      y = 6.85,
      z = -0.93;
    const wood = M.planks("dakkapel", "#36574b", 0.116),
      rim = M.plain("ivory", { color: "#efe5cf", roughness: 0.52 });
    const pane = M.plain("dakglas", {
      color: "#354b46",
      roughness: 0.18,
      metalness: 0.32,
      envMapIntensity: 1.75,
    });
    box(2.4, 1.34, 1.74, wood, x, y, z - 0.87);
    box(2.64, 0.145, 2.01, rim, x, y + 0.69, z - 0.865);
    box(2.68, 0.04, 2.06, M.zinc(), x, y + 0.775, z - 0.865);
    box(2.36, 0.083, 0.15, rim, x, y - 0.499, z + 0.054);
    for (let i = -1; i <= 1; i++) {
      const center = x + 0.705 * i;
      box(0.685, 1, 0.088, rim, center, y + 0.048, z + 0.031);
      box(0.59, 0.89, 0.06, pane, center, y + 0.052, z + 0.066);
      box(0.59, 0.037, 0.036, rim, center, y + 0.27, z + 0.1);
      box(0.26, 0.018, 0.045, M.zinc(), center, y - 0.337, z + 0.117);
      for (const side of [-1, 1])
        box(
          0.06,
          0.778,
          0.024,
          M.plain("dakgordijn", { color: "#887f67" }),
          center + 0.257 * side,
          y + 0.016,
          z + 0.096,
        );
    }
    for (const a of [-1, 1]) box(0.072, 1.34, 0.075, rim, x + 1.175 * a, y, z + 0.016);
  }
  // Slim window and tile details on the neighbouring end wall.
  for (const x of s.type === "rij" ? [-0.67, s.w + 0.67] : s.type === "twee" ? [-0.67] : []) {
    for (const y of [1.5, 4.0]) {
      box(0.68, 1.3, 0.068, trim, x, y, 0.025);
      box(
        0.57,
        1.19,
        0.035,
        M.plain("neighbourglass", { color: "#384b42", metalness: 0.28, roughness: 0.34 }),
        x,
        y,
        0.072,
      );
      box(0.57, 0.043, 0.033, trim, x, y + 0.279, 0.093);
      box(0.78, 0.069, 0.17, M.stone(), x, y - 0.68, 0.033);
    }
  }
  if (!s.front && !s.ext) {
    const x = s.x0 + 2.013;
    box(0.11, 0.24, 0.1, M.dark(), x, 1.82, 0.05);
    box(
      0.1,
      0.158,
      0.085,
      M.plain("amber", { color: "#f8dda6", emissive: "#794916", emissiveIntensity: 0.75 }),
      x,
      1.82,
      0.116,
      { r: 0.012 },
    );
    for (const a of [-1, 1]) box(0.128, 0.025, 0.115, M.dark(), x, 1.82 + 0.091 * a, 0.12);
  }
  if (s.obstacles.length && s.d > tz + 2.7) {
    const x = s.w - 1.66;
    for (let z = tz + 0.3; z < s.d - 2.24; z += 0.61)
      box(0.53, 0.04, 0.48, M.plain("stapsteen", { color: "#b0a392", roughness: 0.94 }), x, 0.015, z, {
        r: 0.013,
      });
  }

  {
    const g = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, hx1 - hx0, 12, 1, true, 0, Math.PI),
      gm(M.zinc()),
    );
    g.rotation.set(0, 0, Math.PI / 2);
    g.rotation.z = Math.PI / 2;
    g.rotation.y = 0;
    g.rotation.x = Math.PI;
    g.position.set((hx0 + hx1) / 2, gy - 0.02, 0.42);
    add(g);
    box(hx1 - hx0, 0.2, 0.03, M.frame(), (hx0 + hx1) / 2, gy + 0.02, 0.34);
    box(hx1 - hx0, 0.03, 0.36, M.frame(), (hx0 + hx1) / 2, gy - 0.08, 0.17);
  }
  {
    const x = s.x1 - 0.09,
      base = s.ext ? s.ext.h : 0,
      d = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, gy - base - 0.1, 14), M.zinc());
    d.position.set(x, (gy + base) / 2 - 0.05, 0.06);
    add(d);
    for (const y of [0.5, 2.4, 4.3]) if (y > base) box(0.1, 0.03, 0.1, M.zinc(), x, y, 0.05);
  }
  box(0.62, 1.1, 0.62, W, s.x0 + 1, s.ridge + 0.15, mz - 0.5);
  box(0.7, 0.06, 0.7, M.stone(), s.x0 + 1, s.ridge + 0.73, mz - 0.5);
  if (opt.solar) {
    const pv = M.plain("pv", { color: "#141b26", roughness: 0.18, metalness: 0.5, envMapIntensity: 1.6 }),
      a = Math.atan2(s.ridge - s.eaves, hd / 2),
      n = Math.floor((s.x1 - s.x0 - 0.6) / 1.16);
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < n; i++) {
        const t = 0.9 + r * 1.78,
          y = s.eaves + Math.sin(a) * t + 0.09 * Math.cos(a),
          z = -Math.cos(a) * t + 0.09 * Math.sin(a);
        box(1.12, 1.72, 0.035, pv, s.x0 + 0.3 + (s.x1 - s.x0 - 0.6 - n * 1.16) / 2 + 0.58 + i * 1.16, y, z, {
          rx: -(Math.PI / 2 - a),
        });
        box(
          1.1,
          0.01,
          0.037,
          M.zinc(),
          s.x0 + 0.3 + (s.x1 - s.x0 - 0.6 - n * 1.16) / 2 + 0.58 + i * 1.16,
          y,
          z,
          { rx: -(Math.PI / 2 - a) },
        );
      }
  }
  if (s.ext) {
    const x = s.ext,
      hx = s.openings.filter((o) => o.z);
    facade(G, M, W, x.x0, x.x1, 0, x.h, x.z, hx);
    hx.forEach((o) => {
      addWindow(G, M, o, x.z, box);
      lintel(G, M, W, o, x.z);
    });
    for (const q of [x.x0 + 0.05, x.x1 - 0.05]) box(0.1, x.h, x.z - 0.14, W, q, x.h / 2, (x.z - 0.14) / 2);
    box(
      x.x1 - x.x0,
      0.1,
      x.z,
      M.plain("epdm", { color: "#3a3d3f", roughness: 0.85 }),
      (x.x0 + x.x1) / 2,
      x.h - 0.02,
      x.z / 2,
    );
    const T = M.zinc();
    box(x.x1 - x.x0 + 0.06, 0.14, 0.06, T, (x.x0 + x.x1) / 2, x.h + 0.04, x.z);
    for (const q of [x.x0, x.x1]) box(0.06, 0.14, x.z, T, q, x.h + 0.04, x.z / 2);
  }
  if (!s.front) {
    const x = s.x1 - 0.28,
      z = (s.ext ? s.ext.z : 0) + 0.32;
    box(0.2, 0.012, 0.2, M.dark(), x, 0.004, z, { cast: false });
    for (let i = -2; i < 3; i++) box(0.15, 0.004, 0.012, M.zinc(), x, 0.012, z + i * 0.032, { cast: false });
  }
  if (!s.front && !s.ext) {
    const lx = s.x0 + 2.12;
    box(0.09, 0.22, 0.09, M.dark(), lx, 1.95, 0.06, { r: 0.01 });
  }
  // ---- schuttingen, hagen
  const wood = M.planks("schutting", "#8d7760", 0.145),
    post = M.planks("paal", "#6f5b47", 0.2);
  const fence = (id, x0, z0, x1, z1, h = 1.8) => {
    const g = new THREE.Group();
    G.add(g);
    cut[id].push(g);
    const b = boxer(g),
      len = Math.hypot(x1 - x0, z1 - z0),
      alongX = z0 === z1,
      n = Math.max(1, Math.round(len / 1.86));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      b(0.07, h + 0.08, 0.07, post, x0 + (x1 - x0) * t, (h + 0.08) / 2, z0 + (z1 - z0) * t);
    }
    b(alongX ? len : 0.025, h - 0.06, alongX ? 0.025 : len, wood, (x0 + x1) / 2, h / 2 + 0.02, (z0 + z1) / 2);
    for (const y of [0.35, h - 0.3])
      b(alongX ? len : 0.045, 0.07, alongX ? 0.045 : len, post, (x0 + x1) / 2, y, (z0 + z1) / 2);
    b(alongX ? len : 0.09, 0.03, alongX ? 0.09 : len, post, (x0 + x1) / 2, h + 0.02, (z0 + z1) / 2);
  };
  const greens = ["#5f7f3c", "#4f6e33", "#6f8f48", "#7d9a55", "#456230"],
    leaf = leafGeo(0.106, 0.065),
    K = small ? 0.26 : 0.42;
  const hedge = (id, x0, z0, x1, z1, h, t = 0.42) => {
    const len = Math.hypot(x1 - x0, z1 - z0),
      ax = z0 === z1,
      g = new THREE.Group();
    G.add(g);
    if (id) cut[id].push(g);
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(ax ? len : t * 0.8, h * 0.94, ax ? t * 0.8 : len),
      M.plain("haagkern", { color: "#2f4022", roughness: 1 }),
    );
    core.position.set((x0 + x1) / 2, h * 0.47, (z0 + z1) / 2);
    core.castShadow = core.receiveShadow = true;
    g.add(core);
    const want = len * (h * 2 + t) * 620 * K,
      cap = small ? 1350 : 1950,
      grow = Math.min(1.55, Math.sqrt(Math.max(1, want / cap)));
    g.add(
      foliage({
        n: Math.round(Math.min(want, cap)),
        geo: leaf,
        cols: greens,
        seed: (len * 10) | 0,
        place: (r) => {
          const u = r() * len,
            q = r() * (2 * h + t);
          let y,
            v,
            o = {};
          if (q < h) {
            y = q;
            v = -t / 2;
            o = { rx: 0.5 + r() * 0.7, ry: ax ? Math.PI : -Math.PI / 2 };
          } else if (q < 2 * h) {
            y = q - h;
            v = t / 2;
            o = { rx: 0.5 + r() * 0.7, ry: ax ? 0 : Math.PI / 2 };
          } else {
            y = h;
            v = q - 2 * h - t / 2;
            o = {};
          }
          const j = (r() - 0.5) * 0.07;
          o.ry = (o.ry ?? r() * 6.28) + (r() - 0.5) * 1.7;
          return {
            x: ax ? x0 + u : x0 + v + j,
            y: y + (r() - 0.5) * 0.04,
            z: ax ? z0 + v + j : z0 + u,
            l: 0.62 + (0.45 * y) / h,
            s: grow * (0.7 + r() * 0.7),
            ...o,
          };
        },
      }),
    );
  };
  if (s.front) {
    hedge(null, s.x0 + 1.75, s.d - 0.28, s.w - 0.05, s.d - 0.28, 0.75);
    hedge("rechts", s.w - 0.22, 0.5, s.w - 0.22, s.d - 0.5, 0.75);
    if (s.x0 < 0.1) hedge("links", 0.16, 0.5, 0.16, s.d - 0.1, 0.75, 0.3);
  } else {
    const z0 = s.type === "vrij" ? -hd : 0;
    if (s.type === "vrij") {
      hedge("links", 0.22, -hd, 0.22, s.d, 1.8, 0.44);
      hedge("rechts", s.w - 0.22, -hd, s.w - 0.22, s.d, 1.8, 0.44);
      hedge("achter", 0.4, s.d - 0.2, s.w - 0.4, s.d - 0.2, 1.8, 0.4);
    } else {
      fence("links", 0, 0.02, 0, s.d);
      fence("rechts", s.w, s.type === "twee" ? -hd : 0.02, s.w, s.d);
      fence("achter", 0, s.d, s.w, s.d);
    }
  }
  for (const o of s.obstacles) {
    ground(o.x0 - 0.06, o.x1 + 0.06, o.z0 - 0.06, o.z1 + 0.06, pave, 0.014);
    const g = new THREE.Group();
    G.add(g);
    g.userData.shed = true;
    cut.achter.push(g);
    const b = boxer(g),
      w = o.x1 - o.x0,
      d = o.z1 - o.z0,
      pl = M.planks("schuur", "#5d5146", 0.17),
      cx = (o.x0 + o.x1) / 2,
      cz = (o.z0 + o.z1) / 2;
    b(w, o.h - 0.1, d, pl, cx, o.h / 2 - 0.02, cz);
    b(w + 0.24, 0.1, d + 0.24, M.plain("schuurdak", { color: "#33373a", roughness: 0.8 }), cx, o.h, cz);
    b(w + 0.27, 0.05, d + 0.27, M.zinc(), cx, o.h + 0.03, cz);
    const D = M.planks("schuurdeur", "#80705e", 0.12);
    b(0.85, 1.95, 0.04, D, cx - 0.45, 1, o.z0 - 0.02);
    b(0.03, 0.14, 0.05, M.zinc(), cx - 0.12, 1.02, o.z0 - 0.06, { r: 0.008 });
    b(
      0.7,
      0.5,
      0.03,
      M.plain("glasdeur", { color: "#a9bcc4", roughness: 0.1, metalness: 0.3 }),
      cx + 0.55,
      1.55,
      o.z0 - 0.01,
    );
    b(0.78, 0.05, 0.05, M.frame(), cx + 0.55, 1.82, o.z0 - 0.02);
    b(0.78, 0.05, 0.05, M.frame(), cx + 0.55, 1.28, o.z0 - 0.02);
  }
  // ---- beplanting in groepjes, zodat een groep kan wijken voor een voorwerp
  const clump = (x, z, r, build) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    build(g);
    G.add(g);
    clumps.push({ g, x, z, r });
  };
  const shrub = (x, z, h, R, cols, seed, bloom) =>
    clump(x, z, R, (g) => {
      const core = foliage({
        n: 12,
        geo: new THREE.IcosahedronGeometry(1, 0),
        cols,
        seed: seed + 9,
        place: (r, i) => ({
          x: R * 0.42 * Math.cos(i * 2.4),
          y: h * (0.33 + 0.34 * r()),
          z: R * 0.42 * Math.sin(i * 2.4),
          s: R * (0.44 + r() * 0.19),
        }),
      });
      g.add(core);
      const f = foliage({
        n: Math.round(Math.min(0.27, R * h) * 3430 * K),
        geo: leaf,
        cols,
        seed,
        place: (r) => {
          const a = r() * 6.28,
            u = Math.acos(1 - r() * 1.75),
            k = 0.62 + 0.4 * Math.sqrt(r()),
            wob = 1 + 0.16 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(u * 5 + seed);
          return {
            x: Math.cos(a) * Math.sin(u) * R * k * wob,
            y: Math.max(0.03, h * 0.5 + Math.cos(u) * h * 0.5 * k * wob),
            z: Math.sin(a) * Math.sin(u) * R * k * wob,
            rx: u - 0.5 + r() * 0.5,
            ry: -a + Math.PI / 2 + (r() - 0.5),
            l: 0.45 + 0.6 * k * (0.55 + 0.45 * Math.cos(u)),
          };
        },
      });
      g.add(f);
      if (bloom)
        g.add(
          foliage({
            n: Math.round(46 * R * 3),
            geo: new THREE.IcosahedronGeometry(0.028, 0),
            cols: bloom,
            seed: seed + 3,
            rough: 0.9,
            place: (r) => {
              const a = r() * 6.28,
                u = r() * 1.2;
              return {
                x: Math.cos(a) * Math.sin(u) * R,
                y: h * 0.5 + Math.cos(u) * h * 0.53,
                z: Math.sin(a) * Math.sin(u) * R,
                s: 0.7 + r() * 0.8,
              };
            },
          }),
        );
      const c = contact(R * 1.7, R * 1.7, 0.5);
      c.position.y = 0.024;
      g.add(c);
    });
  const blade = new THREE.PlaneGeometry(0.011, 1, 1, 5);
  {
    const p = blade.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) + 0.5;
      p.setXYZ(i, p.getX(i) * (1 - t * 0.85), t - t * t * t * 0.28, t * t * 0.42);
    }
    blade.computeVertexNormals();
  }
  const reed = (x, z, h, seed, cols = ["#8c9a55", "#a3a868", "#75874a", "#b9b27c"]) =>
    clump(x, z, h * 0.4, (g) => {
      g.add(
        foliage({
          n: Math.round(330 * K + 60),
          geo: blade,
          cols,
          seed,
          place: (r) => {
            const a = r() * 6.28,
              q = r() * 0.1;
            return {
              x: Math.cos(a) * q,
              y: 0,
              z: Math.sin(a) * q,
              rx: (r() - 0.3) * 0.5,
              ry: -a + Math.PI / 2,
              rz: 0,
              s: h * (0.6 + r() * 0.5),
            };
          },
        }),
      );
      const c = contact(0.5, 0.5, 0.45);
      c.position.y = 0.006;
      g.add(c);
    });
  const lawn = (x0, x1, z0, z1) => {
    const n = Math.round((x1 - x0) * (z1 - z0) * (small ? 260 : 900));
    if (n < 10) return;
    const tuft = new THREE.BufferGeometry();
    tuft.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [
          -0.006, 0, 0, 0.006, 0, 0, 0.004, 0.05, 0.012, 0.012, 0, 0.008, 0.022, 0, 0.004, 0.024, 0.04, -0.01,
          -0.016, 0, -0.006, -0.006, 0, -0.01, -0.018, 0.042, -0.016,
        ],
        3,
      ),
    );
    tuft.setAttribute("normal", new THREE.Float32BufferAttribute(Array(9).fill([0, 1, 0]).flat(), 3));
    const f = foliage({
      n,
      geo: tuft,
      cols: ["#6d8a43", "#5d7a39", "#7e9850", "#8ba05a"],
      seed: 5,
      shadow: false,
      rough: 1,
      place: (r) => ({
        x: x0 + r() * (x1 - x0),
        y: 0,
        z: z0 + r() * (z1 - z0),
        rx: (r() - 0.5) * 0.5,
        rz: (r() - 0.5) * 0.5,
        s: 0.6 + r() * 0.6,
      }),
    });
    G.add(f);
    G.userData.lawn = f;
  };
  if (s.front) {
    lawn(s.x0 + 1.65, s.w - 0.4, 0.5, s.d - 0.5);
    const y = s.d;
    shrub(s.w - 0.75, y - 0.95, 0.7, 0.38, greens, 4, ["#d8dbe8", "#b9bfe0", "#e9e6f0"]);
    reed(s.x0 + 2.0, y - 0.85, 0.75, 8);
    ground(s.x0 + 1.6, s.w - 0.4, 0, 0.3, M.soil(), 0.008);
    lawn(Math.min(0, gx0) + 0.02, s.x0 + 0.28, 0.05, s.d - 0.05);
    if (gx1 > s.w) lawn(s.w + 0.02, gx1, 0.05, s.d - 0.05);
    for (let x = s.x0 + 1.9, i = 0; x < s.w - 0.6; x += 0.55, i++)
      i % 2
        ? reed(x, 0.2, 0.45, i + 20)
        : shrub(x, 0.2, 0.38, 0.2, greens, i + 31, i % 4 ? null : ["#c98ba6", "#dba9bd"]);
  } else {
    const bz = tz + 0.15,
      bw = 0.75;
    if (s.d - bz > 1) {
      ground(0.06, bw, bz, s.d - 0.06, M.soil(), 0.01);
      const sh = s.obstacles[0],
        end = sh ? sh.x0 - 0.1 : s.w;
      ground(bw, end, s.d - 0.62, s.d - 0.06, M.soil(), 0.01);
      let i = 0;
      for (let z = bz + 0.35; z < s.d - 1.1; z += 0.56, i++) {
        const m = i % 4;
        if (m === 0) shrub(0.4, z, 0.75, 0.34, greens, i + 41, ["#d9d6ea", "#b7b3dc", "#efeaf5"]);
        else if (m === 1) reed(0.42, z, 0.9, i + 51);
        else if (m === 2) shrub(0.38, z, 0.5, 0.27, ["#6d7f52", "#7f9063", "#5e7046", "#93a378"], i + 61);
        else reed(0.42, z, 0.6, i + 71, ["#6f8a49", "#5c7a3d", "#86a05c"]);
      }
      for (let x = bw + 0.7, j = 0; x < end - 0.3; x += 0.6, j++)
        j % 2
          ? reed(x, s.d - 0.36, 1, j + 81)
          : shrub(x, s.d - 0.36, 0.7, 0.32, greens, j + 91, j % 4 ? null : ["#e2b9c5", "#d295a8"]);
      if (gx0 < 0) lawn(gx0, -0.05, 0.05, s.d);
      if (gx1 > s.w) lawn(s.w + 0.05, gx1, 0.05, s.d);
      lawn(bw, s.w - 0.05, tz + 0.02, sh ? sh.z0 - 0.05 : s.d - 0.65);
      if (sh) lawn(bw, sh.x0, sh.z0 - 0.05, s.d - 0.65);
      if (s.d > 6)
        clump(0.5, Math.max(tz + 1.1, s.d * 0.43), 0.5, (g) => {
          g.userData.hoog = true;
          const bark = M.plain("bast", { color: "#75655a", roughness: 1 });
          const limb = (a, b, r0, r1) => {
            const v = b.clone().sub(a),
              m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, v.length(), 8), bark);
            m.position.copy(a).addScaledVector(v, 0.5);
            m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
            m.castShadow = true;
            g.add(m);
          };
          const V3 = (x, y, z) => new THREE.Vector3(x, y, z),
            t = V3(0.03, 1.5, 0.02);
          limb(V3(0, 0, 0), t, 0.055, 0.04);
          const tips = [
            V3(-0.3, 2.45, 0.1),
            V3(0.3, 2.5, -0.15),
            V3(0.05, 2.75, 0.3),
            V3(-0.05, 2.85, -0.25),
            V3(0.33, 2.2, 0.28),
          ];
          tips.forEach((q) => limb(t, q, 0.032, 0.012));
          const crown = foliage({
            n: 46,
            geo: new THREE.IcosahedronGeometry(1, 1),
            cols: ["#526b31", "#637e36", "#597334", "#798f45"],
            seed: 32,
            place: (r, i) => {
              const a = r() * 6.28,
                tip = tips[i % 5];
              return {
                x: tip.x + Math.cos(a) * r() * 0.3,
                y: tip.y + r() * 0.45 - 0.23,
                z: tip.z + Math.sin(a) * r() * 0.3,
                s: 0.17 + r() * 0.16,
              };
            },
          });
          g.add(crown);
          const shade = contact(2.2, 1.65, 0.43);
          shade.position.y = 0.025;
          g.add(shade);
          g.add(
            foliage({
              n: Math.round(5200 * K),
              geo: leaf,
              cols: ["#6f8f45", "#7f9d52", "#5f7e3b", "#93ab62"],
              seed: 7,
              place: (r) => {
                const c = tips[Math.floor(r() * 5)],
                  a = r() * 6.28,
                  u = Math.acos(1 - 2 * r()),
                  q = 0.58 * Math.cbrt(r());
                const y = c.y + Math.cos(u) * q * 0.8;
                return {
                  x: c.x + Math.cos(a) * Math.sin(u) * q,
                  y,
                  z: c.z + Math.sin(a) * Math.sin(u) * q,
                  l: 0.6 + (y - 1.9) * 0.3,
                };
              },
            }),
          );
        });
    }
  }
  const end = s.obstacles[0]?.x0 ?? s.w;
  const heather = ["#705278", "#aa78a1", "#c28ea9", "#e1b4c6"];
  const yellow = ["#faf4d6", "#f3d87a", "#edb43d"];
  const border = s.front ? s.d - 0.72 : s.d - 0.44;
  for (let i = 0; i < Math.min(11, Math.floor((end - 1.6) / 0.48)); i++) {
    const x = (s.front ? 1.95 : 0.86) + i * 0.48;
    shrub(
      x,
      border - 0.14 * (i % 2),
      [0.38, 0.92, 0.59, 1.17, 0.48][i % 5],
      [0.29, 0.34, 0.31, 0.38][i % 4],
      greens,
      140 + i,
      i % 2 ? heather : yellow,
    );
  }
  if (s.front || s.d <= 6) shrub(s.w - 1, s.d - 1, 1.77, 0.68, greens, 222, yellow);
  if (!s.front && s.d > tz + 0.72) {
    const edging = box(s.w - 0.8, 0.033, 0.062, M.stone(), s.w / 2 + 0.36, 0.006, tz);
    for (let i = 0; i < Math.min(10, Math.floor((s.d - tz - 0.48) / 0.48)); i++)
      shrub(
        0.74,
        tz + 0.4 + i * 0.48,
        [0.24, 0.59, 0.38, 0.76][i % 4],
        0.27,
        greens,
        201 + i,
        i % 3 ? yellow : heather,
      );
  }
  G.userData.clumps = clumps;
  G.userData.cut = cut;
  return G;
}
