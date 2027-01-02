import { toSite, keys } from "./model.js";
import { conflict, issues, rays } from "./geometry.js";
import { names, wallNames, items, num, decor, options, warning } from "./nl.js";
import { calc, format, total } from "./calc.js";
export const limit = "Multisplit · De som is geen gelijktijdige belasting of selectie van een buitenunit. Controleer personen en gebruik per kamer. Buitenplekken zijn losse alternatieven.";
export function title(r, i) {
    return (i +
        1 +
        " · " +
        (r.calc.roomType === 1
            ? r.layout === 2
                ? "Kamer"
                : decor[r.layout]
            : options.roomType[r.calc.roomType]));
}
export function summary(p) {
    return [
        p.rooms.length === 1
            ? "Ik wil een airco voor de " +
                title(p.rooms[0], 0).slice(4).toLowerCase() +
                "."
            : "Ik wil twee kamers koelen.",
        "De berekening komt uit op " +
            format(total(p.rooms))[0] +
            " koelvermogen" +
            (p.rooms.length > 1 ? " bij elkaar opgeteld" : "") +
            ".",
        "Ik wil graag laten controleren of de getekende plek en blaasrichting passen.",
        "",
        "Airco · schets voor overleg",
        warning,
        "Rekenhulp AIRCO-2026-09-08 · richtwaarde ±15%. Voorbeeldprofiel 29-12-2026, maten in mm tenzij anders vermeld.",
        ...p.rooms.map((r, i) => {
            const v = toSite(r), u = r.unit, e = r.ext, b = r.place, a = calc(r), f = format(a);
            return [
                "",
                "Kamer " + title(r, i) + (r.example ? " · voorbeeld" : ""),
                r.missing.length
                    ? "Aangevuld met voorbeelden voor " +
                        r.missing.map((k) => names[k]).join(", ")
                    : "Controleer alle invoer en voorbeeldobjecten.",
                [v.l, v.b, v.h].map((s) => s.replace(".", ",")).join(" × ") +
                    " m" +
                    (r.L
                        ? " min " +
                            r.cw +
                            " × " +
                            r.cd +
                            " mm, netto i.p.v. volle rechthoek"
                        : "") +
                    " · " +
                    num(a.square) +
                    " m² · " +
                    num(a.vol) +
                    " m³",
                keys
                    .slice(3)
                    .map((k) => k === "price" && !r.calc.price ? "Stroomprijs nog niet ingevuld" : names[k] +
                    " " +
                    (k in options
                        ? options[k][v[k]]
                        : v[k].replace(".", ",")) +
                    ({ price: " €/kWh", extra: " W" }[k] || ""))
                    .join(" · "),
                "Koelvermogen " +
                    f[0] +
                    " · stroom per jaar " +
                    f[1] +
                    " · kosten per jaar " +
                    f[2],
                "Binnen B×H×D " +
                    [u.w, u.h, u.d].join(" × ") +
                    ", marge " +
                    u.gap +
                    " · " +
                    (b.own ? "eigen keuze" : "voorbeeld") +
                    " · " +
                    wallNames[b.wall] +
                    ", vanaf wandbegin " +
                    b.x +
                    ", onderkant " +
                    b.y +
                    " · " +
                    (conflict(r) || "geen getekend conflict"),
                b.flow
                    ? "Richting " +
                        b.angle +
                        "° vanaf haaks, alleen illustratie." +
                        (rays(r).some((x) => x.bed) ? " Bed in getekende richting." : "")
                    : "Richting uit.",
                "Buiten B×H×D " +
                    [e.w, e.h, e.d].join(" × ") +
                    ", marge " +
                    e.gap +
                    ", op de grond bij achterwand vanaf binnen links " +
                    r.outX +
                    " · " +
                    (conflict(r, b, true) || "geen getekend conflict"),
                ...r.holes.map((o) => (o.door ? "Deur" : "Raam") +
                    " " +
                    wallNames[o.wall] +
                    " vanaf " +
                    o.x +
                    " · B×H " +
                    o.w +
                    " × " +
                    o.h +
                    ", onderkant " +
                    o.y),
                ...r.objects.map((o) => items[o.kind] +
                    " links/achter " +
                    o.x +
                    "/" +
                    o.z +
                    " · B×D×H " +
                    [o.w, o.d, o.h].join(" × ")),
                ...issues(r),
            ].join("\n");
        }),
        p.rooms.length > 1
            ? "\nSom " +
                format(total(p.rooms)).join(" · ") +
                " per jaar voor stroom en kosten. " +
                limit
            : "",
    ].join("\n");
}
export function download(data, name) {
    const host = window.parent;
    const a = host.document.createElement("a");
    const url = host.URL.createObjectURL(data);
    a.href = url;
    a.download = "aircoplan." + name;
    host.document.body.append(a);
    a.click();
    a.remove();
    host.setTimeout(host.URL.revokeObjectURL.bind(host.URL, url), 30000);
}
export function textfile(data, ext) {
    download(new Blob([data], {
        type: ext === "json" ? "application/json" : "text/plain;charset=utf-8",
    }), ext);
}
