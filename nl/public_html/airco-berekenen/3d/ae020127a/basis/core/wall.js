export function segments(points, ids = points.map((_, i) => i)) {
    return points.map(([x, z], i) => {
        const [b, c] = points[(i + 1) % points.length], len = Math.hypot(b - x, c - z);
        if (!len)
            throw RangeError("zero-length segment");
        const dx = (b - x) / len, dz = (c - z) / len;
        return {
            id: ids[i],
            x,
            z,
            len,
            dx,
            dz,
            point: (s, t = 0) => [
                x + dx * s - dz * t,
                z + dz * s + dx * t,
            ],
            local: (a, b) => [
                (a - x) * dx + (b - z) * dz,
                (b - z) * dx - (a - x) * dz,
            ],
        };
    });
}
export const overlap = (x, w, y, h) => x < y + h && x + w > y;
/** Occupied interval on a wall -> forbidden left offsets. Touching is allowed. */
export function occupied(start, width, body, gap, reason) {
    return { lo: start - body - gap + 1, hi: start + width + gap - 1, reason };
}
/** Sorted inclusive free intervals, cause of a conflict and nearest valid offset. */
export function placement(length, body, gap, blocks, errors) {
    const min = gap, max = Math.floor(length - body - gap);
    let ranges = min <= max ? [{ lo: min, hi: max }] : [];
    for (const { lo, hi } of blocks) {
        if (hi < lo)
            continue;
        ranges = ranges.flatMap((q) => hi < q.lo || lo > q.hi
            ? [q]
            : [
                ...(lo > q.lo ? [{ lo: q.lo, hi: lo - 1 }] : []),
                ...(hi < q.hi ? [{ lo: hi + 1, hi: q.hi }] : []),
            ]);
    }
    function conflict(x) {
        return min > max
            ? errors.short
            : x < min || x > max
                ? errors.edge
                : blocks.find((q) => q.lo <= x && x <= q.hi)?.reason;
    }
    function nearest(x) {
        let best = null;
        for (const q of ranges) {
            const v = Math.max(q.lo, Math.min(q.hi, Math.round(x)));
            if (best === null || Math.abs(x - v) < Math.abs(x - best))
                best = v;
        }
        return best;
    }
    return { ranges, conflict, nearest };
}
