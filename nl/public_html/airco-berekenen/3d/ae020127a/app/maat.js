import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "/airco-berekenen/3d/ae020127a/lib/react-jsx-runtime.js";
import { useLayoutEffect, useRef, useState } from '/airco-berekenen/3d/ae020127a/lib/react.js';
import { axes, metric, resize, number } from './room.js';
import { Icon } from './icons.js';
import { inputError } from '/airco-berekenen/3d/ae020127a/basis/model.js';
const codes = { w: 'l', d: 'b', h: 'h' };
export const steps = { w: 100, d: 100, h: 50 };
export const clamp = n => Math.min(30000, Math.max(500, Math.round(n / 10) * 10));
export function Measure({ r, axis, change, flat, edit, end }) {
    const ref = useRef(null), drag = useRef(null), moved = useRef(false);
    useLayoutEffect(() => {
        const handle = ref.current, el = handle.parentElement.querySelector('.view');
        function draw(project, room, out) {
            if (out)
                return;
            el.lastProject = project;
            const w = room.w / 1000, d = room.d / 1000, h = room.h / 1000;
            const [a, b] = axis === 'w' ? [project(0, 0, d), project(w, 0, d)] : axis === 'd' ? [project(0, 0, 0), project(0, 0, d)] : [project(0, h, 0), project(0, 0, 0)];
            const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
            const dx = axis === 'w' ? 0 : -51, dy = axis === 'w' ? 33 : 2;
            const cx = Math.max(handle.offsetWidth / 2 + 5, Math.min(el.clientWidth - handle.offsetWidth / 2 - 5, x + dx));
            const cy = Math.max(26, Math.min(el.clientHeight - 25, y + dy));
            handle.style.left = cx + 'px';
            handle.style.top = cy + 'px';
            const line = handle.previousElementSibling;
            for (const [k, [p, q]] of [[0, [a, b]], [1, [{ x, y }, { x: cx, y: cy }]]]) {
                const l = line.children[k];
                for (const [attr, v] of Object.entries({ x1: p.x, y1: p.y, x2: q.x, y2: q.y }))
                    l.setAttribute(attr, v);
            }
            for (const [k, p] of [a, b].entries()) {
                const dot = line.children[k + 2];
                dot.setAttribute('cx', p.x);
                dot.setAttribute('cy', p.y);
            }
        }
        if (!flat) {
            el.drawMeasure = draw;
            if (el.lastProject)
                draw(el.lastProject, r, false);
        }
        return () => { delete el.drawMeasure; };
    }, [axis, flat, r]);
    function move(e) {
        const t = drag.current;
        if (!t || t.id !== e.pointerId)
            return;
        const diff = axis === 'h' ? t.y - e.clientY : e.clientX - t.x;
        if (!moved.current && Math.abs(diff) < 4)
            return;
        moved.current = true;
        const mm = clamp(t.start + Math.round(diff / 4) * (axis === 'h' ? 20 : 50));
        change(room => resize(room, axis, mm), true);
    }
    function stop() { drag.current = null; end(); }
    return _jsxs(_Fragment, { children: [_jsxs("svg", { className: "measureline", hidden: flat, "aria-hidden": "true", children: [_jsx("line", {}), _jsx("line", {}), _jsx("circle", { r: "4" }), _jsx("circle", { r: "4" })] }), _jsxs("button", { ref: ref, className: 'measure ' + axis + (flat ? ' flat' : ''), "aria-label": axes[axis] + ' op de kamer, ' + metric(r[axis]) + ' meter. Tik voor invoer of sleep.', onPointerDown: e => { if (e.button || !e.isPrimary)
                    return; moved.current = false; drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, start: r[axis] }; e.currentTarget.setPointerCapture(e.pointerId); }, onPointerMove: move, onLostPointerCapture: stop, onPointerCancel: stop, onPointerUp: stop, onClick: e => { if (!moved.current || !e.detail)
                    edit(); moved.current = false; }, onKeyDown: e => { if (!/^Arrow/.test(e.key))
                    return; e.preventDefault(); change(t => resize(t, axis, clamp(t[axis] + (/Left|Down/.test(e.key) ? -1 : 1) * steps[axis]))); }, children: [_jsx(Icon, { name: "drag" }), metric(r[axis]), " m"] })] });
}
export function NumberBox({ label, value, unit, code, onValue, select, identifier }) {
    const str = () => code === 'price' ? value.toLocaleString('nl-NL', { useGrouping: false, minimumFractionDigits: 2, maximumFractionDigits: 4 }) : String(value).replace('.', ',');
    const [text, set] = useState(str), [error, warn] = useState('');
    const input = useRef(null), last = useRef(false);
    useLayoutEffect(() => { if (input.current !== document.getElementById("airco-eenvoud").shadowRoot.activeElement || !last.current) {
        set(str());
        warn('');
    } }, [value]);
    function update(raw, final = false) {
        if (code === 'price' && !raw.trim()) {
            warn('');
            if (value !== 0)
                onValue(0, !final);
            last.current = true;
            return true;
        }
        const n = Number(raw.replace(',', '.')), msg = !/^\d*([.,]\d+)?$/.test(raw.trim()) || !raw.trim() ? 'Vul een getal in.' : inputError(code, n);
        if (msg) {
            warn(final || !raw || !/^\d+[.,]$/.test(raw) ? msg : '');
            return false;
        }
        warn('');
        if (n !== value) {
            onValue(n, !final);
            last.current = true;
        }
        return true;
    }
    const id = identifier || code;
    return _jsxs("div", { className: "box", children: [_jsx("label", { htmlFor: id, children: label }), _jsxs("div", { className: "field", children: [_jsx("input", { id: id, ref: input, inputMode: "decimal", "aria-invalid": !!error, "aria-describedby": id + '-unit' + (error ? ' ' + id + '-err' : ''), value: text, onFocus: e => { last.current = false; select?.(); e.target.select(); }, onChange: e => { set(e.target.value); update(e.target.value); }, onBlur: e => { if (update(e.target.value, true))
                            set(str()); last.current = false; onValue(null, false); }, onKeyDown: e => { if (e.key === 'Escape') {
                            e.preventDefault();
                            e.stopPropagation();
                            set(str());
                            warn('');
                        } if (e.key === 'Enter') {
                            e.preventDefault();
                            if (update(text, true))
                                e.currentTarget.blur();
                        } } }), _jsx("span", { id: id + '-unit', children: unit })] }), error && _jsxs("div", { className: "error", role: "alert", id: id + '-err', children: [error, " De laatste geldige waarde blijft staan. ", _jsx("button", { onClick: () => { set(str()); warn(''); }, children: "Herstel" })] })] });
}
export function Dimensions({ design: d, setAxis }) {
    return _jsx("div", { className: "grid lengths", children: Object.entries(axes).map(([k, label]) => _jsx(NumberBox, { label: label, identifier: 'maat-' + k, value: d.r[k] / 1000, unit: "m", code: codes[k], select: () => setAxis(k), onValue: (n, join) => n === null ? d.end() : d.change(t => resize(t, k, Math.round(n * 1000)), join) }, k)) });
}
export function Scale({ design: d, axis, setAxis, edit, feedback }) {
    const { r, change, end } = d;
    const v = r[axis], max = Math.max(axis === 'h' ? 5000 : 10000, Math.ceil(v / 5000) * 5000);
    function increment(dir) { change(t => resize(t, axis, clamp(t[axis] + dir * steps[axis]))); }
    return _jsxs("div", { className: "scale", children: [_jsxs("div", { className: "axisRow", children: [_jsx("div", { className: "axis", children: Object.entries(axes).map(([k, n]) => _jsx("button", { "aria-pressed": axis === k, onClick: () => setAxis(k), children: n }, k)) }), _jsxs("button", { className: "edit", "aria-label": axes[axis] + ' precies invullen', onClick: edit, children: [metric(v), " m", _jsx(Icon, { name: "pen" })] })] }), _jsxs("div", { className: "slide", children: [_jsx("button", { "aria-label": axes[axis] + ' verkleinen', disabled: v <= 500, onClick: () => increment(-1), children: _jsx(Icon, { name: "minus" }) }), _jsx("input", { "aria-label": axes[axis] + ' aanpassen', "aria-valuetext": metric(v) + ' meter', type: "range", min: "500", max: max, step: "10", value: v, style: { '--progress': 100 * (v - 500) / (max - 500) + '%' }, onChange: e => change(t => resize(t, axis, +e.target.value), true), onPointerUp: end, onKeyUp: end, onBlur: end, onPointerCancel: end }), _jsx("button", { "aria-label": axes[axis] + ' vergroten', disabled: v >= 30000, onClick: () => increment(1), children: _jsx(Icon, { name: "plus" }) })] }), _jsxs("div", { className: "mini", children: [_jsxs("span", { children: [r.example ? 'Voorbeeld' : 'Inhoud', " \u00B7 ", _jsxs("b", { children: [number(d.a.volume), " m\u00B3"] })] }), _jsxs("strong", { children: ["Koelvermogen ", _jsx("span", { children: d.f[0] })] })] }), feedback && _jsx("div", { className: "explain", children: feedback })] });
}
