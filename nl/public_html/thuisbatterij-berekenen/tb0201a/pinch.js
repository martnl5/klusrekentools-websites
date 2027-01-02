                     
                                             
                
          
// OrbitControls owns a single touch. Cancel its pointer before taking ownership
// of both contacts, then swallow the remaining finger until the last release.
export function pinch(
  canvas                   ,
  enabled               ,
  send       ,
) {
  const pts = new Map                          ();
  let base = 0,
    active = false,
    locked = false,
    frame = 0,
    synthetic = false;
  const distance = () => {
    const [[x, y], [u, v]] = [...pts.values()];
    return Math.hypot(u - x, v - y);
  };
  const stop = (cancel         ) => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (active) send(cancel ? "cancel" : "end", distance() / base);
    active = false;
  };
  const clear = () => {
    stop(true);
    pts.clear();
    locked = false;
  };
  const handle = (e              ) => {
    if (synthetic || e.pointerType !== "touch") return;
    const id = e.pointerId;
    if (e.type === "pointerdown") {
      if (!enabled() && !locked) return;
      pts.set(id, [e.clientX, e.clientY]);
      if (pts.size === 2 && !locked) {
        const first = [...pts.keys()][0];
        synthetic = true;
        try {
          canvas.dispatchEvent(
            new PointerEvent("pointercancel", {
              pointerId: first,
              pointerType: "touch",
              bubbles: true,
            }),
          );
        } finally {
          synthetic = false;
        }
        for (const pointer of pts.keys()) canvas.setPointerCapture(pointer);
        locked = true;
        base = distance();
        active = base > 4;
        if (active) send("start", 1);
      } else if (pts.size > 2) stop(true);
    } else if (!pts.has(id)) return;
    if (locked) {
      e.stopImmediatePropagation();
      if (e.cancelable) e.preventDefault();
    }
    if (e.type === "pointermove") {
      pts.set(id, [e.clientX, e.clientY]);
      if (active && !frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (active) send("move", distance() / base);
        });
    } else if (e.type !== "pointerdown") {
      stop(e.type !== "pointerup");
      pts.delete(id);
      if (!pts.size) locked = false;
    }
  };
  const events = [
    "pointerdown",
    "pointermove",
    "pointerup",
    "pointercancel",
    "lostpointercapture",
  ]         ;
  for (const type of events) canvas.addEventListener(type, handle, true);
  window.addEventListener("blur", clear);
  return () => {
    clear();
    for (const type of events) canvas.removeEventListener(type, handle, true);
    window.removeEventListener("blur", clear);
  };
}
