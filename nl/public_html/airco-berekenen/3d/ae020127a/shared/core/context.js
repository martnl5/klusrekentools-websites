import { txt } from "./language.js";
export function context(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx)
        throw Error(txt.canvas);
    return ctx;
}
