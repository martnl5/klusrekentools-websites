export function limits(g) {
  return {
    x: g.space.w - g.body.w,
    y: g.space.h - g.body.h,
    z: g.space.d - g.body.d,
  };
}
export function dragPosition(d, dx, dy, angle, wall) {
  const changes = {};
  const put = (axis, pixels, scale) => {
    const limit = d.limits[axis],
      start = d.q[axis];
    if (!pixels || scale <= 0) return;
    if (limit < 0) {
      if (Math.abs(pixels) >= 4) d.blocked = true;
      return;
    }
    const snap = Math.min(8, (limit * scale) / 4);
    let raw = start + pixels / scale;
    let next = Math.min(limit, Math.max(0, Math.round(raw / 10) * 10));
    // The tap margin already consumed the first 5 px. Only attract the destination edge.
    if (pixels > 0 && (limit - raw) * scale <= snap) next = limit;
    else if (pixels < 0 && raw * scale <= snap) next = 0;
    if (next !== start) changes[axis] = next;
  };
  d.blocked = false;
  put(angle === "Zij" ? "z" : "x", dx, d.scale.horizontal);
  if (angle === "Boven") put("z", dy, d.scale.vertical);
  else if (wall) put("y", -dy, d.scale.vertical);
  return { ...d.start, ...changes };
}
