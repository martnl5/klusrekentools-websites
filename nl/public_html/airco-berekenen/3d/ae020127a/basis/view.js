import { fit } from "./frame.js";
import * as T from "/airco-berekenen/3d/ae020127a/lib/three/build/three.module.js";
import { grips } from "./grips.js";
import { createEngine } from "/airco-berekenen/3d/ae020127a/shared/rendering/engine.js";
import { makeArt, V } from "./art.js";
import { previewPlace, walls, conflict, zone } from "./geometry.js";
export function mount(el, pick, fallback, edit) {
    const e = createEngine(el, { independentScene: true }), { scene, camera, renderer, controls } = e, canvas = renderer.domElement;
    let dead = false, art = makeArt(() => {
        if (!dead)
            e.invalidate();
    }), env, unit, r, out = false, prev = "", detail = "", frameKey = "";
    const fail = () => {
        if (!dead)
            queueMicrotask(fallback);
    };
    e.onFailure = fail;
    canvas.addEventListener("webglcontextlost", fail);
    const sun = scene.children.find((x) => x instanceof T.DirectionalLight && x.castShadow);
    const sky = scene.children.find((x) => x instanceof T.HemisphereLight);
    scene.children.forEach((o) => {
        if (o instanceof T.RectAreaLight)
            o.visible = false;
    });
    scene.background = new T.Color("#edf3ef");
    sky.intensity = 0.93;
    scene.environmentIntensity = 0.45;
    sun.intensity = 2.55;
    renderer.toneMappingExposure = 0.92;
    renderer.setPixelRatio(Math.min(2, Math.max(1.35, devicePixelRatio)));
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.007;
    sun.shadow.radius = 3;
    controls.enablePan = false;
    controls.enableZoom = false;
    canvas.style.touchAction = "pan-y";
    canvas.addEventListener("pointerdown", ev => { if (ev.pointerType === "touch")
        controls.enableRotate = false; }, true);
    canvas.addEventListener("pointerdown", ev => { if (ev.pointerType !== "touch")
        controls.enableRotate = true; }, true);
    controls.enableDamping = false;
    controls.minPolarAngle = 0.05;
    controls.maxPolarAngle = 1.49;
    const still = renderer.getPixelRatio();
    controls.addEventListener("start", () => el.classList.add("zoomed"));
    e.onLower = () => renderer.setPixelRatio(still);
    const mountPlane = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({
        color: "#4e867d",
        transparent: true,
        opacity: 0.105,
        side: T.DoubleSide,
        depthWrite: false,
    }));
    scene.add(mountPlane);
    mountPlane.visible = false;
    let focused = false;
    let compare = false;
    const project = (x, y, z) => {
        const v = new V(x, y, z).project(camera);
        return {
            x: ((1 + v.x) * el.clientWidth) / 2,
            y: ((1 - v.y) * el.clientHeight) / 2,
        };
    };
    function resetProjection() {
        camera.zoom = 1;
        camera.clearViewOffset();
    }
    scene.onBeforeRender = (_, __, cam) => {
        if (cam !== camera || !r || el.clientWidth < 150)
            return;
        resetProjection();
        const w = el.clientWidth, h = el.clientHeight;
        const { scale, offset } = fit(r, out, project, w, compare);
        camera.zoom = scale;
        camera.setViewOffset(w, h, (w * (1 - scale)) / 2 - offset, 0, w, h);
    };
    const handles = grips(el, project, edit, () => frame(!focused));
    e.onFrame = () => {
        if (r && !dead) {
            handles.update(r, out);
            el.drawMeasure?.(project, r, out);
        }
    };
    const ray = new T.Raycaster();
    let start = [];
    canvas.addEventListener("pointerdown", (ev) => {
        start = ev.isPrimary ? [ev.clientX, ev.clientY] : [];
    });
    canvas.addEventListener("pointerup", (ev) => {
        if (out ||
            !start.length ||
            Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) > 5)
            return;
        const b = canvas.getBoundingClientRect();
        ray.setFromCamera(new T.Vector2(((ev.clientX - b.x) / b.width) * 2 - 1, 1 - ((ev.clientY - b.y) / b.height) * 2), camera);
        for (const hit of ray.intersectObjects([env.root, unit])) {
            let m = hit.object, id;
            while (m) {
                if (!m.visible) {
                    id = undefined;
                    break;
                }
                if (m.userData.wall !== undefined)
                    id = m.userData.wall;
                m = m.parent;
            }
            if (id !== undefined) {
                pick(id);
                break;
            }
        }
    });
    function cut() {
        if (!env)
            return;
        mountPlane.visible = false;
        for (const { g, dx, dz } of env.cuts) {
            const visible = (camera.position.z - controls.target.z) * dx -
                (camera.position.x - controls.target.x) * dz >
                0;
            if (!visible &&
                g.userData.wall === r.place.wall &&
                unit?.children.length) {
                const a = walls(r).find((w) => w.id === r.place.wall);
                const [x, z] = a.point(a.len * 0.5);
                mountPlane.position.set(x / 1000, r.h / 2000, z / 1000);
                mountPlane.scale.set(a.len / 1000, r.h / 1000, 1);
                mountPlane.rotation.y = g.rotation.y;
                mountPlane.visible = true;
            }
            if (visible !== g.visible) {
                g.visible = visible;
                renderer.shadowMap.needsUpdate = true;
            }
        }
    }
    controls.addEventListener("change", cut);
    function frame(close = false) {
        if (!r || !el.clientHeight)
            return;
        focused = close;
        el.classList.toggle("zoomed", close);
        e.resize();
        resetProjection();
        const a = walls(r).find((a) => a.id === r.place.wall) || walls(r)[0], w = r.w / 1000, d = out ? 1.6 : r.d / 1000, h = r.h / 1000;
        const target = new V(w / 2, h * 0.45, d * 0.5);
        const dir = out
            ? !close && camera.aspect < 1.17
                ? new V(0.85, 0.76, 1)
                : new V(0.34, 0.52, 1)
            : new V(a.dx * 0.54 - a.dz, camera.aspect > 1.7 ? 0.54 : camera.aspect > 1.3 ? 0.69 : 1.04, a.dz * 0.54 + a.dx);
        // The full-height side layout crosses all three overview angles during
        // a resize. Blend those angles there without changing detail or manual zoom.
        const continuous = !out && !close &&
            getComputedStyle(el).getPropertyValue("--continuous-framing").trim() === "1";
        if (continuous) {
            dir.y = 0.54 + 0.50 * T.MathUtils.clamp((1.8 - camera.aspect) / 0.7, 0, 1);
        }
        dir.normalize();
        camera.fov = 29;
        camera.updateProjectionMatrix();
        controls.maxDistance = 230;
        controls.minDistance = 0.2;
        // Fit the visible wall tops and the actual floor, including wall thickness.
        const corners = walls(r).flatMap((s) => {
            const visible = dir.z * s.dx - dir.x * s.dz > 0;
            return [
                s.point(0, -120),
                s.point(s.len, -120),
                s.point(0),
                s.point(s.len),
            ].flatMap(([x, z]) => (visible ? [-0.15, h] : [-0.15]).map((y) => new V(x / 1000, y, z / 1000)));
        });
        if (out)
            corners.splice(0, corners.length, ...[-0.19, w + 0.19].flatMap((x) => [
                new V(x, -0.12, 1.6),
                new V(x, -0.12, -0.2),
                new V(x, h + 0.075, -0.16),
                new V(x, 0, 0),
            ]));
        let low = Math.hypot(w, d, h) * 0.51, high = 200;
        for (let i = 0; i < 16; i++) {
            const distance = (low + high) / 2;
            camera.position.copy(target).addScaledVector(dir, distance);
            camera.lookAt(target);
            camera.updateMatrixWorld();
            const pts = corners.map((v) => v.clone().project(camera));
            if (pts.some((v) => Math.max(Math.abs(v.x), Math.abs(v.y)) > 0.954 || v.z > 1))
                low = distance;
            else
                high = distance;
        }
        let distance = high;
        if (!close) {
            // Reduce unused margins by shifting the camera target in its image plane.
            for (let i = 0; i < 4; i++) {
                camera.position.copy(target).addScaledVector(dir, distance);
                camera.lookAt(target);
                camera.updateMatrixWorld();
                const points = corners.map((v) => v.clone().project(camera));
                const b = new T.Box3().setFromPoints(points);
                const m = b.getCenter(new V()), s = b.getSize(new V());
                const span = distance * Math.tan((camera.fov * Math.PI) / 360);
                target.add(new V(m.x * span * camera.aspect, m.y * span, 0).applyQuaternion(camera.quaternion));
                distance *= Math.max(0.82, Math.min(1.15, Math.max(s.x, s.y) / 1.9));
            }
        }
        if (close) {
            const mark = previewPlace(r, out);
            const [x, z] = a.point(mark.x + r.unit.w / 2, r.unit.d / 2);
            if (out)
                target.set(w - (mark.x + r.ext.w / 2) / 1000, r.ext.h / 2000, r.ext.d / 2000 + 0.1);
            else {
                target.set(x / 1000, (mark.y + r.unit.h / 2) / 1000, z / 1000);
                dir.set(a.dx * 0.22 - a.dz, 0.24, a.dz * 0.22 + a.dx).normalize();
            }
            distance =
                (((out ? r.ext.w : r.unit.w) / 1000) * 3.1) /
                    Math.min(1, camera.aspect);
        }
        controls.target.copy(target);
        camera.position.copy(target).addScaledVector(dir, distance);
        controls.update();
        cut();
        e.invalidate();
    }
    const resize = new ResizeObserver(() => frame());
    resize.observe(el);
    function update(next, external, fixed) {
        r = next;
        out = external;
        compare = fixed;
        const key = JSON.stringify([
            out,
            r.w,
            r.d,
            r.h,
            r.L,
            r.cw,
            r.cd,
            r.objects,
            r.holes,
            r.skin, r.calc.roomType, r.layout,
        ]);
        const part = JSON.stringify(out
            ? [
                r.ext,
                conflict(r, r.place, true),
                zone(r, r.place, true).opening ? r.outX : null,
            ]
            : [r.unit, r.place]);
        if (prev !== key) {
            if (env)
                art.dispose(env.root);
            env = art.room(r, out);
            scene.add(env.root);
            const span = (Math.max(r.w, r.h, out ? 2000 : r.d) / 1000) * 1.05;
            sun.target.position.set(r.w / 2000, 0, out ? 0.3 : r.d / 2000);
            sun.position
                .copy(sun.target.position)
                .add(new V(-span * 0.7, span * 1.22, span * 0.7));
            Object.assign(sun.shadow.camera, {
                left: -span,
                right: span,
                top: span,
                bottom: -span,
                near: 0.01,
                far: span * 5,
            });
            sun.shadow.camera.updateProjectionMatrix();
        }
        if (key !== prev || part !== detail) {
            if (unit)
                art.dispose(unit);
            unit = art.device(r, out);
            scene.add(unit);
            renderer.shadowMap.needsUpdate = true;
            prev = key;
            detail = part;
            cut();
            e.invalidate();
        }
        if (out && unit.children.length) {
            const dx = r.w -
                previewPlace(r, true).x -
                r.ext.w / 2 -
                unit.children[0].position.x;
            if (unit.position.x !== dx / 1000) {
                unit.position.x = dx / 1000;
                renderer.shadowMap.needsUpdate = true;
                e.invalidate();
            }
        }
        const fk = [r.w, r.d, r.h, out, r.place.wall, r.L, r.cw, r.cd].join("/");
        if (fk !== frameKey &&
            ((!fixed && !el.classList.contains("zoomed")) || !frameKey || frameKey.split("/")[3] !== String(out)))
            frame();
        frameKey = fk;
    }
    function cmd(name) {
        if (name === "reset" || name === "detail")
            frame(name === "detail");
        else {
            el.classList.add("zoomed");
            const v = camera.position.clone().sub(controls.target);
            if (name === "turn" || name === "reverse")
                v.applyAxisAngle(new V(0, 1, 0), (name === "turn" ? 1 : -1) * Math.PI / 6);
            else
                v.multiplyScalar(name === "in" ? 0.8 : 1.25);
            camera.position.copy(controls.target).add(v);
            controls.update();
            e.invalidate();
        }
    }
    return {
        cmd,
        update,
        png: () => {
            const old = renderer.getPixelRatio();
            try {
                renderer.setPixelRatio(1600 / el.clientWidth);
                return e.snapshot();
            }
            finally {
                renderer.setPixelRatio(old);
                e.invalidate();
            }
        },
        dispose() {
            if (dead)
                return;
            dead = true;
            e.onLower = undefined;
            resize.disconnect();
            canvas.removeEventListener("webglcontextlost", fail);
            if (env)
                art.dispose(env.root);
            if (unit)
                art.dispose(unit);
            art.close();
            e.dispose();
        },
    };
}
