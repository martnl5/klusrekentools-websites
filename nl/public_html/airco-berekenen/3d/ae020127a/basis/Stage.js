import { jsx as _jsx, jsxs as _jsxs } from "/airco-berekenen/3d/ae020127a/lib/react-jsx-runtime.js";
import { useEffect, useLayoutEffect, useRef, useState } from "/airco-berekenen/3d/ae020127a/lib/react.js";
import { fitPlan } from "./frame.js";
import { grips } from "./grips.js";
import { Plan } from "./Plan.js";
// Move only the inner depth annotation. The room and the airflow stay at scale.
function placeDepthLabel(svg, label, buttons) {
    const box = label.getBoundingClientRect();
    const matrix = svg.getScreenCTM();
    const scale = matrix.a;
    const room = svg.querySelector("polygon").getBBox();
    const depth = room.height * scale;
    const occupied = [...buttons];
    for (const shape of svg.querySelectorAll("g rect, g circle, g line:not([stroke=transparent]), .flatUnit")) {
        // Firefox includes the stroke in client bounds. Start from the SVG
        // geometry instead so all browsers count the stroke exactly once.
        const rect = shape.getBBox();
        const pad = (Number(shape.getAttribute("stroke-width")) * scale) / 2;
        occupied.push(new DOMRect(matrix.e + scale * rect.x - pad, matrix.f + scale * rect.y - pad, scale * rect.width + 2 * pad, scale * rect.height + 2 * pad));
    }
    const inStrip = occupied.filter(b => b.right + 3 > box.left && b.left - 3 < box.right);
    const offset = [0, -0.25, 0.25, -0.125, 0.125, -0.35, 0.35].find(part => (0.5 - Math.abs(part)) * depth > box.height / 2 + 5 &&
        inStrip.every(b => box.bottom + part * depth <= b.top - 3 || box.top + part * depth >= b.bottom + 3));
    if (offset)
        label.style.setProperty("--depth-offset", offset * room.height + "px");
}
export function Stage({ r, out, pick, edit, fixed, api, flat, setFlat, fail, }) {
    const host = useRef(null), [loading, setLoading] = useState(true), [zoom, setZoom] = useState(1);
    const latest = useRef({ r, out, pick, fixed, fail, edit, zoom });
    latest.current = { r, out, pick, fixed, fail, edit, zoom };
    useEffect(() => {
        if (flat)
            return;
        let valid = true;
        const fallback = () => {
            if (valid) {
                setFlat(true);
                latest.current.fail();
            }
        };
        setLoading(true);
        const check = document.createElement("canvas").getContext("webgl2");
        if (!check) {
            fallback();
            return;
        }
        check.getExtension("WEBGL_lose_context")?.loseContext();
        import("./view.js")
            .then(({ mount }) => {
            if (!valid || !host.current)
                return;
            api.current = mount(host.current, (id) => latest.current.pick(id), fallback, (kind, v) => latest.current.edit(kind, v));
            api.current.update(latest.current.r, latest.current.out, false);
            setLoading(false);
        })
            .catch(fallback);
        return () => {
            valid = false;
            api.current?.dispose();
            api.current = null;
            host.current?.replaceChildren();
        };
    }, [flat]);
    useLayoutEffect(() => {
        if (!flat)
            api.current?.update(r, out, fixed);
    }, [r, out, flat, fixed]);
    const overlay = useRef(null);
    const refresh = useRef(() => { });
    useLayoutEffect(() => {
        const el = overlay.current;
        if (!flat || !el)
            return;
        const sheet = el.previousElementSibling;
        const svg = sheet.querySelector("svg");
        function project(x, y, z) {
            const { r, out } = latest.current;
            const point = new DOMPoint(x * 1000, out ? r.h - y * 1000 : z * 1000).matrixTransform(svg.getScreenCTM());
            const box = el.getBoundingClientRect();
            return { x: point.x - box.left, y: point.y - box.top };
        }
        const controls = grips(el, project, (k, v) => latest.current.edit(k, v), () => setZoom((z) => (z === 1 ? 1.6 : 1)), true);
        refresh.current = () => {
            const { r, out, fixed } = latest.current;
            if (!el.clientWidth || !svg.getScreenCTM())
                return;
            sheet.style.transform = "none";
            if (el.clientWidth >= 150) {
                const { scale, offset } = fitPlan(r, out, project, el.clientWidth, fixed, latest.current.zoom);
                sheet.style.transform =
                    "translate(" +
                        offset +
                        "px," +
                        (el.clientHeight * (1 - scale)) / 2 +
                        "px) scale(" +
                        scale +
                        ")";
            }
            controls.update(r, out);
            const buttons = Array.from(el.querySelectorAll("button:not([hidden])"), (b) => b.getBoundingClientRect());
            const viewport = el.getBoundingClientRect();
            for (const label of svg.querySelectorAll(":scope > text")) {
                label.classList.remove("insideMeasure");
                label.style.removeProperty("--depth-offset");
                // On the right wall the controls move the plan towards its left edge.
                // Move only the depth label into a clear strip inside the plan.
                let t = label.getBoundingClientRect();
                if (!out && r.place.wall === 1 && label.hasAttribute("transform") && t.left < viewport.left) {
                    label.classList.add("insideMeasure");
                    placeDepthLabel(svg, label, buttons);
                    t = label.getBoundingClientRect();
                }
                label.classList.toggle("obscured", t.left < viewport.left ||
                    t.right > viewport.right ||
                    buttons.some((b) => t.right > b.left - 3 &&
                        t.left < b.right + 3 &&
                        t.top < b.bottom + 3 &&
                        t.bottom > b.top - 3));
            }
        };
        const resize = new ResizeObserver(() => refresh.current());
        resize.observe(el);
        return () => {
            resize.disconnect();
            el.replaceChildren();
            refresh.current = () => { };
        };
    }, [flat]);
    useLayoutEffect(() => refresh.current(), [r, out, fixed, zoom, flat]);
    function cmd(key) {
        if (flat)
            setZoom((z) => key === "reset"
                ? 1
                : Math.max(0.7, Math.min(4, z * (key === "in" ? 1.25 : 0.8))));
        else
            api.current?.cmd(key);
    }
    useLayoutEffect(() => { if (host.current)
        host.current.viewCommand = cmd; });
    return (_jsxs("div", { className: "stage", "aria-busy": !flat && loading, children: [_jsx("div", { className: "view", ref: host, hidden: flat }), (flat || loading) && (_jsxs("div", { className: "paper", children: [_jsx("div", { className: "sheet", children: _jsx(Plan, { r: r, out: out, choose: pick, edit: edit, zoom: zoom }) }), flat && _jsx("div", { className: "flatControls", ref: overlay })] }))] }));
}
