import { cm, names } from "./geometry.js";
const $ = (id) => document.getElementById(id);
let render,
  loading = false,
  failed = false;
// Shortest way out of the cabinet overlap, measured along each local axis.
function contact(a, b) {
  return [
    [a.x + a.w - b.x, "Rechts"],
    [b.x + b.w - a.x, "Links"],
    [a.z + a.d - b.z, "Voor"],
    [b.z + b.d - a.z, "Achter"],
    [b.y + b.h - a.y, "Onder"],
    [a.y + a.h - b.y, "Boven"],
  ].sort((a, b) => a[0] - b[0])[0][1];
}
export function draw(s, g, angle, detail, onfail) {
  const { width: W, height: H } = $("view").getBoundingClientRect();
  if (W < 100 || H < 100) return;
  const p = g.space,
    q = g.body,
    top = angle === "Boven",
    side = angle === "Zij";
  let svg = "",
    proj;
  if (angle === "3D" && !loading && !render && !failed) {
    loading = true; const probe=document.createElement("canvas").getContext("webgl2"); if(!probe){failed=true;queueMicrotask(()=>onfail());return} probe.getExtension("WEBGL_lose_context")?.loseContext();
    import("./ruimte3d.js")
      .then(async ({ studio }) => {
        render = await studio(
          $("scene"),
          () => {
            failed = true;
            onfail();
          },
          s,
          g,
        );
        loading = false;
        onfail(true);
      })
      .catch(() => {
        failed = true;
        onfail();
      });
  }
  let real = angle === "3D" && render && !failed;
  $("scene").hidden = !real;
  if (real)
    try {
      
      const factor=detail || H<300 ? 1 : 1.65;
      const project=render(s,g,W*factor,H*factor,detail);
      proj=(...xyz)=>project(...xyz).map(v=>v/factor);
    } catch {
      failed = true;
      onfail();
      return;
    }
  const xy = (o) => [
    side ? o.z : o.x,
    top ? o.z : o.y,
    side ? o.d : o.w,
    top ? o.d : o.h,
  ];
  if (!real) {
    let [x, y, w, h] = xy(q),
      [, , a, b] = xy(p);
    let width = detail ? w : Math.max(a, x + w),
      height = detail ? h : Math.max(b, y + h);
    let r = Math.min(
      (W - (detail ? 20 : 71)) / width,
      (H - (detail ? 20 : 58)) / height,
    );
    let X = (W - width * r) / 2 - (detail ? x * r : 0),
      Y = (H - height * r) / 2;
    const point = (u, v) => [
      X + u * r,
      top ? Y + (v - (detail ? y : 0)) * r : H - Y - (v - (detail ? y : 0)) * r,
    ];
    proj = (x, y, z) => point(side ? z : x, top ? z : y);
    function rect(o, col, line, dash = "") {
      const [u, v, w, h] = xy(o),
        [i, j] = point(u, v + (top ? 0 : h));
      svg +=
        '<rect x="' +
        i +
        '" y="' +
        j +
        '" width="' +
        w * r +
        '" height="' +
        h * r +
        '" rx="2" fill="' +
        col +
        '" stroke="' +
        line +
        '" stroke-width="1.6" stroke-dasharray="' +
        dash +
        '"/>';
    }
    rect(p, "#f9faf7", "#718c87", "6 3");
    rect(q, "#fff", "#14433f");
    if (!top) {
      if (!s.wall)
        for (let f of [0.34, 0.64])
          rect({ ...q, y: q.y + q.h * f, h: 1 }, "#688982", "#9aacaa");
      if (!side)
        rect(
          {
            ...q,
            x: q.x + q.w * 0.38,
            w: q.w * 0.24,
            y: q.y + q.h * 0.82,
            h: q.h * 0.045,
          },
          "#173e3c",
          "#173e3c",
        );
    }
    if (s.extra) rect(g.envelope, "#da902d12", "#975b12", "5 3");
    for (let o of g.objects) rect(o, "#bd875fa3", "#78402a");
    if (s.door && top) {
      let [x, z] = g.hinge,
        pts = [point(x, z)];
      for (let i = 0; i <= 36; i++) {
        let t = (i * Math.PI) / 72;
        pts.push(
          point(
            x + (s.left ? 1 : -1) * s.r * Math.sin(t),
            z - s.r * Math.cos(t),
          ),
        );
      }
      svg +=
        '<polygon points="' +
        pts.join(" ") +
        '" fill="#d978372b" stroke="#984320" stroke-width="2"/>';
    }
  }
  const bounds = (o) => {
    let pts = [];
    for (let x of [o.x, o.x + o.w])
      for (let y of [o.y, o.y + o.h])
        for (let z of [o.z, o.z + o.d]) pts.push(proj(x, y, z));
    let xs = pts.map((t) => t[0]),
      ys = pts.map((t) => t[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  let [l, t, r, b] = bounds(q);
  let hit = $("hit");
  Object.assign(hit.style, {
    left: (l + r) / 2 + "px",
    top: (t + b) / 2 + "px",
    width: Math.max(44, r - l) + "px",
    height: Math.max(44, b - t) + "px",
  });
  hit.dataset.bounds = [l, t, r, b].map(Math.round).join(",");
  hit.classList.toggle("conflict", !!g.hits.length);
  const device = $("app").dataset.tab === "Toestel";
  const dim = device ? q : p;
  let [i, j, k, m] = bounds(dim);
  const hor = device
      ? side
        ? "c"
        : "a"
      : side
        ? s.left
          ? "w"
          : "d"
        : s.left
          ? "d"
          : "w",
    vert = device ? (top ? "c" : "b") : top ? (s.left ? "w" : "d") : "h",
    depth = device ? "c" : s.left ? "w" : "d";
  let lab = "";
  const anchors = {};
  function measure(key, A, B, px, py) {
    let [x, y] = A,
      [a, b] = B;
    let len = Math.max(1, Math.hypot(a - x, b - y)),
      nx = (5 * (b - y)) / len,
      ny = (5 * (x - a)) / len;
    let lx = Math.max(37, Math.min(W - 37, px)),
      ly = Math.max(22, Math.min(H - 22, py));
    anchors[key] = [A, B];
    svg +=
      '<line data-axis="' +
      key +
      '" x1="' +
      x +
      '" y1="' +
      y +
      '" x2="' +
      a +
      '" y2="' +
      b +
      '" stroke="#144743" stroke-width="1.7"/>';
    svg +=
      '<path d="M' +
      (x - nx) +
      " " +
      (y - ny) +
      "l" +
      nx * 2 +
      " " +
      ny * 2 +
      "M" +
      (a - nx) +
      " " +
      (b - ny) +
      "l" +
      nx * 2 +
      " " +
      ny * 2 +
      '" stroke="#144743" stroke-width="2"/>';
    svg +=
      '<path d="M' +
      (x + a) / 2 +
      " " +
      (y + b) / 2 +
      "L" +
      lx +
      " " +
      ly +
      '" stroke="#245854" stroke-width="1.1"/>';
    lab +=
      '<button data-edit="' +
      key +
      '" style="left:' +
      lx +
      "px;top:" +
      ly +
      'px" aria-label="' +
      names[key] +
      " aanpassen, " +
      cm(s[key]) +
      ' cm"><span>' +
      cm(s[key]) +
      " cm</span></button>";
  }
  const marks = [];
  const corner = (u, v, w) =>
    proj(dim.x + dim.w * u, dim.y + dim.h * v, dim.z + dim.d * w);
  for (let u of [0, 1])
    for (let v of [0, 1]) for (let w of [0, 1]) marks.push(corner(u, v, w));
  $("svg").dataset.corners = JSON.stringify(marks);
  if (!detail) {
    if (real) {
      const low = H < 300 && W > k + 85;
      measure(
        hor,
        corner(0, 1, 0),
        corner(1, 1, 0),
        low ? k + 57 : (i + k) / 2,
        low ? 30 : j - 14,
      );
      measure(vert, corner(0, 0, 1), corner(0, 1, 1), i - 45, (j + m) / 2);
      let px = (corner(1, 0, 0)[0] + corner(1, 0, 1)[0]) / 2,
        py = Math.min(H - 22, m + 18);
      if (low || py < b + 17) {
        if (r + 80 < W) {
          px = r + 43;
          py = Math.min(H - 25, b - 2);
        } else if (b + 16 <= H - 22) py = b + 16;
        else {
          px = W - 37;
          py = H - 22;
        }
      }
      measure(depth, corner(1, 0, 0), corner(1, 0, 1), px, py);
    } else {
      measure(hor, [i, j], [k, j], (i + k) / 2, j - 18);
      measure(vert, [i, j], [i, m], i - 47, (j + m) / 2);
    }
  }
  if (g.hits.length || g.extraHits.length) {
    const problem = g.hits[0] || g.extraHits[0];
    const area = g.hits.length ? q : g.envelope;
    // Local axes follow the selected wall. Obstacles and hinge have already been rotated.
    const axis = s.left
      ? { diepte: "breedte", breedte: "diepte" }[problem] || problem
      : problem;
    const obj = g.objects.find((o) => o.name === problem);
    const face =
      axis === "breedte"
        ? area.x < 0
          ? "Links"
          : "Rechts"
        : axis === "hoogte"
          ? area.y < 0
            ? "Onder"
            : "Boven"
          : axis === "diepte"
            ? area.z < 0
              ? "Achter"
              : "Voor"
            : axis === "deur"
              ? g.hinge[0] === 0
                ? "Links"
                : "Rechts"
              : axis === "plint"
                ? s.left
                  ? "Rechts"
                  : "Achter"
                : contact(area, obj);
    // Bit order x,y,z. A face seen edge-on reduces to a line in the same projection.
    const indices = {
      Links: [0, 1, 3, 2],
      Rechts: [4, 5, 7, 6],
      Onder: [0, 4, 5, 1],
      Boven: [2, 3, 7, 6],
      Achter: [0, 2, 6, 4],
      Voor: [1, 3, 7, 5],
    }[face];
    const points = indices.map((n) =>
      proj(
        q.x + (n & 4 ? q.w : 0),
        q.y + (n & 2 ? q.h : 0),
        q.z + (n & 1 ? q.d : 0),
      ),
    );
    // A 2D side view looks from the left (increasing depth projects to the right).
    const hidden = real
      ? ["Achter", "Onder", s.left ? "Rechts" : "Links"]
      : [top ? "Onder" : side ? "Rechts" : "Achter"];
    const dash = hidden.includes(face) ? ' stroke-dasharray="9 4"' : "";
    svg +=
      '<polyline data-conflict="' +
      problem +
      '" data-side="' +
      face +
      '" points="' +
      [...points, points[0]].join(" ") +
      '" fill="#b53a121a" stroke="#ad310d" stroke-width="4" stroke-linejoin="round"' +
      dash +
      "/>";
  }
  $("labels").innerHTML = lab;
  $("svg").innerHTML = svg;
  $("view").dataset.mode = real ? "3D" : angle === "3D" ? "Laden" : angle;
  return {
    horizontal: (r - l) / (side ? q.d : q.w),
    vertical: (b - t) / (top ? q.d : q.h),
  };
}
