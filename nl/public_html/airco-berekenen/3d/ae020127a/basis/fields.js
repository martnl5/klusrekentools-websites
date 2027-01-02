import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "/airco-berekenen/3d/ae020127a/lib/react-jsx-runtime.js";
import { decor as decorKitchen } from "/airco-berekenen/3d/ae020127a/app/room.js";
import { useState } from "/airco-berekenen/3d/ae020127a/lib/react.js";
import { furniture, } from "./model.js";
import { decor, items, meters } from "./nl.js";
import { newOpening, walls, badItem, badHole } from "./geometry.js";
import { Plus, Trash2 } from "/airco-berekenen/3d/ae020127a/app/icons.js";
export { Field, Slider, Units } from "./inputs.js";
import { Field, Units } from "./inputs.js";
export function Refine({ r, change }) {
    const [problem, showProblem] = useState("");
    const sides = walls(r);
    return (_jsxs(_Fragment, { children: [_jsxs("details", { children: [_jsx("summary", { children: "Kamervorm en inrichting" }), _jsx("div", { className: "row", children: ["▭ Rechthoek", "◣ L-vorm"].map((x, i) => (_jsx("button", { "aria-pressed": r.L === !!i, onClick: () => change((t) => {
                                t.L = !!i;
                                t.cw = Math.min(t.cw, t.w - 1);
                                t.cd = Math.min(t.cd, t.d - 1);
                                t.example = false;
                            }), children: x }, x))) }), r.L && (_jsxs(_Fragment, { children: [_jsx("p", { children: "Uitsparing rechtsvoor. We trekken deze af van de volle rechthoek in de rekenhulp." }), _jsx("div", { className: "grid", children: ["cw", "cd"].map((k, i) => (_jsx(Field, { label: i ? "Diepte eraf" : "Breedte eraf", value: r[k] / 1000, unit: "m", min: 0.001, digits: 3, max: ((i ? r.d : r.w) - 1) / 1000, on: (n) => change((t) => {
                                        t[k] = Math.round(n * 1000);
                                    }) }, k))) })] })), _jsxs("div", { className: "grid", children: [_jsxs("label", { children: ["Inrichting", _jsxs("select", { "aria-label": "Inrichting", value: r.layout === 2 && r.calc.roomType === 1.1 && r.objects.length ? 3 : r.layout, onChange: (e) => {
                                            const n = +e.target.value;
                                            change((t) => {
                                                t.layout = n === 3 ? 2 : n;
                                                t.objects = n === 3 ? decorKitchen(t) : furniture(t.w, t.d, n);
                                            });
                                        }, children: [r.calc.roomType === 1.1 && _jsx("option", { value: 3, children: "Keuken" }), decor.map((x, i) => (_jsx("option", { value: i, children: x }, x)))] })] }), _jsxs("label", { children: ["Achterwand", _jsx("select", { "aria-label": "Achterwand", value: r.skin, onChange: (e) => {
                                            const n = +e.target.value;
                                            change((t) => {
                                                t.skin = n;
                                            });
                                        }, children: ["Salie", "Blauw", "Klei"].map((x, i) => (_jsx("option", { value: i, children: x }, x))) })] })] }), _jsx("p", { children: "Wisselen van inrichting vervangt de meubels. Ramen en deuren blijven staan. Gebruik Ongedaan maken om te herstellen." })] }), _jsxs("details", { children: [_jsxs("summary", { children: ["Ramen en deuren (", r.holes.length, ")"] }), _jsx("p", { children: "Vanaf de linkerzijde als je binnen naar de wand kijkt. Een deur begint op de vloer." }), r.holes.map((o, i) => (_jsxs("section", { children: [_jsxs("b", { children: [o.door ? "Deur" : "Raam", " ", i + 1] }), badHole(r, o) && (_jsx("p", { className: "error", children: "Past niet of overlapt. Pas de maat of wand aan." })), _jsxs("label", { children: ["Wand", _jsxs("select", { value: o.wall, onChange: (e) => {
                                            const v = +e.target.value;
                                            change((t) => {
                                                t.holes[i].wall = v;
                                            });
                                        }, children: [!sides.some((a) => a.id === o.wall) && (_jsx("option", { value: o.wall, children: "Kies opnieuw" })), sides.map((a) => (_jsxs("option", { value: a.id, children: [a.name, " \u00B7 ", meters(a.len)] }, a.id)))] })] }), _jsx("div", { className: "grid", children: ["x", "w", "h", "y"].map((k, j) => o.door && j === 3 ? null : (_jsx(Field, { label: ["Vanaf links", "Breedte", "Hoogte", "Onderkant"][j], min: [0, 150, 100, 0][j], value: o[k], on: (v) => change((t) => {
                                        t.holes[i][k] = v;
                                    }) }, k))) }), _jsxs("button", { onClick: () => change((t) => t.holes.splice(i, 1)), children: [_jsx(Trash2, {}), "Verwijder ", o.door ? "deur" : "raam"] })] }, i))), _jsxs("div", { className: "row", children: [problem && (_jsx("p", { role: "alert", className: "error", children: problem })), ["Raam", "Deur"].map((x, i) => (_jsxs("button", { disabled: r.holes.length >= 16, onClick: () => {
                                    const hole = newOpening(r, !!i);
                                    showProblem(hole
                                        ? ""
                                        : "Geen vrije plek voor deze maat. Controleer de unit of verklein een opening.");
                                    if (hole)
                                        change((t) => t.holes.push(hole));
                                }, children: [_jsx(Plus, {}), x] }, x)))] })] }), _jsxs("details", { children: [_jsxs("summary", { children: ["Meubels en obstakels (", r.objects.length, ")"] }), _jsx("p", { children: "Afstanden vanaf de linker- en achterwand op de plattegrond." }), r.objects.map((o, i) => (_jsxs("section", { children: [_jsxs("b", { children: [items[o.kind], " ", i + 1] }), badItem(r, o) && (_jsx("p", { className: "error", children: "Past niet of overlapt. Verplaats of verklein dit object." })), _jsx("div", { className: "grid", children: ["x", "z", "w", "d", "h"].map((k, j) => (_jsx(Field, { label: [
                                        "Vanaf links",
                                        "Vanaf achter",
                                        "Breedte",
                                        "Diepte",
                                        "Hoogte",
                                    ][j], value: o[k], min: j >= 2 ? 100 : 0, on: (v) => change((t) => {
                                        t.objects[i][k] = v;
                                    }) }, k))) }), _jsxs("button", { onClick: () => change((t) => t.objects.splice(i, 1)), children: [_jsx(Trash2, {}), "Verwijder ", items[o.kind].toLowerCase()] })] }, i))), _jsx("div", { className: "row", children: items.slice(0, 3).map((x, i) => (_jsxs("button", { disabled: r.objects.length >= 16, onClick: () => change((t) => t.objects.push(i === 2
                                ? { kind: 2, x: 0, z: 0, w: 600, d: 500, h: 2200 }
                                : furniture(4000, 3000, i)[0])), children: [_jsx(Plus, {}), x] }, x))) })] }), _jsx(Units, { r: r, change: change, out: false })] }));
}
