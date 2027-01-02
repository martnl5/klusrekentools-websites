import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "/airco-berekenen/3d/ae020127a/lib/react-jsx-runtime.js";
import { Focus, Wind, ArrowLeftRight, Check } from "/airco-berekenen/3d/ae020127a/app/icons.js";
import { zone, conflict } from "./geometry.js";
import { wallNames } from "./nl.js";
import { Field, Slider, Units } from "./fields.js";
export function Controls({ design }) {
    const { out, r, b, u, len, x, flat, move, api, end, change, a, pick, flow, swap, lock, } = design;
    const spans = zone(r, b, out).ranges;
    const pos = (_jsxs(_Fragment, { children: [_jsx(Slider, { label: out ? "Vanaf links, van binnen gezien" : "Vanaf links op de wand", value: x, min: spans[0]?.lo ?? 0, max: spans.at(-1)?.hi ?? Math.max(0, len - u.w), on: (v) => move(v, true), end: end }), _jsxs("div", { className: "distances", children: [_jsxs("span", { children: ["Rechts ", len - u.w - x, " mm"] }), _jsxs("span", { children: ["Hoogte ", out ? 0 : b.y, " mm"] }), _jsxs("span", { children: ["Boven ", r.h - u.h - (out ? 0 : b.y), " mm"] })] }), spans.length > 1 && (_jsx("div", { className: "row", children: spans.map((q) => (_jsxs("button", { onClick: () => move(Math.round((q.lo + q.hi) / 2)), children: ["Vrij \u00B7 ", q.lo, "\u2013", q.hi, " mm"] }, q.lo))) })), _jsxs("details", { children: [_jsx("summary", { children: "Exacte plek en afstanden" }), _jsxs("div", { className: "grid", children: [_jsx(Field, { label: "Vanaf links", value: x, on: move }), !out && (_jsx(Field, { label: "Onderkant", value: b.y, on: (v) => change((t) => {
                                    t.place.y = v;
                                    t.place.own = true;
                                }) }))] }), _jsxs("p", { children: ["Links ", x, " mm \u00B7 rechts ", len - u.w - x, " mm \u00B7 boven", " ", r.h - u.h - (out ? 0 : b.y), " mm \u00B7 tekenmarge ", u.gap, " mm.", " ", out
                                ? "Gezien vanuit de kamer."
                                : "Kijk naar de gekozen wand vanuit de kamer."] }), !flat && (_jsxs(_Fragment, { children: [_jsxs("button", { onClick: () => api.current?.cmd("detail"), children: [_jsx(Focus, {}), "Bekijk van dichtbij"] }), _jsx("button", { className: "turnExtra", onClick: () => api.current?.cmd("turn"), children: "Draai de kamer" })] }))] })] }));
    return !out ? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "line", children: [_jsx("h3", { children: b.own ? "Schuif of richt" : "Tik op een wand" }), _jsx("span", { className: "tag", children: b.own ? "Jouw plek" : "Voorbeeldplek" })] }), _jsx("div", { className: "walls", children: a.sides.map((s) => (_jsx("button", { "aria-pressed": s.id === b.wall, onClick: () => pick(s.id), children: s.name }, s.id))) }), _jsxs("button", { className: "flow", "aria-pressed": b.flow, onClick: () => change((t) => {
                    t.place.flow = !t.place.flow;
                }), children: [_jsx(Wind, {}), "Blaasrichting ", _jsx("span", { className: "toggle" })] }), b.flow && (_jsxs(_Fragment, { children: [_jsxs("p", { className: "hint", children: [flow.some((l) => l.bed)
                                ? "Het bed ligt in de getekende richting. "
                                : "", "Alleen een schets, geen voorspelling van tocht of bereik."] }), _jsx(Slider, { label: "Richting vanaf recht vooruit", min: -60, max: 60, unit: "\u00B0", value: b.angle, on: (v) => change((t) => {
                            t.place.angle = v;
                        }, true), end: end })] })), pos, _jsx("small", { className: "info", children: "Voorbeeldinrichting \u00B7 pas meubels en openingen onderaan aan. De plek verandert de berekening niet." }), r.alt && (_jsxs("div", { className: "compare", children: [_jsx("b", { children: "Vergelijken \u00B7 wissel met dezelfde camera" }), _jsxs("p", { children: [wallNames[b.wall], " op ", b.x, " mm of ", wallNames[r.alt.wall], " op", " ", r.alt.x, " mm"] }), _jsxs("div", { className: "row", children: [_jsxs("button", { onClick: swap, children: [_jsx(ArrowLeftRight, {}), "Wissel opstelling"] }), _jsxs("button", { onClick: () => {
                                    lock(false);
                                    change((t) => {
                                        t.alt = null;
                                    });
                                    api.current?.cmd("reset");
                                }, children: [_jsx(Check, {}), "Kies huidige plek"] })] })] })), _jsxs("details", { children: [_jsx("summary", { children: "Vergelijk twee plekken" }), _jsx("p", { children: "Bewaar de huidige plek, kies daarna een andere wand of afstand. Wissel met dezelfde camera. Alleen de plek en blaasrichting wisselen." }), r.alt && (_jsx(_Fragment, { children: _jsxs("p", { children: ["Bewaard \u00B7 ", wallNames[r.alt.wall], " op ", r.alt.x, " mm", " ", conflict(r, r.alt)] }) })), _jsx("button", { onClick: () => {
                            lock(true);
                            change((t) => {
                                t.alt = { ...t.place };
                            });
                        }, children: r.alt ? "Vervang bewaarde plek" : "Bewaar eerste plek" })] })] })) : (_jsxs(_Fragment, { children: [_jsx("h3", { children: "Buiten bij de achterwand" }), _jsx("p", { children: "Voorbeeld op de grond, van buiten gezien. Links en rechts zijn gespiegeld. Controleer of dit een buitenwand is." }), pos, _jsx(Units, { r: r, out: true, change: change })] }));
}
