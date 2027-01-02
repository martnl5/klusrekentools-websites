import * as T from "/airco-berekenen/3d/ae020127a/lib/three/build/three.module.js";

// Shallow wall fittings and architectural details are scenery. No model objects or device clearances are added.
export function furnish(g, box, M, { w, h, d }, room) {
  const mat = (color) => M.plain("detail" + color, { color, roughness: 0.65 });
  const trim = mat("#f7f1df"),
    oak = M.planks("eikenplank", "#af8254", 0.12),
    green = mat("#426451"),
    metal = M.zinc(),
    ink = M.dark(),
    brass = mat("#b08342"),
    rust = mat("#b55736");
  const attic = room === "zolder",
    z = d * 0.58,
    dw = Math.min(0.83, d * 0.5),
    mid = attic ? Math.min(d * 0.34, 0.94) : z;
  const pane = M.plain("lichtglas", {
    color: "#adc7c5",
    emissive: "#bdd9d7",
    emissiveIntensity: 0.75,
    roughness: 0.16,
  });
  function mesh(geo, m, x, y, z) {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    return o;
  }
  function pipe(from, to, r, m) {
    const a = new T.Vector3(...from),
      delta = new T.Vector3(...to).sub(a),
      center = a.addScaledVector(delta, 0.5);
    const o = mesh(new T.CylinderGeometry(r, r, delta.length(), 10), m, ...center.toArray());
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
    return o;
  }
  function wheel(x, y, z, r, thick, m) {
    return mesh(new T.TorusGeometry(r, thick, 6, 36), m, x, y, z);
  }
  function wallLight(x, y, l) {
    box(l + 0.12, 0.84, 0.042, green, x, y, 0.025);
    box(l + 0.07, 0.79, 0.05, trim, x, y, 0.056);
    box(l, 0.7, 0.025, pane, x, y, 0.079);
    box(l, 0.31, 0.019, mat("#95b49a"), x, y - 0.195, 0.091);
    for (let i = 0; i < 6; i++)
      box(
        l / 5,
        0.09 + 0.07 * Math.sin(i),
        0.018,
        mat(i % 2 ? "#7f9e85" : "#b9c79d"),
        x + (l * (i - 2.5)) / 6,
        y - 0.066,
        0.103,
      );
    box(l, 0.04, 0.055, trim, x, y + 0.13, 0.116);
    box(0.04, 0.7, 0.055, trim, x, y, 0.116);
    box(l + 0.22, 0.043, 0.19, oak, x, y - 0.424, 0.101);
  }
  function shelf(x, y, width, depth) {
    box(width, 0.045, depth, oak, x, y, depth / 2);
    for (const a of [-1, 1]) {
      const f = x + a * (width / 2 - 0.09);
      box(0.026, 0.22, 0.036, ink, f, y - 0.12, 0.022);
      pipe([f, y - 0.21, 0.028], [f, y - 0.023, depth - 0.026], 0.012, ink);
    }
  }
  // Baseboard with cap and shadow joint, interrupted at the door.
  box(w, 0.115, 0.029, trim, w / 2, 0.065, 0.016);
  box(w, 0.019, 0.042, mat("#c4b799"), w / 2, 0.125, 0.021);
  const intervals = attic
    ? [[0, d]]
    : [
        [0, z - dw / 2],
        [z + dw / 2, d],
      ];
  for (const [a, b] of intervals) {
    box(0.028, 0.115, b - a, trim, 0.014, 0.065, (a + b) / 2);
    box(0.042, 0.019, b - a, mat("#c4b799"), 0.021, 0.125, (a + b) / 2);
  }
  // A low framed service hatch follows the attic slope. It is not a passage.
  const height = attic ? Math.min(1.34, h - 0.38) : 2.02,
    width = attic ? Math.min(0.7, d * 0.45) : dw;
  const enamel = attic
    ? oak
    : room === "garage"
      ? mat("#606d70")
      : room === "technisch"
        ? mat("#496864")
        : mat("#809989");
  box(0.055, height, width, ink, 0.01, height / 2, mid);
  box(0.044, height - 0.05, width - 0.07, enamel, 0.036, height / 2, mid);
  for (const side of [-1, 1]) {
    const off = mid + (side * width) / 2;
    box(0.102, height + 0.036, 0.074, trim, 0.037, (height + 0.036) / 2, off);
    box(0.016, height, 0.013, mat("#c4b799"), 0.091, height / 2, off - side * 0.022);
  }
  box(0.11, 0.076, width + 0.096, trim, 0.04, height + 0.024, mid);
  box(0.14, 0.021, width, metal, 0.07, 0.013, mid);
  box(0.019, 0.15, 0.062, brass, 0.068, height * 0.49, mid + width / 2 - 0.114);
  box(0.096, 0.018, 0.023, metal, 0.102, height * 0.5, mid + width / 2 - 0.114);
  box(0.029, 0.023, 0.14, ink, 0.143, height * 0.5, mid + width / 2 - 0.169, { r: 0.009 });
  if (room === "bijkeuken") {
    box(0.024, 0.68, width - 0.185, pane, 0.061, 1.56, mid);
    for (let i = 0; i <= 3; i++) box(0.046, 0.032, width - 0.13, trim, 0.076, 1.22 + 0.225 * i, mid);
    box(0.046, 0.71, 0.036, trim, 0.075, 1.56, mid);
    const x = w - 0.52,
      y = Math.min(1.8, h - 0.48);
    wallLight(x, y, 0.76);
    // Towel ladder with a pair of striped towels.
    for (const a of [-1, 1]) box(0.033, 0.8, 0.046, metal, x + 0.3 * a, y - 0.92, 0.066);
    for (let i = 0; i < 5; i++) box(0.62, 0.021, 0.029, metal, x, y - 0.57 - 0.175 * i, 0.089);
    for (const a of [-1, 1]) {
      const xx = x + 0.143 * a,
        yy = y - 0.59 - (a === 1 ? 0.18 : 0);
      box(0.249, 0.45, 0.048, a === 1 ? rust : green, xx, yy - 0.2, 0.12, { r: 0.016 });
      for (let i = 0; i < 2; i++) box(0.249, 0.016, 0.005, trim, xx, yy - 0.37 + 0.034 * i, 0.146);
    }
    for (const [dx, size, m] of [
      [-0.29, 0.2, green],
      [-0.16, 0.145, brass],
    ]) {
      const by = y - 0.4;
      pipe([x + dx, by, 0.12], [x + dx, by + size, 0.12], 0.052, m);
      box(0.055, 0.067, 0.048, trim, x + dx, by + size * 0.45, 0.156);
      box(0.05, 0.037, 0.048, ink, x + dx, by + size + 0.016, 0.118);
    }
    // Clay pot with leaves on the sill.
    mesh(new T.CylinderGeometry(0.082, 0.058, 0.13, 14), rust, x + 0.24, y - 0.336, 0.105);
    for (let i = 0; i < 8; i++) {
      const o = mesh(
        new T.SphereGeometry(1, 7, 5),
        mat(i % 3 ? "#497243" : "#859447"),
        x + 0.24 + Math.sin(i) * 0.055,
        y - 0.206,
        0.1 + Math.cos(i) * 0.048,
      );
      o.scale.set(0.04, 0.119, 0.021);
      o.rotation.set(0.63 * Math.cos(i), i * 0.25, 0.75 * Math.sin(i));
    }
  } else if (attic) {
    const x = w - 0.73;
    wallLight(Math.max(0.52, w - 1.8), Math.min(1.85, h - 0.49), 0.8);
    // Stored cartons and a small travel case, on oak shelving between the rafters.
    for (let j = 0; j < 2; j++) {
      const y = 0.86 + j * 0.58;
      shelf(x, y, 1.27, 0.316);
      for (let i = 0; i < 3; i++) {
        const xx = x + (i - 1) * 0.39,
          hh = 0.24 + 0.055 * ((i + j) % 3),
          base = y + 0.024;
        if (!j && i === 0) {
          box(0.377, 0.25, 0.256, green, xx, base + 0.126, 0.159, { r: 0.035 });
          for (const a of [-1, 1]) box(0.025, 0.25, 0.26, brass, xx + a * 0.114, base + 0.126, 0.159);
          box(0.126, 0.04, 0.055, ink, xx, base + 0.264, 0.159, { r: 0.012 });
          continue;
        }
        box(0.36, hh, 0.27, mat(j ? "#b78050" : "#c89b68"), xx, base + hh / 2, 0.153);
        box(0.37, 0.042, 0.28, mat("#936438"), xx, base + hh, 0.153);
        box(0.135, 0.059, 0.009, trim, xx, base + 0.57 * hh, 0.29);
        box(0.086, 0.009, 0.01, ink, xx, base + 0.57 * hh, 0.295);
      }
    }
    // A pair of framed family prints under the sloping roof.
    for (let i = 0; i < 2; i++) {
      const off = d * (0.69 + 0.17 * i);
      box(0.042, 0.326, 0.33, oak, 0.034, 0.8, off);
      box(0.02, 0.276, 0.277, trim, 0.065, 0.8, off);
      box(0.02, 0.214, 0.212, i ? green : rust, 0.08, 0.8, off);
      box(0.018, 0.075, 0.212, mat("#c5c6a9"), 0.092, 0.732, off);
    }
  } else if (room === "technisch") {
    for (let i = 0; i < 8; i++)
      box(0.032, 0.024, width * 0.68, metal, 0.074, 0.29 + i * 0.045, z, { rx: 0.1 });
    // Breakers, conduits, valves and pressure gauge.
    const x = w - 0.265,
      y = Math.min(1.94, h - 0.34);
    box(0.384, 0.51, 0.115, mat("#b8c5c4"), x, y, 0.066, { r: 0.015 });
    for (let i = 0; i < 2; i++) {
      box(0.332, 0.109, 0.04, ink, x, y + 0.105 - i * 0.195, 0.132);
      for (let j = 0; j < 6; j++) {
        const xx = x - 0.129 + j * 0.052;
        box(0.041, 0.085, 0.027, trim, xx, y + 0.105 - i * 0.195, 0.154);
        box(0.028, 0.036, 0.027, j === 0 ? rust : ink, xx, y + 0.11 - i * 0.195, 0.177);
      }
      const xx = x - 0.073 + i * 0.144;
      pipe([xx, y + 0.255, 0.064], [xx, h, 0.064], 0.026, metal);
    }
    const bx = Math.min(0.91, w * 0.53);
    for (let i = 0; i < 2; i++) {
      const xx = bx + 0.105 * i;
      pipe([xx, 0.14, 0.075], [xx, h, 0.075], 0.023, mat("#af6d48"));
      for (const yy of [0.27, 1.51, h - 0.16]) box(0.076, 0.049, 0.112, metal, xx, yy, 0.058);
      box(0.045, 0.15, 0.064, i ? mat("#396080") : rust, xx, 1.0, 0.121);
    }
    const gy = 1.84;
    pipe([bx, gy, 0.08], [bx, gy, 0.162], 0.125, ink);
    pipe([bx, gy, 0.16], [bx, gy, 0.171], 0.104, trim);
    box(0.012, 0.087, 0.018, rust, bx + 0.019, gy + 0.028, 0.18, { rz: -0.57 });
    const fz = d - 0.135;
    pipe([0.1, 0.48, fz], [0.1, 0.92, fz], 0.089, rust);
    box(0.147, 0.154, 0.145, trim, 0.125, 0.7, fz);
    box(0.052, 0.09, 0.067, ink, 0.1, 0.95, fz);
    box(0.06, 0.029, 0.16, rust, 0.1, 0.991, fz);
  } else {
    workshop({ box, mesh, mat, pipe, wheel, shelf, metal, trim, ink, rust, green, w, h, d, z, dw });
  }
}

function workshop({ box, mesh, mat, pipe, wheel, shelf, metal, trim, ink, rust, green, w, h, d, z, dw }) {
  const x = w - 0.64;
  // A perforated tool board, hanging hand tools and steel toolbox.
  box(1.09, 0.834, 0.053, mat("#577270"), x, 1.56, 0.037);
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 5; j++) box(0.018, 0.018, 0.02, ink, x - 0.47 + 0.104 * i, 1.25 + 0.15 * j, 0.06);
  shelf(x, 1.126, 1.16, 0.286);
  for (let i = 0; i < 3; i++) {
    const xx = x - 0.39 + i * 0.14;
    box(0.032, 0.306, 0.05, mat("#bc8d54"), xx, 1.64, 0.11);
    box(0.063, 0.089, 0.059, i === 2 ? rust : metal, xx, 1.811, 0.11);
    box(0.104, 0.05, 0.06, metal, xx, 1.828, 0.11);
  }
  box(0.44, 0.219, 0.248, rust, x + 0.225, 1.258, 0.147, { r: 0.017 });
  box(0.455, 0.052, 0.25, ink, x + 0.225, 1.368, 0.148);
  box(0.152, 0.054, 0.04, metal, x + 0.225, 1.408, 0.148, { r: 0.012 });
  for (const sign of [-1, 1]) box(0.04, 0.087, 0.017, metal, x + 0.225 + sign * 0.121, 1.315, 0.279);
  // A wall-hung city bike, only where the uninterrupted wall is long enough.
  const span = z - dw / 2;
  if (span < 1.6) {
    for (let j = 0; j < 3; j++) wheel(x + 0.276, 1.69, 0.122 + j * 0.028, 0.16, 0.017, mat("#e09d32"));
    return;
  }
  const axle = 0.93,
    center = span * 0.5,
    sx = 0.128;
  for (const side of [-1, 1]) {
    const off = center + side * 0.49;
    for (const [radius, thick, m] of [
      [0.301, 0.029, ink],
      [0.272, 0.011, metal],
    ]) {
      const ring = wheel(sx, axle, off, radius, thick, m);
      ring.rotation.y = Math.PI / 2;
    }
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      pipe(
        [sx, axle, off],
        [sx, axle + 0.271 * Math.sin(angle), off + 0.271 * Math.cos(angle)],
        0.0035,
        metal,
      );
    }
    box(0.19, 0.07, 0.07, metal, 0.09, axle, off);
  }
  const point = ([a, b]) => [sx + 0.024, axle + b, center + a],
    tube = (a, b, r = 0.022, m = green) => pipe(point(a), point(b), r, m);
  const rear = [-0.49, 0],
    front = [0.49, 0],
    crank = [-0.04, -0.029],
    saddle = [-0.166, 0.5],
    neck = [0.342, 0.421];
  for (const [a, b] of [
    [rear, saddle],
    [rear, crank],
    [crank, saddle],
    [saddle, neck],
    [crank, neck],
    [neck, front],
  ])
    tube(a, b, 0.021, mat("#b04e30"));
  tube(neck, [0.307, 0.624], 0.018, metal);
  pipe([0.035, axle + 0.624, center + 0.307], [0.348, axle + 0.624, center + 0.307], 0.02, ink);
  box(0.145, 0.055, 0.23, ink, ...point(saddle), { r: 0.018 });
  wheel(...point(crank), 0.093, 0.015, metal).rotation.y = Math.PI / 2;
  tube(crank, [-0.11, 0.087], 0.014, ink);
  box(0.115, 0.023, 0.081, ink, ...point([-0.11, 0.087]));
}

// Exterior accents are mounted on the existing facade, outside the placement area.
export function houseDetail(g, box, M, s) {
  const mat = (color) => M.plain("gardenDetail" + color, { color, roughness: 0.7 });
  function leaves(x, y, z, scale, flower) {
    const palette = ["#395632", "#547840", "#789447", "#9caa59", "#ecce85", "#b4554b"];
    const m = mat(
      palette[flower ? 4 + (((Math.round(x * 100) % 2) + 2) % 2) : Math.abs(Math.round((x + y) * 57)) % 4],
    );
    const sprig = new T.Mesh(new T.IcosahedronGeometry(1, 0), m);
    sprig.scale.set(scale, scale * (flower ? 0.86 : 1.55), scale * 0.8);
    sprig.position.set(x, y, z);
    sprig.rotation.set(y * 0.63, x * 2, Math.sin(y * 12 + x * 9) * 0.95);
    sprig.castShadow = true;
    g.add(sprig);
  }
  function planter(x, y, z, w) {
    box(w, 0.177, 0.218, mat("#844227"), x, y, z);
    box(w + 0.05, 0.061, 0.256, mat("#ae653d"), x, y + 0.069, z);
    for (let i = 0; i < 19; i++) {
      const xx = x + (i / 18 - 0.5) * w;
      for (let j = 0; j < 3; j++)
        leaves(
          xx,
          y + 0.14 + 0.073 * Math.sin(16 * i + j * 4),
          z + 0.087 * j - 0.064,
          0.102,
          j === 2 && i % 2 === 0,
        );
    }
  }
  if (s.app) {
    for (const [x, y] of [
      [s.w * 0.29, -2.015],
      [s.w * 0.71, 3.8],
    ])
      planter(x, y, s.d + 0.071, Math.min(1.5, s.w * 0.51));
  } else if (s.type === "rij") {
    // A timber climbing frame with a flowering vine along the party line.
    const x = -0.145;
    for (let i = 0; i < 3; i++) box(0.031, 3.7, 0.048, mat("#896546"), x + 0.119 * i, 1.9, 0.05);
    for (let i = 0; i < 12; i++) box(0.39, 0.024, 0.044, mat("#926c48"), x + 0.12, 0.24 + i * 0.306, 0.076);
    for (let i = 0; i < 110; i++) {
      const y = 0.16 + i * 0.033;
      leaves(
        x + 0.12 + 0.125 * Math.sin(y * 7) + 0.175 * Math.sin(i * 37),
        y,
        0.156 + 0.068 * Math.cos(i),
        0.111 + (i % 3) * 0.016,
        false,
      );
      if (i % 6 === 0) leaves(x + 0.14 + 0.142 * Math.sin(y * 7), y + 0.061, 0.257, 0.069, true);
    }
  } else if (s.type === "twee") {
    // Stripe awning, shallow and above the upper window, well clear of the unit.
    const x = s.x0 + 1.125;
    for (let i = -6; i <= 6; i++) {
      const m = mat(i % 2 ? "#eee3c5" : "#365642");
      box(0.133, 0.047, 0.718, m, x + i * 0.131, 4.646, 0.31, { rx: 0.46 });
      box(0.133, 0.127, 0.047, m, x + i * 0.131, 4.438, 0.62, { r: 0.011 });
    }
    for (const a of [-1, 1]) box(0.038, 0.045, 0.737, M.zinc(), x + a * 0.819, 4.344, 0.3, { rx: -0.4 });
  } else {
    for (const x of [s.x0 + 1.125, s.x1 - 1.175]) planter(x, 3.151, 0.143, 1.265);
  }
}
