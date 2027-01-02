import { meters, num } from "./nl.js";
import { geometry, conflict } from "./geometry.js";
import { calc, format } from "./calc.js";
import { title, download, textfile } from "./report.js";
export function exportView(r, i, out, png, svg) {
    const heading = title(r, i) + (out ? " · Achtergevel" : " · Binnenunit");
    const dimensions = [r.w, r.d, r.h].map(meters).join(" × ") +
        "     /     " +
        num(geometry(r).volume) +
        " m³" +
        (r.L ? " netto · L-vorm" : "");
    const totals = format(calc(r)), line = totals[0] +
        " koelvermogen     ·     " +
        totals[1] +
        " per jaar     ·     " +
        totals[2] +
        " per jaar";
    const caution = "Indicatie met voorbeeldmaten · Laat de plek controleren. Geen installatieadvies.";
    const note = conflict(r, r.place, out) ||
        (r.example || r.missing.length ? "Met voorbeeldinvoer" : "Eigen invoer");
    const w = 1600;
    if (!png) {
        if (!svg)
            throw Error();
        const clone = svg.cloneNode(true);
        clone.setAttribute("width", "1600");
        clone.setAttribute("height", "1140");
        clone.setAttribute("y", "170");
        const label = (s, y, size) => `<text x="54" y="${y}" font-family="Arial" font-weight="bold" font-size="${size}" fill="#154c3b">${s.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</text>`;
        textfile(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1520" viewBox="0 0 1600 1520"><rect width="100%" height="100%" fill="#f3f2e9"/>${label(heading, 78, 54)}${label(dimensions, 141, 38)}${new XMLSerializer().serializeToString(clone)}${label(line, 1360, 42)}${label(note, 1423, 30)}${label(caution, 1480, 31)}</svg>`, "svg");
        return;
    }
    const img = new Image();
    img.onload = () => {
        const h = Math.round((w * img.height) / img.width);
        const cv = document.createElement("canvas");
        cv.width = w;
        cv.height = h + 378;
        const g = cv.getContext("2d");
        g.fillStyle = "#f4f3ec";
        g.fillRect(0, 0, w, cv.height);
        g.drawImage(img, 0, 166, w, h);
        function label(s, y, size, bg = "#154c3b") {
            g.fillStyle = bg;
            g.font = "bold " + size + "px Inter, Arial";
            g.fillText(s, 54, y, 1492);
        }
        label(heading, 80, 54);
        label(dimensions, 143, 38);
        g.fillStyle = "#154c3b";
        g.fillRect(0, h + 166, w, 212);
        label(line, h + 234, 42, "white");
        label(note, h + 295, 31, "#ffdfb8");
        label(caution, h + 347, 30, "#e0efe8");
        cv.toBlob((b) => {
            if (b)
                download(b, "png");
        });
    };
    img.src = png;
}
