import { bounds } from "./frame.js";
import { zone, previewPlace, walls, rays, conflict } from "./geometry.js";
export function grips(el, project, edit, detail, flat = false) {
    let room, external = false, active = null;
    const limit = document.createElement("span");
    limit.className = "limitStatus";
    limit.setAttribute("role", "status");
    limit.setAttribute("aria-live", "polite");
    el.appendChild(limit);
    const badge = document.createElement("span");
    badge.className = "dragLabel";
    badge.hidden = true;
    el.appendChild(badge);
    function grip(kind, text) {
        const button = document.createElement("button");
        button.className = kind + "Handle";
        button.title = text;
        button.setAttribute("aria-label", text);
        button.innerHTML =
            kind === "unit"
                ? '<span aria-hidden="true"></span>'
                : '<span aria-hidden="true">↔</span>';
        el.appendChild(button);
        button.addEventListener("touchmove", (ev) => {
            if (ev.cancelable)
                ev.preventDefault();
        }, { passive: false });
        let startX = 0, startY = 0, from = 0, rateX = 0, rateY = 0, moved = false, pointer = -1;
        const value = () => kind === "unit"
            ? external
                ? room.outX
                : room.place.x
            : room.place.angle;
        const bounded = (n) => kind === "aim"
            ? Math.min(60, Math.max(-60, Math.round(n)))
            : Math.max(0, Math.min(Math.round(n), external
                ? room.w - room.ext.w
                : (walls(room).find((w) => w.id === room.place.wall)?.len ||
                    0) - room.unit.w));
        button.addEventListener("keydown", (e) => {
            if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key))
                return;
            e.preventDefault();
            const delta = kind === "aim" ? 5 : e.shiftKey ? 1 : 50;
            const vertical = kind === "unit" && upright(value());
            const sign = kind === "unit" ? direction(value()) : 1;
            const positive = e.key === "ArrowRight" ||
                e.key ===
                    (vertical && centre(value() + 100).y > centre(value()).y
                        ? "ArrowDown"
                        : "ArrowUp");
            edit(kind, bounded(value() + sign * (positive ? delta : -delta)));
            edit("end", 0);
        });
        button.addEventListener("pointerdown", (e) => {
            if (!e.isPrimary || e.button !== 0 || active)
                return;
            button.setPointerCapture(e.pointerId);
            pointer = e.pointerId;
            active = kind;
            moved = false;
            from = value();
            startX = e.clientX;
            startY = e.clientY;
            const a = centre(from), b = centre(from + 100);
            const dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy;
            if (kind === "unit" && len > 0.3) {
                rateX = (100 * dx) / len;
                rateY = (100 * dy) / len;
            }
            else {
                rateX =
                    (dx < 0 ? -1 : 1) *
                        (kind === "aim" ? 120 / (el.clientWidth * 0.68) : 10);
                rateY = 0;
            }
        });
        button.addEventListener("pointermove", (e) => {
            if (pointer !== e.pointerId || active !== kind)
                return;
            const x = e.clientX - startX, y = e.clientY - startY;
            if (!moved && Math.hypot(x, y) < 3)
                return;
            moved = true;
            const raw = bounded(from + x * rateX + y * rateY);
            const v = kind === "aim"
                ? raw
                : (zone(room, room.place, external).nearest(raw) ?? value());
            if (value() !== v)
                edit(kind, v);
            badge.hidden = false;
            badge.textContent = kind === "aim" ? v + "°" : v + " mm";
        });
        const finish = (e) => {
            if (pointer !== e.pointerId)
                return;
            active = null;
            pointer = -1;
            badge.hidden = true;
            if (moved)
                edit("end", 0);
        };
        button.addEventListener("pointerup", finish);
        button.addEventListener("pointercancel", finish);
        button.addEventListener("lostpointercapture", finish);
        button.addEventListener("click", (e) => {
            if (e.detail && moved) {
                moved = false;
                return;
            }
            if (kind === "unit") {
                detail();
            }
            else {
                edit("aim", value() >= 45 ? -45 : value() + 15);
                edit("end", 0);
            }
        });
        return button;
    }
    function centre(x) {
        const r = room, u = external ? r.ext : r.unit;
        const a = walls(r).find((w) => w.id === r.place.wall) || walls(r)[0];
        const [xx, zz] = external
            ? [r.w - x - u.w / 2, u.d + Math.max(40, u.gap)]
            : a.point(x + u.w / 2, u.d * 0.7);
        return project(xx / 1000, ((external ? 0 : previewPlace(r, false).y) + u.h / 2) / 1000, zz / 1000);
    }
    const unit = grip("unit", "Verschuif de unit of tik voor detail"), aim = grip("aim", "Richt de lucht met slepen, tikken of pijltjes");
    function upright(x) {
        return flat && Math.abs(centre(x + 100).x - centre(x).x) < 0.01;
    }
    function direction(x) {
        // On a side wall the right button advances along the wall, as in 3D.
        return !upright(x) && centre(x + 100).x < centre(x).x ? -1 : 1;
    }
    function arrow(left) {
        const btn = document.createElement("button");
        btn.className = "stepHandle";
        btn.setAttribute("aria-label", "10 cm naar " + (left ? "links" : "rechts"));
        btn.title = btn.getAttribute("aria-label");
        btn.innerHTML =
            '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="' +
                (left ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7") +
                '"/></svg>';
        btn.onclick = () => {
            const x = external ? room.outX : room.place.x;
            if (btn.getAttribute("aria-disabled") === "true")
                return;
            const sign = direction(x);
            edit("unit", x + (left ? -100 : 100) * sign);
            edit("end", 0);
        };
        el.appendChild(btn);
        return btn;
    }
    const left = arrow(true), right = arrow(false);
    function place(btn, s, width, height) {
        const { width: w, height: h } = el.getBoundingClientRect();
        btn.hidden =
            !(s.x >= -10 && s.x <= w + 10 && s.y >= -10 && s.y <= h + 10) &&
                active === null;
        const x = Math.min(w - width / 2, Math.max(width / 2, s.x)), y = Math.min(h - height / 2, Math.max(height / 2, s.y));
        btn.style.cssText =
            "left:" +
                x +
                "px;top:" +
                y +
                "px;width:" +
                width +
                "px;height:" +
                height +
                "px";
        if ((active === "unit" && btn === unit) ||
            (active === "aim" && btn === aim)) {
            badge.style.left = Math.max(55, Math.min(w - 55, x)) + "px";
            badge.style.top = (y > 70 ? y - 54 : y + 29) + "px";
        }
    }
    function update(r, out) {
        room = r;
        external = out;
        const u = out ? r.ext : r.unit, x = previewPlace(r, out).x;
        const c = bounds(r, out, project), lo = centre(x - u.w / 2), hi = centre(x + u.w / 2);
        const size = Math.hypot(hi.x - lo.x, hi.y - lo.y);
        unit.dataset.size = String(Math.round(size));
        unit.setAttribute("aria-description", (out ? r.outX : r.place.x) +
            " mm vanaf links. Pijltjes voor verschuiven, Enter voor detail.");
        aim.setAttribute("aria-description", r.place.angle + " graden. Gebruik de pijltjestoetsen om te richten.");
        unit.classList.toggle("blocked", !!conflict(r, r.place, out));
        unit.classList.toggle("detail", size > el.clientWidth * 0.38);
        const width = Math.max(44, Math.min(el.clientWidth - 100, Math.max(46, c.width + 8))), height = Math.max(46, Math.min(el.clientHeight - 2, c.height + 8));
        const vertical = upright(x);
        const gap = width / 2 + (vertical ? 25 : 26);
        const cx = Math.max(gap + 23, Math.min(el.clientWidth - gap - 23, c.x));
        const cy = Math.max(height / 2 + 1, Math.min(el.clientHeight - height / 2 - 1, c.y));
        place(unit, { x: cx, y: cy }, width, height);
        const lx = cx - gap, rx = cx + gap;
        unit.dataset.edges = [c.l, c.h].join(",");
        const down = hi.y > lo.y;
        let message = "";
        const pos = out ? r.outX : r.place.x;
        const area = zone(r, r.place, out);
        for (const button of [left, right]) {
            const delta = (button === left ? -100 : 100) * direction(pos);
            const to = area.nearest(pos + delta);
            const blocked = to === null || (to - pos) * delta <= 0;
            const name = "10 cm naar " + (button === left ? "links" : "rechts");
            if (vertical)
                button.setAttribute("aria-description", "Op de plattegrond " +
                    ((button === right) === down ? "omlaag" : "omhoog"));
            else
                button.removeAttribute("aria-description");
            if (blocked && button === document.getElementById("airco-eenvoud").shadowRoot.activeElement)
                message = pos + " mm. Verder kan niet op deze wand.";
            button.setAttribute("aria-disabled", String(blocked));
            button.title = name + (blocked ? ". Verder kan niet op deze wand." : "");
            button.setAttribute("aria-label", button.title);
            const svg = button.querySelector("svg");
            svg.style.transform = vertical
                ? down
                    ? "rotate(90deg)"
                    : "rotate(-90deg)"
                : "";
            const path = button === left ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7";
            svg.firstElementChild.setAttribute("d", path + (blocked ? (button === left ? "M4 4v16" : "M20 4v16") : ""));
        }
        if (limit.textContent !== message)
            limit.textContent = message;
        place(left, { x: lx, y: cy }, 44, 44);
        place(right, { x: rx, y: cy }, 44, 44);
        for (const b of [left, right])
            b.classList.toggle("blocked", unit.classList.contains("blocked"));
        const line = out || flat ? undefined : rays(r)[1];
        if (!line) {
            aim.hidden = true;
            return;
        }
        const [sx, sz] = line.from, [ex, ez] = line.to;
        const y = r.place.y + r.unit.h * 0.17;
        const tip = project((sx * 0.15 + ex * 0.85) / 1000, Math.max(35, y - line.length * 0.44) / 1000, (sz * 0.15 + ez * 0.85) / 1000);
        tip.x = Math.max(25, Math.min(el.clientWidth - 25, tip.x));
        tip.y = Math.max(25, Math.min(el.clientHeight - 25, tip.y));
        const dy = height / 2 + 28;
        if (tip.x > Math.min(lx - 49, cx - gap) &&
            tip.x < Math.max(rx + 49, cx + gap) &&
            Math.abs(tip.y - cy) < dy) {
            if (cy + dy <= el.clientHeight - 24)
                tip.y = cy + dy;
            else if (cy - dy >= 24)
                tip.y = cy - dy;
            else
                tip.x = cx + (cx > el.clientWidth / 2 ? -1 : 1) * (gap + 49);
        }
        place(aim, tip, 48, 48);
    }
    return { update };
}
