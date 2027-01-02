import { useEffect, useRef, useState } from "/airco-berekenen/3d/ae020127a/lib/react.js";
import { project, } from "./model.js";
import { zone, geometry, conflict, free, issues, rays } from "./geometry.js";
import { calc, format } from "./calc.js";
import { decode, save, unique, validate } from "./storage.js";
import { exportView } from "./picture.js";
import { initialRoom, resumeKey } from "/airco-berekenen/3d/ae020127a/app/room.js";
const initial = project(initialRoom());
const site = { raw: resumeKey ? localStorage.getItem("KRT:airco:1:" + resumeKey) : undefined };
let corrupt = false;
export const base = (() => {
    try {
        return site?.raw ? decode(site.raw) : initial;
    }
    catch {
        corrupt = true;
        return initial;
    }
})();
export const startError = (() => {
    try {
        if (corrupt)
            return "Dit ontwerp kon niet worden geopend. Je invoer blijft staan.";
        validate(base.rooms[base.active]);
        return "";
    }
    catch {
        return "Deze invoer valt buiten het tekenbereik. Gebruik voor alle drie de maten 0,5 tot 30 meter en controleer de rekengegevens.";
    }
})();
export function useDesign() {
    const [p, set] = useState(base), [tab, show] = useState(0), [out, exterior] = useState(false), [flat, setFlat] = useState(false), [folded, fold] = useState(false), [notice, note] = useState(""), [storage, store] = useState(""), [compare, lock] = useState(false), [rev, refresh] = useState(0);
    const current = useRef(p), undo = useRef([]), redo = useRef([]), drag = useRef(false), origin = useRef(base), api = useRef(null), id = useRef(corrupt ? unique() : resumeKey || unique()), panel = useRef(null);
    const r = p.rooms[p.active], b = r.place, u = out ? r.ext : r.unit, a = geometry(r), side = a.sides.find((x) => x.id === b.wall), len = out ? r.w : side?.len || 0, x = out ? r.outX : b.x, err = conflict(r, b, out), bad = issues(r), f = format(calc(r)), flow = rays(r);
    function persist(next) {
        try {
            save(next, id.current);
            store("");
            return true;
        }
        catch {
            store("Opslaan lukt niet. Download JSON vóór je afsluit.");
            return false;
        }
    }
    function commit(next, join = false) {
        try {
            next.rooms.forEach(validate);
        }
        catch (e) {
            note(e.message);
            return;
        }
        if (JSON.stringify(next) === JSON.stringify(current.current))
            return;
        if (!join || !drag.current) {
            undo.current.push(current.current);
            if (undo.current.length > 80)
                undo.current.shift();
        }
        origin.current = undo.current.at(-1);
        drag.current = join;
        redo.current = [];
        apply(next);
        note("");
    }
    function apply(next) {
        current.current = next;
        set(next);
        persist(next);
    }
    function change(fn, join = false) {
        const next = structuredClone(current.current);
        fn(next.rooms[next.active]);
        commit(next, join);
    }
    const end = () => {
        drag.current = false;
    };
    function history(back) {
        const src = back ? undo : redo, dest = back ? redo : undo, n = src.current.pop();
        if (n) {
            dest.current.push(current.current);
            origin.current = current.current;
            apply(n);
            end();
            note("");
            lock(false);
            refresh((v) => v + 1);
        }
    }
    useEffect(() => {
        const key = (e) => {
            if ((e.ctrlKey || e.metaKey) &&
                !e.composedPath()[0].matches("input:not([type=range]),select,textarea") &&
                ["z", "y"].includes(e.key)) {
                e.preventDefault();
                history(e.key === "z" && !e.shiftKey);
            }
        };
        function warn(e) {
            if (storage) {
                e.preventDefault();
                e.returnValue = "";
            }
        }
        window.addEventListener("keydown", key);
        window.addEventListener("beforeunload", warn);
        return () => {
            window.removeEventListener("keydown", key);
            window.removeEventListener("beforeunload", warn);
        };
    });
    function go(i) { show(i); fold(false); note(""); }
    function pick(id) {
        const choice = free(r, id);
        change((t) => {
            t.place = choice || {
                ...t.place,
                wall: id,
                x: Math.max(0, Math.round(((a.sides.find((a) => a.id === id)?.len || 0) - t.unit.w) / 2)),
                own: true,
            };
        });
        go(0);
    }
    function repair() {
        if (out) {
            const place = free(r, 0, true);
            if (place)
                change((t) => {
                    t.outX = place.x;
                });
            else
                note("Geen vrije plek op de achtergevel. Controleer de openingen en voorbeeldmaten.");
        }
        else {
            const place = [b.wall, ...a.sides.map((x) => x.id)]
                .map((x) => free(r, x))
                .find(Boolean);
            if (place)
                change((t) => {
                    t.place = place;
                });
            else
                note("Geen vrije plek gevonden. Controleer de maten bij Verfijnen.");
        }
    }
    function move(v, join = false) {
        if (join) {
            const currentRoom = current.current.rooms[current.current.active];
            const valid = zone(currentRoom, currentRoom.place, out).nearest(v);
            if (valid === null) {
                note("Hier is geen vrije plek. Kies een andere wand of controleer de maten.");
                return;
            }
            v = valid;
        }
        change((t) => {
            if (out)
                t.outX = v;
            else {
                t.place.x = v;
                t.place.own = true;
            }
        }, join);
    }
    function switchRoom(i) {
        const n = structuredClone(p);
        n.active = i;
        commit(n);
        lock(false);
        exterior(false);
        go(0);
    }
    function swap() {
        if (!r.alt)
            return;
        lock(true);
        change((t) => {
            const keep = t.place;
            t.place = t.alt;
            t.alt = keep;
        });
    }
    function restore(n) {
        id.current = unique();
        lock(false);
        exterior(false);
        go(0);
        commit(n);
        refresh((v) => v + 1);
        note("Geopend als nieuw ontwerp. Het origineel blijft bewaard.");
    }
    async function file(item) {
        if (!item)
            return;
        try {
            if (item.size > 64000)
                throw Error("Bestand groter dan 64 kB.");
            restore(decode(await item.text()));
        }
        catch (e) {
            note(e.message);
        }
    }
    function picture() {
        const svg = document.getElementById("airco-eenvoud").shadowRoot.querySelector(".paper svg");
        try {
            exportView(r, p.active, out, api.current?.png(), svg);
        }
        catch {
            note("Afbeelding maken lukt niet. Probeer het in 2D.");
        }
    }
    return {
        p,
        tab,
        out,
        flat,
        folded,
        notice,
        storage,
        compare,
        rev,
        origin, undo,
        redo,
        api,
        panel,
        r,
        b,
        u,
        a,
        len,
        x,
        err,
        bad,
        f,
        flow,
        persist,
        commit,
        change,
        end,
        history,
        go,
        pick,
        repair,
        move,
        switchRoom,
        swap,
        restore,
        file,
        picture,
        lock,
        refresh,
        exterior,
        fold,
        note,
        setFlat,
        id,
    };
}
