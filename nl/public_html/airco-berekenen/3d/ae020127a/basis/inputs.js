import { jsx as _jsx, jsxs as _jsxs } from "/airco-berekenen/3d/ae020127a/lib/react-jsx-runtime.js";
import { useEffect, useState, useId } from "/airco-berekenen/3d/ae020127a/lib/react.js";
export function Field({ label, value, on, min = 0, max = 30000, digits = 0, unit = "mm", check, }) {
    const format = (v) => String(v).replace(".", ",");
    const [text, set] = useState(format(value)), [error, warn] = useState(""), id = useId();
    useEffect(() => {
        set(format(value));
        warn("");
    }, [value]);
    function commit() {
        const n = Number(text.replace(",", "."));
        const msg = !/^-?(?:\d+|\d*[.,]\d+)$/.test(text.trim())
            ? "Vul een getal in."
            : check?.(n) ||
                (n < min || n > max
                    ? "Kies " + min + " t/m " + max + "."
                    : +n.toFixed(digits) !== n
                        ? digits
                            ? "Maximaal " + digits + " decimalen."
                            : "Gebruik een heel getal."
                        : "");
        warn(msg);
        if (!msg) {
            if (n !== value)
                on(n);
            set(format(n));
        }
    }
    return (_jsxs("label", { children: [label, unit ? " (" + unit + ")" : "", _jsx("input", { value: text, "aria-label": label + (unit ? " (" + unit + ")" : ""), inputMode: "decimal", "aria-invalid": !!error, "aria-describedby": error ? id : undefined, onChange: (e) => {
                    set(e.target.value);
                    warn("");
                }, onBlur: commit, onKeyDown: (e) => {
                    if (e.key === "Enter") {
                        e.preventDefault();
                        e.currentTarget.blur();
                    }
                    if (e.key === "Escape") {
                        e.stopPropagation();
                        set(format(value));
                        warn("");
                    }
                } }), error && (_jsxs("span", { className: "error", role: "alert", id: id, children: [error, " Vorige waarde blijft gelden."] }))] }));
}
export function Slider({ label, value, max, on, end, min = 0, unit = "mm", }) {
    return (_jsxs("label", { className: "slider", children: [_jsxs("span", { children: [label, " ", _jsxs("strong", { children: [value, " ", unit] })] }), _jsx("input", { type: "range", "aria-valuetext": value + " " + (unit === "°" ? "graden" : unit), min: min, max: Math.max(min, max), value: value, onChange: (e) => on(+e.target.value), onPointerUp: end, onKeyUp: end, onBlur: end, onPointerCancel: end })] }));
}
export function Units({ r, change, out, }) {
    const k = out ? "ext" : "unit";
    return (_jsxs("details", { children: [_jsx("summary", { children: "Toestel en vrije ruimte" }), _jsx("p", { children: "Voorbeeld in mm, gebaseerd op de kastmaten van Daikin FTXF25E / RXF25E. Pas aan voor je eigen model. Geen productkeuze." }), _jsx("div", { className: "grid", children: ["w", "h", "d", "gap"].map((id, i) => (_jsx(Field, { label: ["Breedte", "Hoogte", "Diepte", "Vrije ruimte"][i], min: [300, 100, 80, 0][i], max: [3000, 2500, 1500, 3000][i], value: r[k][id], on: (v) => change((t) => {
                        t[k][id] = v;
                    }) }, id))) }), _jsx("p", { children: "Vrije ruimte is een zelfgekozen tekenmarge aan beide kanten en boven, geen installatieafstand. Binnen telt de marge ook v\u00F3\u00F3r het toestel en bij obstakels. Buiten tekenen we minstens 40 mm achter de kast." })] }));
}
