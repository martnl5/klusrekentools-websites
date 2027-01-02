export const initial = {
  w: 1000,
  h: 1500,
  d: 400,
  a: 800,
  b: 1200,
  c: 300,
  wall: false,
  left: false,
  room: "Garage",
  x: null,
  y: null,
  z: 0,
  plinth: false,
  ph: 90,
  pd: 18,
  cab: false,
  cw: 250,
  ch: 1000,
  cd: 250,
  cx: 0,
  door: false,
  r: 600,
  dh: 2000,
  extra: false,
  L: null,
  R: null,
  T: null,
  B: null,
  F: null,
  K: null,
  own: [],
};
export const cm = (x) => (x == null ? "?" : String(x / 10).replace(".", ","));
export const names = {
  w: "Breedte",
  h: "Hoogte",
  d: "Diepte",
  a: "Breedte",
  b: "Hoogte",
  c: "Diepte",
  x: "Vanaf links",
  y: "Van vloer",
  z: "Van wand",
  L: "Links",
  R: "Rechts",
  T: "Boven",
  B: "Onder",
  F: "Voor",
  K: "Achter",
  ph: "Hoogte plint",
  pd: "Dikte plint",
  cw: "Breedte",
  ch: "Hoogte",
  cd: "Diepte",
  cx: "Van rechts",
  r: "Deurbreedte",
  dh: "Deurhoogte",
};
export const sides = ["L", "R", "B", "T", "K", "F"];
export const optional = ["x", "y", "z", "cx", ...sides];
export function parse(key, value) {
  let s = value.trim().replace(",", ".");
  if (!s && sides.includes(key)) return null;
  if (
    !/^\d{1,4}(\.\d)?$/.test(s) ||
    Number(s) > 500 ||
    (!optional.includes(key) && Number(s) === 0)
  )
    return undefined;
  return Math.round(Number(s) * 10);
}
const box = (x, y, z, w, h, d) => ({ x, y, z, w, h, d });
export function geometry(s) {
  const { w, h, d, left, a, b, c, wall } = s;
  let space = box(0, 0, 0, left ? d : w, h, left ? w : d);
  let x = s.x ?? Math.max(0, Math.floor((space.w - a) / 2)),
    y = wall ? (s.y ?? Math.max(0, Math.floor((h - b) / 2))) : 0,
    z = s.z;
  let body = box(x, y, z, a, b, c);
  const global = (q) =>
    left ? box(q.z, q.y, d - q.x - q.w, q.d, q.h, q.w) : q;
  const local = (q) => (left ? box(d - q.z - q.d, q.y, q.x, q.d, q.h, q.w) : q);
  let objects = [];
  if (s.plinth)
    objects.push({ ...local(box(0, 0, 0, w, s.ph, s.pd)), name: "plint" });
  if (s.cab)
    objects.push({
      ...local(box(w - s.cw - s.cx, 0, 0, s.cw, s.ch, s.cd)),
      name: "kast",
    });
  let hinge = left ? [0, w] : [w, d];
  const check = (q) => {
    let hits = [];
    if (q.x < 0 || q.x + q.w > space.w) hits.push(left ? "diepte" : "breedte");
    if (q.y < 0 || q.y + q.h > h) hits.push("hoogte");
    if (q.z < 0 || q.z + q.d > space.d) hits.push(left ? "breedte" : "diepte");
    for (let o of objects)
      if (
        q.x < o.x + o.w &&
        o.x < q.x + q.w &&
        q.y < o.y + o.h &&
        o.y < q.y + q.h &&
        q.z < o.z + o.d &&
        o.z < q.z + q.d
      )
        hits.push(o.name);
    let g = global(q);
    if (
      s.door &&
      g.y < s.dh &&
      g.y + g.h > 0 &&
      g.x < w &&
      g.z < d &&
      Math.max(0, w - g.x - g.w) ** 2 + Math.max(0, d - g.z - g.d) ** 2 <
        s.r ** 2
    )
      hits.push("deur");
    return hits;
  };
  const [l, r, lo, t, k, f] = sides.map((n) => (s.extra ? (s[n] ?? 0) : 0));
  const envelope = box(x - l, y - lo, z - k, a + l + r, b + lo + t, c + k + f);
  let hits = check(body),
    extraHits = s.extra ? check(envelope).filter((h) => !hits.includes(h)) : [];
  let free = [w - (left ? c : a), h - b, d - (left ? a : c)];
  return {
    body,
    space,
    envelope,
    hits,
    extraHits,
    objects,
    free,
    hinge,
    missing: sides.filter((n) => !s.extra || s[n] == null),
  };
}
export function summary(s, g = geometry(s)) {
  const axes = ["breedte", "hoogte", "diepte"];
  const shortage = g.free
    .map((n, i) =>
      n < 0
        ? (-n < 10 ? -n + " mm" : cm(-n) + " cm") + " te weinig " + axes[i]
        : "",
    )
    .filter(Boolean);
  const issue = g.hits[0] || g.extraHits[0];
  const help = {
    kast: "Schuif de batterij opzij.",
    deur: "Probeer verder van de deur.",
    plint: "Probeer verder van de wand.",
    hoogte: "Controleer de hoogte boven de vloer.",
    breedte: "Kies een andere positie.",
    diepte: "Controleer de afstand tot de wand.",
  };
  let title = shortage.length
    ? shortage.join(" · ")
    : issue
      ? (g.hits.length ? "Behuizing" : "Extra ruimte") +
        " botst met " +
        (axes.includes(issue) ? "grens (" + issue + ")" : "de " + issue)
      : "Over (b × h × d)  " + g.free.map(cm).join(" × ") + " cm";
  let sub = issue
    ? shortage.length
      ? "Pas de maten aan of wissel van wand."
      : help[issue]
    : (g.missing.length
        ? "Extra ruimte onbekend"
        : "Opgegeven afstanden passen") + " · Geen veiligheidscheck";
  return { title, sub, error: !!issue };
}
