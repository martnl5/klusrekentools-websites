// Compatibility at the boundary with the original project format.
const empty = {
    cw: 0,
    cd: 0,
    x: 0,
    y: 0,
    window: 0,
    windowX: 0,
    windowH: 0,
    sill: 0,
    door: 0,
    doorX: 0,
};
export function legacy(c) {
    return { ...empty, ...c };
}
export function manualOpenings(c) {
    return "door" in c ? { ...c, door: 0, window: 0 } : c;
}
