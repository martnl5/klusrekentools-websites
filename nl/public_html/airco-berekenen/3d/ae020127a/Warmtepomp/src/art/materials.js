// KERN · neutraal. Zelf getekende bouwmaterialen op ware maat (kleur + reliëf). Geen externe foto's.
import * as THREE from "/airco-berekenen/3d/ae020127a/lib/three/build/three.module.js";
export const rng =
  (s = 1) =>
  () => {
    s = (s * 16807) % 2147483647;
    return (s & 0xfffffff) / 0x10000000;
  };
const cv = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};
const hex = (c) => {
  const n = parseInt(c.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, a = 1) => `rgba(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join()},${a})`;
function normalFrom(hc, k = 2) {
  const w = hc.width,
    h = hc.height,
    s = hc.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data,
    out = cv(w, h),
    g = out.getContext("2d", { willReadFrequently: true }),
    im = g.createImageData(w, h),
    d = im.data;
  const at = (x, y) => s[(((y + h) % h) * w + ((x + w) % w)) * 4];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = ((at(x - 1, y) - at(x + 1, y)) / 255) * k,
        dy = ((at(x, y + 1) - at(x, y - 1)) / 255) * k,
        l = 1 / Math.sqrt(dx * dx + dy * dy + 1),
        i = (y * w + x) * 4;
      d[i] = (dx * l * 0.5 + 0.5) * 255;
      d[i + 1] = (dy * l * 0.5 + 0.5) * 255;
      d[i + 2] = (l * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  return out;
}
function speckle(g, w, h, n, r, a, size = 1.6) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${r() * a})` : `rgba(0,0,0,${r() * a})`;
    const s = size * (0.4 + r());
    g.fillRect(r() * w, r() * h, s, s);
  }
}
function clouds(g, w, h, n, r, a, col = "30,24,18") {
  for (let i = 0; i < n; i++) {
    const x = r() * w,
      y = r() * h,
      R = w * (0.06 + r() * 0.16);
    for (const ox of [0, -w, w])
      for (const oy of [0, -h, h]) {
        if (x + ox + R < 0 || x + ox - R > w || y + oy + R < 0 || y + oy - R > h) continue;
        const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R);
        q.addColorStop(0, `rgba(${col},${a * r()})`);
        q.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = q;
        g.fillRect(x + ox - R, y + oy - R, 2 * R, 2 * R);
      }
  }
}
export function makeMaterials(renderer, small) {
  let an = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  const cache = {};
  const tex = (c, rx, ry, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / rx, 1 / ry);
    t.anisotropy = an;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const once = (k, f) => cache[k] || (cache[k] = f());
  // Waalformaat 210 x 50 mm, voeg 10 mm. UV in meters.
  function brick(id, cols, joint, W = 1.76, H = 1.92) {
    return once("b" + id, () => {
      const px = small ? 512 : 1024,
        c = cv(px, px),
        hc = cv(px, px),
        g = c.getContext("2d", { willReadFrequently: true }),
        q = hc.getContext("2d", { willReadFrequently: true }),
        r = rng(id.length * 977 + 11),
        sx = px / W,
        sy = px / H;
      g.fillStyle = joint;
      g.fillRect(0, 0, px, px);
      q.fillStyle = "#555";
      q.fillRect(0, 0, px, px);
      speckle(g, px, px, 4000, r, 0.12);
      speckle(q, px, px, 4000, r, 0.2);
      const nY = 32,
        nX = 8,
        bw = W / nX,
        bh = H / nY;
      for (let y = 0; y < nY; y++) {
        const off = (y % 2 ? 0.5 : 0) + (y % 4 > 1 ? 0.25 : 0);
        for (let x = -1; x <= nX; x++) {
          const seed = ((x + nX) % nX) * 31 + y * 7.3,
            rr = rng(Math.floor(seed * 91) + 3);
          rr();
          const base = hex(cols[Math.floor(rr() * cols.length)]),
            col = mix(base, rr() > 0.5 ? [255, 230, 205] : [30, 14, 10], rr() * 0.13);
          const X = (x + off) * bw * sx + 0.005 * sx,
            Y = y * bh * sy + 0.005 * sy,
            w = (bw - 0.01) * sx,
            h = (bh - 0.01) * sy,
            j = () => (rr() - 0.5) * sx * 0.003;
          const path = (k) => {
            k.beginPath();
            k.moveTo(X + j(), Y + j());
            k.lineTo(X + w * 0.5, Y + j() * 0.7);
            k.lineTo(X + w + j(), Y + j());
            k.lineTo(X + w + j(), Y + h + j());
            k.lineTo(X + w * 0.5, Y + h + j() * 0.7);
            k.lineTo(X + j(), Y + h + j());
            k.closePath();
          };
          path(g);
          g.fillStyle = css(col);
          g.fill();
          g.save();
          g.clip();
          for (let i = 0; i < 6; i++) {
            g.fillStyle = css(mix(col, rr() > 0.45 ? [20, 12, 10] : [255, 236, 214], 0.5), 0.12);
            g.beginPath();
            g.ellipse(X + rr() * w, Y + rr() * h, w * (0.05 + rr() * 0.2), h * (0.1 + rr() * 0.3), 0, 0, 7);
            g.fill();
          }
          g.restore();
          path(q);
          q.fillStyle = `rgb(${[0, 0, 0].map(() => (175 + rr() * 40) | 0)})`;
          q.fill();
        }
      }
      speckle(g, px, px, 11000, r, 0.09);
      speckle(q, px, px, 10000, r, 0.12);
      clouds(g, px, px, 14, r, 0.05);
      return std({
        map: tex(c, W, H, true),
        normalMap: tex(normalFrom(hc, 1.15), W, H),
        normalScale: new THREE.Vector2(0.52, 0.52),
        roughness: 0.93,
      });
    });
  }
  const roof = (slate = false) =>
    once(slate ? "slate" : "roof", () => {
      // keramische dakpan, 0,30 x 0,34 m werkend
      const px = small ? 512 : 1024,
        W = 1.8,
        H = 2.04,
        c = cv(px, px),
        hc = cv(px, px),
        g = c.getContext("2d", { willReadFrequently: true }),
        q = hc.getContext("2d", { willReadFrequently: true }),
        r = rng(77),
        nx = 6,
        ny = 6,
        w = px / nx,
        h = px / ny;
      for (let y = 0; y < ny; y++)
        for (let x = 0; x < nx; x++) {
          const k = 0.93 + r() * 0.14,
            b = slate
              ? [59 * k, 70 * k, 78 * k]
              : r() > 0.82
                ? [143 * k, 67 * k, 42 * k]
                : [163 * k, 79 * k, 46 * k],
            X = x * w,
            Y = y * h;
          const gr = g.createLinearGradient(X, 0, X + w, 0);
          gr.addColorStop(0, css(mix(b, [40, 12, 4], 0.4)));
          gr.addColorStop(0.18, css(b));
          gr.addColorStop(0.4, css(mix(b, [255, 245, 235], 0.14)));
          gr.addColorStop(0.7, css(b));
          gr.addColorStop(1, css(mix(b, [40, 12, 4], 0.36)));
          g.fillStyle = gr;
          g.fillRect(X, Y, w, h);
          const gl = g.createLinearGradient(0, Y, 0, Y + h);
          gl.addColorStop(0, "#301c1933");
          gl.addColorStop(0.8, "#ffcf9314");
          gl.addColorStop(0.94, "#ffe2b92f");
          gl.addColorStop(1, "#25191460");
          g.fillStyle = gl;
          g.beginPath();
          g.roundRect(X, Y, w, h, h * 0.09);
          g.fill();
          g.fillStyle = "rgba(0,0,0,.27)";
          g.fillRect(X, Y + h - (5 * px) / 1024, w, (5 * px) / 1024);
          for (let i = 0; i < w; i++) {
            const v = Math.sin((i / w) * Math.PI) ** 0.7 * 150 + 40;
            const gg = q.createLinearGradient(0, Y, 0, Y + h);
            gg.addColorStop(0, `rgb(${(v * 0.55) | 0},0,0)`);
            gg.addColorStop(0.97, `rgb(${v | 0},0,0)`);
            gg.addColorStop(1, "rgb(10,0,0)");
            q.fillStyle = gg;
            q.fillRect(X + i, Y, 1.2, h);
          }
        }
      speckle(g, px, px, 6000, r, 0.1);
      clouds(g, px, px, 10, r, 0.16, "90,60,40");
      return std({ map: tex(c, W, H, true), normalMap: tex(normalFrom(hc, 2.45), W, H), roughness: 0.78 });
    });
  function paving(id, w, h, cols, joint, half = 0, nx = 4, ny = 4) {
    return once("p" + id, () => {
      const px = small ? 512 : 1024,
        W = w * nx,
        H = h * ny,
        c = cv(px, px),
        hc = cv(px, px),
        g = c.getContext("2d", { willReadFrequently: true }),
        q = hc.getContext("2d", { willReadFrequently: true }),
        r = rng(id.length * 71 + 5),
        sx = px / W,
        sy = px / H;
      g.fillStyle = joint;
      g.fillRect(0, 0, px, px);
      q.fillStyle = "#333";
      q.fillRect(0, 0, px, px);
      const e = 0.0025;
      for (let y = 0; y < ny; y++)
        for (let x = -1; x <= nx; x++) {
          const rr = rng(((x + nx) % nx) * 13 + y * 101 + 9);
          rr();
          const col = mix(
              hex(cols[Math.floor(rr() * cols.length)]),
              rr() > 0.5 ? [255, 255, 250] : [20, 20, 20],
              rr() * 0.08,
            ),
            X = (x + (y % 2 ? half : 0)) * w * sx,
            Y = y * h * sy;
          g.fillStyle = css(col);
          g.fillRect(X + e * sx, Y + e * sy, (w - 2 * e) * sx, (h - 2 * e) * sy);
          q.fillStyle = "#a8a8a8";
          q.fillRect(X + e * sx, Y + e * sy, (w - 2 * e) * sx, (h - 2 * e) * sy);
        }
      speckle(g, px, px, 30000, r, 0.09, 1.8);
      speckle(q, px, px, 20000, r, 0.1, 1.6);
      clouds(g, px, px, 16, r, 0.1);
      return std({ map: tex(c, W, H, true), normalMap: tex(normalFrom(hc, 1.6), W, H), roughness: 0.9 });
    });
  }
  function planks(id, base, pw = 0.14, along = "y", gap = 0.006) {
    return once("w" + id, () => {
      const px = small ? 512 : 1024,
        n = 6,
        W = pw * n,
        H = 1.7,
        c = cv(px, px),
        hc = cv(px, px),
        g = c.getContext("2d", { willReadFrequently: true }),
        q = hc.getContext("2d", { willReadFrequently: true }),
        r = rng(id.length * 331 + 7),
        b = hex(base),
        w = px / n;
      q.fillStyle = "#000";
      q.fillRect(0, 0, px, px);
      g.fillStyle = css(mix(b, [0, 0, 0], 0.75));
      g.fillRect(0, 0, px, px);
      for (let i = 0; i < n; i++) {
        const col = mix(b, r() > 0.5 ? [255, 245, 225] : [25, 18, 12], r() * 0.16),
          X = i * w,
          e = ((gap / W) * px) / 2;
        g.fillStyle = css(col);
        g.fillRect(X + e, 0, w - 2 * e, px);
        q.fillStyle = "#aaa";
        q.fillRect(X + e, 0, w - 2 * e, px);
        g.save();
        g.beginPath();
        g.rect(X + e, 0, w - 2 * e, px);
        g.clip();
        for (let k = 0; k < 46; k++) {
          const x0 = X + r() * w,
            a = 1.5 + r() * 5,
            f = Math.ceil(r() * 2);
          g.strokeStyle = css(mix(col, r() > 0.35 ? [20, 12, 6] : [255, 240, 215], 0.6), 0.05 + r() * 0.13);
          g.lineWidth = 0.6 + r() * 1.8;
          g.beginPath();
          for (let y = 0; y <= px; y += 32) g.lineTo(x0 + Math.sin((y / px) * Math.PI * 2 * f + k) * a, y);
          g.stroke();
        }
        if (r() > 0.45) {
          const kx = X + w * (0.3 + r() * 0.4),
            ky = r() * px,
            R = w * 0.07;
          const gr = g.createRadialGradient(kx, ky, 0, kx, ky, R * 2);
          gr.addColorStop(0, "rgba(45,26,14,.75)");
          gr.addColorStop(0.5, "rgba(60,36,20,.4)");
          gr.addColorStop(1, "rgba(60,36,20,0)");
          g.fillStyle = gr;
          g.fillRect(kx - R * 2, ky - R * 2, R * 4, R * 4);
        }
        g.restore();
      }
      const t = tex(c, W, H, true),
        m = tex(normalFrom(hc, 1.8), W, H);
      return std({ map: t, normalMap: m, roughness: 0.82 });
    });
  }
  const grass = () =>
    once("grass", () => {
      const px = 512,
        c = cv(px, px),
        g = c.getContext("2d", { willReadFrequently: true }),
        r = rng(9);
      g.fillStyle = "#5d7440";
      g.fillRect(0, 0, px, px);
      clouds(g, px, px, 60, r, 0.2, "120,130,60");
      clouds(g, px, px, 60, r, 0.28, "40,60,28");
      for (let i = 0; i < 16000; i++) {
        const x = r() * px,
          y = r() * px,
          l = 3 + r() * 6;
        g.strokeStyle = [
          "rgba(120,146,76,.5)",
          "rgba(70,95,45,.55)",
          "rgba(150,160,95,.3)",
          "rgba(48,70,34,.5)",
        ][i & 3];
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (r() - 0.5) * 4, y - l);
        g.stroke();
      }
      return std({ map: tex(c, 1.7, 1.7, true), roughness: 1 });
    });
  const soil = () =>
    once("soil", () => {
      const px = 512,
        c = cv(px, px),
        hc = cv(px, px),
        g = c.getContext("2d", { willReadFrequently: true }),
        q = hc.getContext("2d", { willReadFrequently: true }),
        r = rng(19);
      g.fillStyle = "#4a3b2e";
      g.fillRect(0, 0, px, px);
      q.fillStyle = "#777";
      q.fillRect(0, 0, px, px);
      for (let i = 0; i < 2600; i++) {
        const x = r() * px,
          y = r() * px,
          a = 2 + r() * 8,
          b = 2 + r() * 4,
          t = r() * 3;
        g.fillStyle = ["#5c4a39", "#3b2e24", "#6b5744", "#46372b"][i & 3];
        g.beginPath();
        g.ellipse(x, y, a, b, t, 0, 7);
        g.fill();
        q.fillStyle = `rgb(${(90 + r() * 140) | 0},0,0)`;
        q.beginPath();
        q.ellipse(x, y, a, b, t, 0, 7);
        q.fill();
      }
      return std({
        map: tex(c, 0.9, 0.9, true),
        normalMap: tex(normalFrom(hc, 1.4), 0.9, 0.9),
        roughness: 1,
      });
    });
  const gravel = () =>
    once("gravel", () => {
      const px = 512,
        c = cv(px, px),
        hc = cv(px, px),
        g = c.getContext("2d", { willReadFrequently: true }),
        q = hc.getContext("2d", { willReadFrequently: true }),
        r = rng(23);
      g.fillStyle = "#6c6861";
      g.fillRect(0, 0, px, px);
      q.fillStyle = "#222";
      q.fillRect(0, 0, px, px);
      for (let i = 0; i < 1500; i++) {
        const x = r() * px,
          y = r() * px,
          a = 8 + r() * 11,
          b = 6 + r() * 7,
          t = r() * 3,
          k = 120 + r() * 95;
        for (const o of [0, -px, px]) {
          g.fillStyle = css([k, k * 0.97, k * 0.91]);
          g.beginPath();
          g.ellipse(x + o, y, a, b, t, 0, 7);
          g.fill();
          const gr = q.createRadialGradient(x + o, y, 0, x + o, y, a);
          gr.addColorStop(0, "#fff");
          gr.addColorStop(1, "#444");
          q.fillStyle = gr;
          q.beginPath();
          q.ellipse(x + o, y, a, b, t, 0, 7);
          q.fill();
        }
      }
      return std({
        map: tex(c, 0.8, 0.8, true),
        normalMap: tex(normalFrom(hc, 2), 0.8, 0.8),
        roughness: 0.9,
      });
    });
  const plaster = (id, col) =>
    once("s" + id, () => {
      const px = 512,
        hc = cv(px, px),
        q = hc.getContext("2d", { willReadFrequently: true }),
        r = rng(31);
      q.fillStyle = "#888";
      q.fillRect(0, 0, px, px);
      speckle(q, px, px, 40000, r, 0.3, 2.2);
      return std({ color: col, normalMap: tex(normalFrom(hc, 0.5), 1.2, 1.2), roughness: 0.95 });
    });
  const plain = (id, o) => once("c" + id, () => std(o));
  return {
    attach(renderer) {
      an = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      for (const material of Object.values(cache)) {
        if (material.map) material.map.anisotropy = an;
        if (material.normalMap) material.normalMap.anisotropy = an;
      }
    },
    std,
    tex,
    cv,
    rng,
    plain,
    plaster,
    planks,
    paving,
    brick,
    roof,
    grass,
    soil,
    gravel,
    wall: () => brick("rood", ["#9c503a", "#a6543d", "#914b37", "#ab6046", "#864331", "#99563d"], "#986c55"),
    wallPale: () => brick("buren", ["#c09672", "#c59d7b", "#c7a284", "#b98e72"], "#c3ae93"),
    frame: () => plain("kozijn", { color: "#f5edda", roughness: 0.5 }),
    dark: () => plain("donker", { color: "#23282d", roughness: 0.55 }),
    zinc: () => plain("zink", { color: "#8d9499", roughness: 0.42, metalness: 0.6 }),
    stone: () => plain("hardsteen", { color: "#6f7274", roughness: 0.75 }),
    concrete: () => paving("beton", 0.6, 0.6, ["#ad9984", "#b9ab98", "#b4a493", "#aa9b90"], "#5b5149"),
  };
}
// Bladeren als losse, gebogen blaadjes (instancing).
export function leafGeo(l = 0.07, w = 0.035, bend = 0.35) {
  const p = [],
    ix = [],
    n = 2;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = (Math.sin(Math.PI * (t * 0.86 + 0.08)) * w) / 2,
      y = l * t,
      z = -bend * l * t * t;
    p.push(-a, y, z + a * 0.35, 0, y, z, a, y, z + a * 0.35);
  }
  for (let i = 0; i < n; i++)
    for (const k of [0, 1]) {
      const a = i * 3 + k;
      ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  V = new THREE.Vector3(),
  S = new THREE.Vector3(),
  C = new THREE.Color();
export function foliage({ n, geo, cols, place, seed = 1, shadow = true, rough = 0.75 }) {
  const m = new THREE.InstancedMesh(
      geo,
      new THREE.MeshStandardMaterial({ roughness: rough, side: THREE.DoubleSide }),
      n,
    ),
    r = rng(seed * 7919 + 13);
  for (let i = 0; i < n; i++) {
    const o = place(r, i);
    V.set(o.x, o.y, o.z);
    E.set(o.rx ?? (r() - 0.2) * 1.7, o.ry ?? r() * 6.28, o.rz ?? (r() - 0.5) * 1.2, "YXZ");
    Q.setFromEuler(E);
    const s = o.s ?? 0.7 + r() * 0.7;
    S.set(s * (o.sx || 1), s * (o.sy || 1), s);
    M.compose(V, Q, S);
    m.setMatrixAt(i, M);
    C.set(cols[Math.floor(r() * cols.length)]).multiplyScalar((o.l ?? 1) * (0.82 + r() * 0.36));
    m.setColorAt(i, C);
  }
  m.castShadow = shadow;
  m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}
