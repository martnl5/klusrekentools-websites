import { useLayoutEffect } from '/airco-berekenen/3d/ae020127a/lib/react.js';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "/airco-berekenen/3d/ae020127a/lib/react-jsx-runtime.js";
import { useEffect, useState, useRef } from '/airco-berekenen/3d/ae020127a/lib/react.js';
import { createRoot } from '/airco-berekenen/3d/ae020127a/lib/react-dom-client.js';
import { useDesign, startError } from '/airco-berekenen/3d/ae020127a/basis/useDesign.js';
import { Stage } from '/airco-berekenen/3d/ae020127a/basis/Stage.js';
import { calc, format } from '/airco-berekenen/3d/ae020127a/basis/calc.js';
import { zone } from '/airco-berekenen/3d/ae020127a/basis/geometry.js';
import { names, category, selectRoom, metric, axes, number, resumeKey } from './room.js';
import { Icon, RoomIcon, Logo } from './icons.js';
import { Questions, Dialog, PrintPlan } from './details.js';
import { Measure, Scale } from './maat.js';
function App() {
    const d = useDesign(), { r, b, p, flat, change } = d;
    const [axis, setAxis] = useState('w'), [place, setPlace] = useState(false), [dialog, setDialog] = useState('');
    const [feedback, explain] = useState(''), [status, statusText] = useState(resumeKey ? 'Je laatste ontwerp is geopend.' : '');
    useLayoutEffect(()=>sync(d),[p]); const last = useRef(p), button = useRef(null), viewer = useRef(null);
    const isAir = place || d.out;
    function back() { window.scrollTo(0, 0); viewer.current?.focus({ preventScroll: true }); }
    function mode(air) { setPlace(air); if (!air)
        d.exterior(false); }
    function open(key) { button.current = document.getElementById("airco-eenvoud").shadowRoot.activeElement; d.note(''); setDialog(key); }
    function finish() { setDialog(''); requestAnimationFrame(() => button.current?.focus({ preventScroll: true })); }
    function cmd(key) { viewer.current.querySelector('.view')?.viewCommand?.(key); }
    function exact() {
        const target = document.getElementById('airco-eenvoud').shadowRoot.getElementById('maat-' + axis);
        target.focus({ preventScroll: true });
        target.select();
        target.scrollIntoView({ block: 'center' });
    }
    function setDimension(k) { mode(false); setAxis(k); }
    function amend(kind, value) {
        if (!isAir)
            return;
        if (kind === 'end')
            return d.end();
        if (kind === 'unit')
            d.move(value, true);
        else
            change(t => { t.place.angle = value; }, true);
    }
    function pick(id) { if (isAir && !d.out) {
        mode(true);
        d.pick(id);
    } }
    const why = () => {
        const base = d.origin.current, previous = base.rooms[base.active];
        const old = { p: base, r: previous, kw: format(calc(previous))[0] };
        if (old.p.active !== p.active)
            return '';
        if (old.kw !== d.f[0])
            return 'Van ' + old.kw + ' naar ' + d.f[0] + '.';
        if (old.r.w !== r.w || old.r.h !== r.h || old.r.d !== r.d || old.r.L !== r.L)
            return 'De inhoud verandert. Afgerond blijft het ' + d.f[0] + '.';
        if (category(old.r) !== category(r) && old.r.calc.roomType === r.calc.roomType)
            return 'Woon- en slaapkamers tellen even zwaar mee.';
        if (['seer', 'price', 'hours'].some(k => old.r.calc[k] !== r.calc[k]))
            return 'Het gebruik en je tarief veranderen het koelvermogen niet.';
        if (JSON.stringify(old.r.calc) !== JSON.stringify(r.calc))
            return 'Afgerond blijft het koelvermogen gelijk.';
        return 'De plek en richting veranderen het vermogen niet.';
    };
    useEffect(() => {
        if (last.current === p)
            return;
        const msg = why();
        explain(msg);
        statusText('');
        last.current = p;
    }, [p]);
    const warn = d.storage || d.err || d.bad[0] || d.notice || startError;
    function airControls() {
        const ranges = zone(r, b, d.out).ranges;
        return _jsxs("div", { className: "airbar", children: [_jsxs("div", { className: "row title", children: [_jsx("b", { children: d.out ? 'Achtergevel' : b.own ? 'Jouw plek' : 'Voorbeeldplek' }), _jsx("div", { className: "axis", children: ['Binnen', 'Buiten'].map((s, i) => _jsx("button", { "aria-pressed": d.out === !!i, onClick: () => d.exterior(!!i), children: s }, i)) })] }), !d.out && _jsx("div", { className: "walls", children: d.a.sides.map(s => _jsx("button", { "aria-pressed": s.id === b.wall, onClick: () => pick(s.id), children: s.name }, s.id)) }), ranges.length > 0 && _jsxs("label", { className: "slider", children: [_jsxs("span", { children: ["Plek op de wand ", _jsxs("b", { children: [d.x, " mm"] })] }), _jsx("input", { "aria-label": "Plek op de wand", type: "range", min: ranges[0].lo, max: ranges.at(-1).hi, value: d.x, onChange: e => d.move(+e.target.value, true), onBlur: d.end, onPointerUp: d.end, onKeyUp: d.end })] }), !d.out && b.flow && _jsxs("label", { className: "slider", children: [_jsxs("span", { children: ["Blaasrichting ", _jsxs("b", { children: [b.angle, "\u00B0"] })] }), _jsx("input", { "aria-label": "Blaasrichting draaien", type: "range", value: b.angle, min: "-60", max: "60", step: "5", onChange: e => amend('aim', +e.target.value), onPointerUp: d.end, onKeyUp: d.end, onBlur: d.end })] }), _jsxs("p", { children: [!d.out && b.flow && d.flow.some(q => q.bed) ? 'De getekende richting kruist het bed. ' : '', "De plek en richting veranderen het koelvermogen niet."] }), _jsxs("div", { className: "mini", children: [_jsxs("span", { children: ["Inhoud \u00B7 ", number(d.a.volume), " m\u00B3"] }), _jsxs("strong", { children: ["Koelvermogen ", d.f[0]] })] }), _jsxs("button", { className: "jump", onClick: () => { const el = document.getElementById('airco-eenvoud').shadowRoot.querySelector('#plek'); el.open = true; el.querySelector('summary').focus(); el.scrollIntoView(); }, children: ["Exacte plek en vergelijken ", _jsx(Icon, { name: "down" })] })] });
    }
    return _jsxs(_Fragment, { children: [_jsx("header", { children: _jsxs("div", { className: "container top", children: [_jsx("slot",{name:"site",children:_jsx("a",{className:"brand",href:"/airco-berekenen/",children:"Klusrekentools"})}), _jsxs("button", { id: "undo", "aria-label": "Ongedaan maken", onClick: () => d.history(true), "aria-disabled": !d.undo.current.length, children: [_jsx(Icon, { name: "undo" }), "Ongedaan"] }), !!d.redo.current.length && _jsx("button", { className: "square", title: "Opnieuw uitvoeren", "aria-label": "Opnieuw uitvoeren", onClick: () => d.history(false), children: _jsx(Icon, { name: "redo" }) }), _jsxs("button", { className: "planbutton", onClick: () => open('plan'), children: [_jsx(Icon, { name: "file" }), "Mijn plan"] }), _jsxs("button", { className: "help", "aria-label": "Hulp", onClick: () => open('help'), children: [_jsx(Icon, { name: "help" }), _jsx("span", { children: "Hulp" })] })] }) }), _jsxs("main", { className: "container", children: [_jsxs("div", { className: "choose", children: [_jsxs("h1", { "aria-label": "Welke ruimte wil je koelen?", children: ["Welke ruimte", _jsx("span", { children: " wil je koelen" }), "?"] }), _jsx("nav", { "aria-label": "Soort ruimte", children: names.map((label, i) => _jsxs("button", { "aria-pressed": category(r) === i, onClick: () => {
                                        mode(false);
                                        if (category(r) !== i)
                                            change(t => selectRoom(t, i));
                                    }, children: [_jsx(RoomIcon, { index: i }), label] }, i)) })] }), _jsxs("div", { className: "work", children: [_jsxs("section", { ref: viewer, "aria-label": "Je kamer", className: 'visual ' + (isAir ? 'placing' : 'measuring'), tabIndex: -1, children: [_jsxs("div", { className: "toolbar", children: [_jsxs("div", { className: "segment", children: [_jsxs("button", { "aria-pressed": !isAir, onClick: () => mode(false), children: [_jsx(Icon, { name: "ruler" }), "Maten"] }), _jsxs("button", { "aria-pressed": isAir, onClick: () => mode(true), children: [_jsx(Icon, { name: "move" }), "Airco", _jsx("span", { children: " plaatsen" })] })] }), _jsxs("div", { className: "tools", children: [!d.out && _jsxs("button", { title: "Blaasrichting tonen of verbergen", "aria-label": "Blaasrichting tonen", "aria-pressed": b.flow, onClick: () => change(t => { t.place.flow = !t.place.flow; }), children: [_jsx(Icon, { name: "air" }), _jsx("span", { children: "Richting" })] }), _jsx("button", { id: "switch", title: flat ? 'Bekijk in 3D' : 'Bekijk in 2D', onClick: () => { d.setFlat(!flat); d.note(''); }, children: flat ? '3D' : '2D' }), _jsx("button", { title: "Alles in beeld", "aria-label": "Alles in beeld", onClick: () => cmd('reset'), children: _jsx(Icon, { name: "fit" }) })] })] }), _jsxs("div", { className: "space", children: [_jsx(Stage, { r, flat, pick, out: d.out, edit: amend, fixed: d.compare && !!r.alt && !d.out, api: d.api, setFlat: d.setFlat, fail: () => d.note('3D is niet beschikbaar. Je kunt verder in 2D.') }), !isAir && _jsx(Measure, { r, axis, change, flat, end: d.end, edit: exact })] }), _jsxs("div", { className: "legend", children: [_jsxs("div", { className: "tip", children: [_jsx(Icon, { name: "hand" }), _jsx("span", { children: isAir ? (d.out ? 'Sleep de buitenunit' : 'Tik op een wand of verschuif de airco') : 'Sleep de maat of tik voor invoer' })] }), _jsx("div", { className: "turns", children: [['less', 'Uitzoomen', 'out'], ['zoom', 'Inzoomen', 'in'], ...(!flat ? [['reverse', 'Draai links', 'reverse'], ['turn', 'Draai rechts', 'turn']] : [])].map(([icon, label, key]) => _jsx("button", { title: label, "aria-label": label, onClick: () => cmd(key), children: _jsx(Icon, { name: icon }) }, key)) })] }), _jsxs("div", { className: "pad", children: [warn && _jsxs("div", { className: "warning", role: "status", children: [warn, d.err && _jsx("button", { onClick: d.repair, children: "Zoek vrije plek" })] }), isAir ? airControls() : _jsx(Scale, { design: d, edit: exact, setAxis: setDimension, axis, feedback })] }), _jsxs("div", { className: "caption", children: [status && _jsxs("span", { children: [status, " "] }), "Voorbeeldinrichting \u00B7 ", d.out ? 'Buiten bij de achtergevel' : b.flow ? 'Blauwe lijnen tonen alleen de richting, geen koelbereik.' : 'Richting verborgen.'] })] }), _jsx(Questions, { feedback: feedback, d: d, open: open, setAxis: setDimension, place: place, setPlace: mode, back: back }, p.active)] }), _jsxs("footer", { children: [_jsxs("button", { onClick: () => open('plan'), children: [_jsx(Icon, { name: "download" }), "Mijn plan en downloads"] }), _jsx("button", { onClick: back, children: "Terug naar boven" })] }), _jsxs("span", { className: "sr", role: "status", children: [axes[axis], " ", metric(r[axis]), " meter. Inhoud ", number(d.a.volume), " kubieke meter. Koelvermogen ", d.f[0], ". ", feedback] })] }), dialog && _jsx(Dialog, { dialog, d, finish }), _jsx(PrintPlan, { p: p })] });
}
let sync;export function start(app,update){sync=update;createRoot(app).render(_jsx(App,{}))}
