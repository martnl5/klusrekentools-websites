import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "/airco-berekenen/3d/ae020127a/lib/react-jsx-runtime.js";
import { useRef, useState, useEffect } from '/airco-berekenen/3d/ae020127a/lib/react.js';
import { options } from '/airco-berekenen/3d/ae020127a/basis/nl.js';
import { calc, total, format } from '/airco-berekenen/3d/ae020127a/basis/calc.js';
import { list, load, unique } from '/airco-berekenen/3d/ae020127a/basis/storage.js';
import { textfile, title, summary, limit } from '/airco-berekenen/3d/ae020127a/basis/report.js';
import { Refine } from '/airco-berekenen/3d/ae020127a/basis/fields.js';
import { Controls } from '/airco-berekenen/3d/ae020127a/basis/Controls.js';
import { Plan } from '/airco-berekenen/3d/ae020127a/basis/Plan.js';
import { project } from '/airco-berekenen/3d/ae020127a/basis/model.js';
import { NumberBox, Dimensions } from './maat.js';
import { Icon, UnitIcon } from './icons.js';
import { category, number, initialRoom, duplicateRoom } from './room.js';
function Choice({ d, code, label }) {
    return _jsxs("label", { className: "choiceBox", children: [label, _jsx("select", { value: d.r.calc[code], onChange: e => d.change(t => { t.calc[code] = +e.target.value; }), children: Object.entries(options[code]).map(([v, n]) => _jsx("option", { value: v, children: n }, v)) })] });
}
export function Questions({ d, feedback, open, setAxis, place, setPlace, back }) {
    const { r, p, a } = d, ans = calc(r), h = ans.priced;
    function field(code, label, unit = '') {
        return _jsx(NumberBox, { code, label, unit, value: r.calc[code], onValue: (n, join) => n === null ? d.end() : d.change(t => {
                t.calc[code] = n;
                t.missing = t.missing.filter(k => k !== code);
            }, join) });
    }
    const types = p.rooms.map((q, i) => _jsx("button", { "aria-pressed": i === p.active, onClick: () => { d.switchRoom(i); back(); }, children: title(q, i) }, i));
    return _jsxs("aside", { id: "invoer", className: "details", children: [_jsxs("div", { className: "row title", children: [_jsx("h2", { children: ['Je slaapkamer', 'Je woonkamer', 'Je keuken', 'Je zolder of serre'][category(r)] }), _jsx("button", { className: "reset", title: "Beginwaarden herstellen", "aria-label": "Beginwaarden herstellen", onClick: () => open('reset'), children: _jsx(Icon, { name: "reverse" }) })] }), p.rooms.length === 2 && _jsx("div", { className: "row roomTabs", children: types }), _jsx(Dimensions, { design: d, setAxis: setAxis }), _jsxs("div", { className: "line", children: [_jsxs("span", { children: [r.L ? 'Netto na uitsparing' : 'Oppervlakte', " ", _jsxs("b", { children: [number(a.square), " m\u00B2"] })] }), _jsxs("span", { children: [number(a.volume), " m\u00B3"] })] }), _jsx(Choice, { d: d, label: "Hoe goed is de isolatie?", code: "load" }), _jsxs("details", { className: "question influence", children: [_jsxs("summary", { children: [_jsx(Icon, { name: "sliders" }), "Wat be\u00EFnvloedt mijn keuze?"] }), _jsx(Choice, { d: d, label: "Hoeveel zon komt er binnen?", code: "sun" }), _jsxs("div", { className: "grid", children: [field('people', 'Personen'), field('extra', 'Extra warmte', 'W')] }), _jsx("p", { children: "Extra warmte kan van apparaten komen. De eerste persoon telt al mee in de basis. Meer zon, personen of warmte kunnen het benodigde vermogen verhogen." }), _jsx("p", { children: "Voor woon- en slaapkamers rekent de hulp gelijk. De keuken en de zolder of serre krijgen een hogere factor." })] }), _jsxs("div", { className: "answer", children: [_jsx(UnitIcon, {}), _jsx("span", { children: "Geschat koelvermogen" }), _jsx("strong", { id: "kw", children: d.f[0] }), feedback && _jsx("div", { className: "evidence", children: feedback }), _jsxs("p", { children: ["Voor ", number(a.volume), " m\u00B3", r.example ? ' · voorbeeldkamer' : ''] }), _jsxs("details", { children: [_jsx("summary", { children: "Wat betekent dit?" }), _jsx("p", { children: "Koelvermogen in kW vertelt hoeveel warmte een airco per seconde moet kunnen afvoeren. Het is een schatting op basis van je kamer en de gekozen omstandigheden." }), _jsxs("p", { children: ["In een andere eenheid is dat ", number(Math.round(ans.btu)), " BTU/h. Je stroomverbruik in kWh hangt ook af van het rendement en de gebruiksduur."] })] })] }), _jsxs("details", { className: "question energy", children: [_jsx("summary", { children: "Wat kost het gebruik?" }), _jsxs("div", { className: "grid", children: [field('hours', 'Uren per jaar', 'uur'), field('seer', 'Rendement (SEER)')] }), _jsx("p", { children: "Vul je eigen gebruik en de SEER van het toestel in. De beginwaarden zijn voorbeelden van de rekenhulp. Een hogere SEER betekent minder stroom bij dezelfde koeling." }), field('price', 'Jouw stroomprijs', '€/kWh'), _jsxs("div", { className: "totals", "aria-live": "polite", children: [_jsxs("div", { children: ["Stroom per jaar ", _jsx("b", { id: "kwh", children: d.f[1] })] }), h ? _jsxs("div", { children: ["Geschatte jaarkosten ", _jsx("b", { id: "euros", children: d.f[2] })] }) : _jsx("p", { children: "Vul je stroomprijs in om de jaarkosten te zien." })] }), _jsx("p", { children: "De gebruiksuren en stroomprijs veranderen het koelvermogen niet." })] }), _jsxs("details", { className: "question", id: "plek", onToggle: e => { if (e.currentTarget.open)
                    setPlace(true); }, children: [_jsx("summary", { children: "Waar komt de airco?" }), _jsx("div", { className: "row", children: ['Binnen', 'Buiten'].map((name, i) => _jsx("button", { "aria-pressed": d.out === !!i, onClick: () => { setPlace(true); d.exterior(!!i); back(); }, children: name }, i)) }), _jsx(Controls, { design: { ...d, pick: id => { d.pick(id); setPlace(true); back(); } } }), _jsx("button", { className: "jump", onClick: back, children: "Terug naar de kamer" })] }), _jsx("div", { className: "advanced", children: _jsx(Refine, { r: r, change: d.change }) }), _jsxs("details", { className: "question", children: [_jsx("summary", { children: "Wil je twee kamers koelen?" }), p.rooms.length === 1 ? _jsxs("button", { onClick: () => { duplicateRoom(d); back(); }, children: [_jsx(Icon, { name: "plus" }), "Tweede kamer toevoegen"] }) : _jsxs(_Fragment, { children: [_jsx("div", { className: "row", children: types }), p.rooms.map((q, i) => _jsxs("p", { children: [title(q, i), " \u00B7 ", format(calc(q)).join(' · ')] }, i)), _jsxs("strong", { children: ["Som \u00B7 ", format(total(p.rooms)).join(' · ')] }), _jsx("p", { children: limit }), _jsxs("button", { onClick: () => { d.commit(project(p.rooms[1 - p.active])); d.lock(false); d.exterior(false); back(); }, children: [_jsx(Icon, { name: "bin" }), "Deze kamer verwijderen"] })] }), _jsx("p", { children: "Elke kamer heeft eigen maten en instellingen. Controleer per kamer het aantal personen, het gebruik en de stroomprijs." })] }), _jsxs("div", { className: "footerActions", children: [_jsxs("button", { className: "primary", onClick: () => open('offer'), children: [_jsx(Icon, { name: "file" }), "Offerte voorbereiden"] }), _jsx("button", { "aria-label": "Mijn plan en downloads", title: "Mijn plan en downloads", onClick: () => open('plan'), children: _jsx(Icon, { name: "download" }) })] }), _jsx("small", { children: "Via Slimster. Wij kunnen een vergoeding krijgen. Je plan gaat niet automatisch mee." }), _jsx("small", { children: "De schets is een indicatie, geen installatieadvies." }), _jsx("button", { className: "jump", onClick: back, children: "Terug naar de kamer" })] });
}
function Downloads({ d, finish }) {
    const { p } = d;
    return _jsxs(_Fragment, { children: [_jsx("p", { children: d.storage || 'Wijzigingen worden op dit apparaat bewaard. Gebruik een ontwerpbestand om ergens anders verder te gaan.' }), _jsxs("div", { className: "actions", children: [_jsx("button", { onClick: () => textfile(JSON.stringify(p, null, 2), 'json'), children: "Ontwerp opslaan (JSON)" }), _jsx("button", { onClick: d.picture, children: "Afbeelding" }), _jsx("button", { onClick: () => window.print(), children: "Afdrukken" }), _jsx("button", { onClick: () => textfile(summary(p), 'txt'), children: "Samenvatting voor vakman" }), _jsx("button", { onClick: () => { d.id.current = unique(); if (d.persist(p))
                            d.note('Een lokale kopie is bewaard.'); d.refresh(v => v + 1); }, children: "Lokale kopie maken" })] }), _jsx("h3", { children: "Open een ontwerp" }), _jsxs("label", { children: ["Ontwerpbestand (JSON)", _jsx("input", { type: "file", accept: ".json", onChange: async (e) => {
                            const item = e.target.files?.[0];
                            e.target.value = '';
                            if (!item)
                                return;
                            await d.file(item);
                        } })] }), list().map(k => {
                try {
                    const q = load(k), r = q.rooms[q.active];
                    return _jsxs("button", { className: "saved", onClick: () => { d.restore(q); finish(); }, children: [title(r, q.active), " \u00B7 ", number(r.w / 1000), " \u00D7 ", number(r.d / 1000), " m \u00B7 ", new Date(k.split('_')[0]).toLocaleString('nl-NL'), k === d.id.current ? ' (huidig)' : ''] }, k);
                }
                catch {
                    return null;
                }
            })] });
}
// De bestaande aircopagina verzorgt zelf formulier, toestemming en verzending.
const offerURL = 'https://klusrekentools.nl/airco-berekenen/#offerte-aanvraag';
function offerHost() {
    try {
        const page = window.parent.document;
        const slot = page.querySelector('#offerte-aanvraag[data-slimster-offerte="airco"]');
        const launch = page.querySelector('[data-offerte-shortcut][href="#offerte-aanvraag"]');
        if (slot?.querySelector('[data-offerte-open]') && launch)
            return launch;
    }
    catch { /* Een ingesloten planner op een ander domein gebruikt de gewone link. */ }
    return null;
}
function Offer({ p, finish }) {
    const host = offerHost(), plan = summary(p);
    const [status, setStatus] = useState('');
    const note = useRef(null);
    async function copy() {
        try {
            await navigator.clipboard.writeText(plan);
            setStatus('Je aircoplan is gekopieerd.');
        }
        catch {
            const range = document.createRange();
            range.selectNodeContents(note.current);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            setStatus('De tekst is geselecteerd. Kies Kopiëren of sla het bestand op.');
        }
    }
    return _jsxs("div", { className: "offer", children: [_jsx("p", { children: "Je kunt een offerte aanvragen voor installatie, onderhoud of reparatie. Wij kunnen een vergoeding krijgen van Slimster." }), _jsxs("p", { id: "offerNote", children: [_jsx("b", { children: "Je aircoplan gaat niet automatisch mee." }), " Je beslist zelf of je het deelt."] }), host ? _jsx("button", { className: "primary continue", "aria-describedby": "offerNote", onClick: () => { finish(); requestAnimationFrame(() => host.click()); }, children: "Naar de offerteaanvraag" }) : _jsxs(_Fragment, { children: [_jsxs("a", { className: "primary continue", href: offerURL, target: "_blank", rel: "noopener noreferrer sponsored", referrerPolicy: "no-referrer", "aria-describedby": "offerNote offerSite", children: ["Naar de offerteaanvraag ", _jsx("span", { "aria-hidden": "true", children: "\u2197" })] }), _jsx("small", { id: "offerSite", children: "Opent Klusrekentools.nl in een nieuw tabblad. Kies daar \u2018Offerte voor airco aanvragen\u2019." })] }), _jsxs("details", { children: [_jsx("summary", { children: "Mijn aircoplan bekijken en bewaren" }), _jsx("p", { children: "Controleer je maten en de voorbeeldinstellingen voordat je de tekst deelt." }), _jsxs("div", { className: "actions", children: [_jsx("button", { onClick: copy, children: "Plan kopi\u00EBren" }), _jsxs("button", { onClick: () => textfile(plan, 'txt'), children: [_jsx(Icon, { name: "download" }), "Samenvatting opslaan"] })] }), _jsx("div", { role: "status", children: status }), _jsx("pre", { ref: note, tabIndex: 0, "aria-label": "Mijn aircoplan", children: plan })] })] });
}
export function Dialog({ dialog, d, finish }) {
    const ref = useRef(null);
    useEffect(() => { const n = ref.current; n.showModal(); return () => n.close(); }, []);
    const headings = { help: 'Hoe werkt het?', offer: 'Offerte via Slimster', plan: 'Mijn aircoplan', reset: 'Opnieuw beginnen?' };
    return _jsx("dialog", { "aria-labelledby": "dialogTitle", ref: ref, onCancel: e => { e.preventDefault(); finish(); }, onClick: e => { if (e.target === ref.current)
            finish(); }, children: _jsxs("div", { className: "dialogBody", children: [_jsxs("div", { className: "row title", children: [_jsx("h2", { id: "dialogTitle", children: headings[dialog] }), _jsx("button", { onClick: finish, "aria-label": "Sluiten", children: _jsx(Icon, { name: "x" }) })] }), dialog === 'help' && _jsxs(_Fragment, { children: [_jsx("h3", { children: "1. Kies een ruimte" }), _jsx("p", { children: "Je begint met een voorbeeld van 5 \u00D7 4 \u00D7 2,5 m. De meubels, ramen en de plek van het toestel zijn illustraties." }), _jsx("h3", { children: "2. Pas je maten aan" }), _jsx("p", { children: "Kies Lengte, Breedte of Hoogte. Sleep het groene maatlabel of gebruik de schuif en de knoppen. Tik op de maat voor een precies getal. Het koelvermogen verandert meteen." }), _jsx("h3", { children: "3. Bekijk de richting" }), _jsx("p", { children: "Kies Airco en tik op een wand. De witte greep verplaatst het toestel. Met de blauwe greep verander je de richting. De lijnen laten alleen de richting zien, geen koelbereik of temperatuur." }), _jsx("p", { children: "Onder \u2018Waar komt de airco?\u2019 kun je ook alles met knoppen instellen, plekken vergelijken en naar buiten kijken. Met de ronde pijlen draai je alleen het beeld. Gebruik \u2018Alles in beeld\u2019 om terug te keren." }), _jsx("p", { children: "Ongedaan herstelt je vorige invoer. Onder Mijn plan vind je je downloads." })] }), dialog === 'plan' && _jsx(Downloads, { d: d, finish: finish }), dialog === 'offer' && _jsx(Offer, { p: d.p, finish: finish }), dialog === 'reset' && _jsxs(_Fragment, { children: [_jsx("p", { children: "De beginwaarden vervangen je huidige ontwerp. Met Ongedaan haal je het terug." }), _jsx("button", { className: "primary", onClick: () => { d.restore(project(initialRoom())); finish(); }, children: "Herstel voorbeeldkamer" })] }), d.notice && _jsx("p", { role: "status", children: d.notice }), _jsxs("button", { className: "jump", onClick: finish, children: [_jsx(Icon, { name: "back" }), "Terug naar de kamer"] })] }) });
}
export function PrintPlan({ p }) {
    return _jsxs("article", { className: "print", children: [_jsx("h1", { children: "Mijn aircoplan" }), p.rooms.map((r, i) => _jsxs("section", { children: [_jsx("h2", { children: title(r, i) }), _jsx(Plan, { r: r }), _jsx(Plan, { r: r, out: true })] }, i)), _jsx("pre", { children: summary(p) })] });
}
