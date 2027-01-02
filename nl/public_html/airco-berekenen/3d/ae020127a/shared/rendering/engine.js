import { txt } from "../core/language.js";
import { freeBox, eyePlace } from "../core/polygon.js";
import { context } from "../core/context.js";
// Klusrekentools 3D – ontwerpprototype (Claude). Scène: kamer, licht, oppervlakken, camera.
import * as THREE from "/airco-berekenen/3d/ae020127a/lib/three/build/three.module.js";
import { OrbitControls } from "/airco-berekenen/3d/ae020127a/lib/three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "/airco-berekenen/3d/ae020127a/lib/three/examples/jsm/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "/airco-berekenen/3d/ae020127a/lib/three/examples/jsm/lights/RectAreaLightUniformsLib.js";
export const LIGHTS = [
    {
        id: "ochtend",
        name: txt.morning,
        sun: "#ffc38b",
        power: 4.1,
        elev: 23,
        az: -24,
        sky: "#ffe1c1",
        amb: 0.76,
        exposure: 1.0,
    },
    {
        id: "middag",
        name: txt.noon,
        sun: "#f5fbff",
        power: 4.9,
        elev: 54,
        az: 8,
        sky: "#e4ecf5",
        amb: 0.94,
        exposure: 1.0,
    },
    {
        id: "avond",
        name: txt.evening,
        sun: "#ffab69",
        power: 3.6,
        elev: 14,
        az: 34,
        sky: "#e9d9c8",
        amb: 0.27,
        exposure: 0.88,
        lamps: 2.25,
    },
];
function makeViewTexture() {
    const W = 1024, H = 512, c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = context(c);
    let sd = 41;
    const r = () => {
        sd = (sd * 16807) % 2147483647;
        return sd / 2147483647;
    };
    const hz = H * 0.58;
    let gr = g.createLinearGradient(0, 0, 0, hz);
    gr.addColorStop(0, "#bcd7f0");
    gr.addColorStop(0.6, "#dbe9f4");
    gr.addColorStop(1, "#f3f4ec");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, hz);
    gr = g.createRadialGradient(W * 0.74, H * 0.04, 10, W * 0.74, H * 0.04, W * 0.5);
    gr.addColorStop(0, "rgba(255,250,232,.95)");
    gr.addColorStop(0.35, "rgba(255,248,230,.45)");
    gr.addColorStop(1, "rgba(255,248,230,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, hz);
    for (let i = 0; i < 130; i++) {
        const x = r() * W, y = 60 + 28 * Math.sin(x / 110) + r() * 35;
        const cloud = g.createRadialGradient(x, y, 0, x, y, 48);
        cloud.addColorStop(0, "rgba(255,255,255,.21)");
        cloud.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = cloud;
        g.fillRect(x - 48, y - 48, 96, 96);
    }
    gr = g.createLinearGradient(0, hz, 0, H);
    gr.addColorStop(0, "#93a878");
    gr.addColorStop(1, "#517149");
    g.fillStyle = gr;
    g.fillRect(0, hz, W, H - hz);
    for (let i = 0; i < W; i++) {
        const y = hz - 75 - Math.sin(i * 0.012) * 21 - Math.sin(i * 0.046) * 13 - r() * 16;
        g.fillStyle = i % 2 ? "#9aaea1" : "#a5b8ac";
        g.fillRect(i, y, 1, hz - y);
    }
    for (let i = 0; i < 5; i++) {
        const x = i * 218 - 55, y = hz - 64 - r() * 32;
        g.fillStyle = "#cbbbb0";
        g.fillRect(x, y, 164, hz - y);
        g.fillStyle = "#798184";
        g.beginPath();
        g.moveTo(x - 6, y);
        g.lineTo(x + 28, y - 32);
        g.lineTo(x + 147, y - 32);
        g.lineTo(x + 170, y);
        g.fill();
        g.fillStyle = "#82786c";
        g.fillRect(x + 113, y - 43, 12, 25);
        for (let j = 0; j < 4; j++) {
            g.fillStyle = "#e4dcd2";
            g.fillRect(x + 13 + j * 38, y + 12, 21, 32);
            g.fillStyle = "#65757a";
            g.fillRect(x + 15 + j * 38, y + 14, 17, 28);
            g.fillStyle = "#d8d0c3";
            g.fillRect(x + 23 + j * 38, y + 14, 1, 28);
        }
    }
    for (let i = 0; i < W; i += 9) {
        g.fillStyle = i % 5 ? "#93836b" : "#998972";
        g.fillRect(i, hz - 34 + r() * 2, 9, 38);
        g.fillStyle = "#635947";
        g.fillRect(i, hz - 34, 1, 38);
    }
    gr = g.createLinearGradient(0, hz + 4, 0, hz + 40);
    gr.addColorStop(0, "rgba(60,90,50,.35)");
    gr.addColorStop(1, "rgba(60,90,50,0)");
    g.fillStyle = gr;
    g.fillRect(0, hz + 4, W, 40); // schaduw van de haag op het gras
    for (let i = 0; i < 900; i++) {
        g.fillStyle = r() > 0.5 ? "rgba(255,255,220,.10)" : "rgba(40,80,30,.08)";
        g.fillRect(r() * W, hz + 10 + r() * (H - hz), 14 + r() * 30, 2);
    } // structuur in het gras
    // Branches, leaf clusters and a shaded border at three depths.
    for (let n = 0; n < 11; n++) {
        const x = ((n + r()) * W) / 11, base = hz + 8 + r() * 12, h = 65 + r() * 130;
        g.strokeStyle = "rgba(65,57,38,.68)";
        g.lineWidth = 2 + r() * 3;
        g.beginPath();
        g.moveTo(x, base);
        g.lineTo(x - 3, base - h * 0.62);
        g.stroke();
        for (let i = 0; i < 19; i++) {
            const side = i % 2 ? -1 : 1, tx = x + side * (12 + r() * 42), ty = base - h * (0.42 + 0.55 * r());
            g.beginPath();
            g.moveTo(x - 2, base - h * 0.35);
            g.lineTo(tx, ty);
            g.lineWidth = 0.9;
            g.stroke();
            for (let j = 0; j < 90; j++) {
                const a = r() * 6.28, dist = Math.sqrt(r()) * (14 + 18 * r());
                g.fillStyle = ["#476741", "#759057", "#95af67", "#526f38", "#879c5d"][Math.floor(4.99 * (0.6 * r() + 0.2 * (1 - Math.cos(a))))];
                g.globalAlpha = 0.88;
                g.beginPath();
                g.ellipse(tx + Math.sin(a) * dist, ty + Math.cos(a) * dist, 1 + r() * 3, 0.6 + r() * 1.7, a, 0, 7);
                g.fill();
            }
            g.globalAlpha = 1;
        }
    }
    for (let i = 0; i < 3200; i++) {
        const x = r() * W, y = hz + 24 - r() * 26 + Math.sin(x * 0.042) * 7;
        g.fillStyle =
            i % 13 === 0 ? "#e7dcb6" : i % 4 === 0 ? "#516c38" : "#6d8d49";
        g.beginPath();
        g.ellipse(x, y, 1 + r() * 3, 1 + r() * 4, r() * 3, 0, 7);
        g.fill();
    }
    // scherptediepte: verkleinen en weer vergroten geeft een zachte, rustige onscherpte (werkt in elke browser)
    const s2 = document.createElement("canvas");
    s2.width = Math.round(W * 0.38);
    s2.height = Math.round(H * 0.38);
    const g2 = context(s2);
    g2.imageSmoothingQuality = "high";
    g2.drawImage(c, 0, 0, s2.width, s2.height);
    g.imageSmoothingQuality = "high";
    g.save();
    g.filter = "blur(3px)";
    g.drawImage(s2, -10, -10, W + 20, H + 20);
    g.restore();
    g.fillStyle = "rgba(255,255,255,.022)";
    g.fillRect(0, 0, W, H); // lichte overbelichting
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.ClampToEdgeWrapping;
    return t;
}
/** @param {HTMLElement} container
 * @param {{independentScene?:boolean,textures?:boolean,decorate?:import("./contract.js").Decorate}} options */
export function createEngine(container, options = {}) {
    let raf = 0, stopped = false, dirty = false, slow = 0, last = 0, lowered = false;
    const opt = { bg: "#e9e6df", ground: "#dedad2", ...options };
    const small = Math.min(window.innerWidth, window.innerHeight) < 600;
    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    container.appendChild(renderer.domElement);
    renderer.domElement.style.cssText =
        "display:block;width:100%;height:100%;touch-action:none;outline:none";
    renderer.domElement.setAttribute("aria-label", txt.viewer);
    RectAreaLightUniformsLib.init();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(opt.bg);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = new RoomEnvironment(), envTarget = pmrem.fromScene(env, 0.04);
    scene.environment = envTarget.texture;
    env.dispose();
    pmrem.dispose();
    scene.environmentIntensity = 0.34;
    const camera = new THREE.PerspectiveCamera(32, 1, 0.035, 500);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.rotateSpeed = 0.7;
    controls.zoomSpeed = 0.8;
    controls.panSpeed = 0.7;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minPolarAngle = 0;
    controls.addEventListener("change", () => {
        invalidate();
    });
    controls.addEventListener("start", () => {
        tween = null;
        api.onInteract && api.onInteract();
    });
    const decor = options.decorate?.({
        renderer,
        small,
        textures: !!options.textures,
        stopped: () => stopped,
        invalidate,
        refresh: () => floors.forEach((f) => decor?.apply(f)),
    });
    const maps = decor?.maps ?? {};
    let prepared = !decor?.ready;
    decor?.ready?.then(() => {
        if (stopped)
            return;
        prepared = true;
        invalidate();
    }, () => { if (!stopped)
        api.onFailure(); });
    let upgraded = false;
    const detail = () => {
        upgraded = true;
        decor?.detail();
    };
    const INTERIORS = decor?.styles ?? [
        { id: "plain", wall: "#f4f2ee", accent: null, trim: "#fbfaf8" },
    ];
    // ---- licht
    const hemi = new THREE.HemisphereLight("#e4ecf5", "#cdbfa9", 1);
    const sun = new THREE.DirectionalLight("#fff3e2", 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(small ? 1536 : 2048, small ? 1536 : 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 4.1;
    const area = new THREE.RectAreaLight("#eef4fb", 3, 2, 1.5);
    const lampA = new THREE.PointLight("#ffc68a", 0, 6, 1.8), lampB = new THREE.PointLight("#ffc68a", 0, 6, 1.8);
    const fill = new THREE.DirectionalLight("#fff8ee", 0.55);
    fill.position.set(8, 9, 12);
    scene.add(hemi, sun, sun.target, area, lampA, lampB, fill);
    const roomGroup = new THREE.Group(), floorGroup = new THREE.Group(), dimGroup = new THREE.Group();
    let interiorGroup = new THREE.Group();
    scene.add(roomGroup, floorGroup, dimGroup, interiorGroup);
    const gc = document.createElement("canvas");
    gc.width = gc.height = 256;
    {
        const g = context(gc), gr = g.createRadialGradient(128, 128, 30, 128, 128, 128);
        gr.addColorStop(0, "rgba(40,32,22,.5)");
        gr.addColorStop(0.55, "rgba(40,32,22,.2)");
        gr.addColorStop(1, "rgba(40,32,22,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, 256, 256);
    }
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(gc),
        transparent: true,
        depthWrite: false,
        opacity: 0.24,
    }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.139;
    scene.add(ground);
    ground.visible = !options.independentScene;
    /** @type {import("./contract.js").Scene} */
    let cfg;
    /** @type {import("./contract.js").Plan} */
    let plan;
    /** @type {import("./contract.js").Tween|null} */
    let tween = null;
    /** @type {import("./contract.js").Surface[]} */
    const floors = [];
    /** @type {import("./contract.js").WindowOpening|null} */
    let win = null;
    /** @type {import("./contract.js").DoorOpening|null} */
    let door = null;
    /** @type {THREE.Object3D|null} */
    let ceilingVis = null;
    /** @type {{full:THREE.Object3D,ghost:THREE.Object3D,stub:THREE.Object3D,recess:boolean,grp:THREE.Object3D,mid:THREE.Vector3,nor:THREE.Vector3}[]} */
    let walls = [];
    let viewMode = "persp", inset = { left: 0, right: 0, top: 0, bottom: 0 }, sel = -1;
    /** @type {{key:string,pos:THREE.Vector3,alt?:THREE.Vector3,value:number}[]} */
    const dimAnchors = [];
    const wallMat = new THREE.MeshStandardMaterial({
        color: "#f4f2ee",
        roughness: 0.93,
    });
    const accentMat = new THREE.MeshStandardMaterial({
        color: "#f4f2ee",
        roughness: 0.93,
    });
    // Soft wall contact in local metres. The distance is interpolated per
    // fragment, including the returns around windows and doors.
    for (const material of [wallMat, accentMat])
        material.onBeforeCompile = (shader) => {
            shader.vertexShader =
                "attribute float wallLength; varying vec3 vEdge;\n" +
                    shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvEdge=vec3(position.x,wallLength-position.x,position.y);");
            shader.fragmentShader =
                "varying vec3 vEdge;\n" +
                    shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      float edge = max(0.,min(vEdge.x,vEdge.y));
      float base = max(0.,vEdge.z-.065);
      float ao = (1.-.24*exp(-edge*5.)-.09*exp(-edge*46.))*(1.-.24*exp(-base*7.)-.14*exp(-base*58.));
      float grain = fract(sin(dot(floor(vEdge.xz*590.),vec2(12.9898,78.233)))*43758.5453);
      diffuseColor.rgb *= ao*(.986+.028*grain);`);
        };
    const trimMat = new THREE.MeshStandardMaterial({
        color: "#fbfaf8",
        roughness: 0.55,
    });
    const cutMat = new THREE.MeshStandardMaterial({
        color: "#0e1a2a",
        roughness: 0.8,
    });
    const slabMat = new THREE.MeshStandardMaterial({
        color: "#d8d3ca",
        polygonOffset: true,
        polygonOffsetFactor: 2,
        polygonOffsetUnits: 8,
        roughness: 0.95,
    });
    const ghostMat = new THREE.MeshBasicMaterial({
        colorWrite: false,
        depthWrite: false,
    });
    const glassMat = new THREE.MeshStandardMaterial({
        color: "#eaf2f8",
        emissive: "#dbe8f2",
        emissiveIntensity: 0.55,
        roughness: 0.1,
        transparent: true,
        opacity: 0.3,
    });
    // Uitzicht door het raam: rustige tuin met gras, haag en bomen op afstand, licht overbelicht zoals een raam van binnenuit oogt.
    const viewTex = options.independentScene ? new THREE.Texture() : makeViewTexture();
    // The pane is only a mask. Project the view ray onto a garden plane
    // 1.8 m behind the facade, in world space, including in the cutaway view.
    const paneMat = new THREE.ShaderMaterial({
        uniforms: {
            garden: { value: viewTex },
            tint: { value: new THREE.Color() },
        },
        vertexShader: `varying vec3 world,along,normalOut;
    void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;along=modelMatrix[0].xyz;normalOut=-modelMatrix[2].xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
        fragmentShader: `varying vec3 world,along,normalOut;
    uniform sampler2D garden;  uniform vec3 tint;
    void main(){
      vec3 ray=world-cameraPosition;
      vec3 q=world+ray*(1.8/max(0.1,dot(ray,normalOut)));
      vec2 uv=vec2(0.5+dot(q,along)/10.,0.44+(q.y-0.35)/5.);
      uv.x=1.-abs(mod(uv.x,2.)-1.);
      gl_FragColor=vec4(texture2D(garden,clamp(uv,0.001,0.999)).rgb*tint,1.);
      #include <colorspace_fragment>
    }`,
    });
    const frameMat = new THREE.MeshStandardMaterial({
        color: "#f7f6f3",
        roughness: 0.5,
    });
    const doorMat = new THREE.MeshStandardMaterial({
        color: "#f1efea",
        roughness: 0.6,
    });
    const metalMat = new THREE.MeshStandardMaterial({
        color: "#2a2d31",
        roughness: 0.35,
        metalness: 0.7,
    });
    /** @param {THREE.Object3D} g */
    function disposeGroup(g) {
        const shared = [...Object.values(maps), viewTex];
        g.traverse((o) => {
            if (!(o instanceof THREE.Mesh || o instanceof THREE.Line))
                return;
            o.geometry?.dispose();
            if (o.material)
                for (const m of [o.material].flat()) {
                    if (g === interiorGroup ||
                        g === scene ||
                        g === dimGroup ||
                        o === ceilingVis) {
                        for (const t of Object.values(m))
                            if (t instanceof THREE.Texture && !shared.includes(t))
                                t.dispose();
                        m.dispose();
                    }
                }
        });
        g.clear();
    }
    // ---- kamer
    function buildRoom() {
        disposeGroup(roomGroup);
        walls = [];
        const r = cfg.room, w = r.w / 1000, d = r.d / 1000, h = r.h / 1000, t = 0.1;
        const out = r.outline.map((p) => [p[0] / 1000, p[1] / 1000]), n = out.length;
        const style = INTERIORS.find((i) => i.id === cfg.style) || INTERIORS[0];
        wallMat.color.set(style.wall);
        accentMat.color.set(style.accent || style.wall);
        trimMat.color.set(style.trim);
        // openingen
        const winW = Math.min(r.winW ?? 2400, r.d - 900) / 1000, winZ0 = Math.max(0.45, Math.min((r.winPos ?? 900) / 1000, d - winW - 0.45));
        const sill = (r.sill ?? 450) / 1000, winTop = Math.min(h - 0.25, sill + (r.winH ?? 1750) / 1000);
        win =
            r.window === false
                ? null
                : { z0: winZ0, z1: winZ0 + winW, sill, top: winTop };
        const doorW = (r.doorW ?? 880) / 1000, dx0 = Math.max(0.2, Math.min((r.doorPos ?? r.w - 1250) / 1000, w - doorW - 0.2));
        door =
            r.door === false
                ? null
                : { x0: dx0, x1: dx0 + doorW, top: Math.min(2.11, h - 0.2) };
        for (let i = 0; i < n; i++) {
            const a = out[i], b = out[(i + 1) % n], prev = out[(i + n - 1) % n], next = out[(i + 2) % n];
            const len = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], nor = [dir[1], -dir[0]];
            const convexA = (a[0] - prev[0]) * (b[1] - a[1]) - (a[1] - prev[1]) * (b[0] - a[0]) > 0;
            const convexB = (b[0] - a[0]) * (next[1] - b[1]) - (b[1] - a[1]) * (next[0] - b[0]) > 0;
            const e0 = convexA ? t : 0, e1 = convexB ? t : 0;
            const grp = new THREE.Group(), full = new THREE.Group(), ghost = new THREE.Group(), stub = new THREE.Group();
            // lokale as: x langs de wand vanaf a, y omhoog, z naar buiten
            grp.position.set(a[0], 0, a[1]);
            grp.rotation.y = Math.atan2(-dir[1], dir[0]);
            const isBack = r.polygon
                ? a[1] === 0 && b[1] === 0 && a[0] < b[0]
                : i === 0, isLeft = r.polygon
                ? a[0] === 0 && b[0] === 0 && a[1] > b[1]
                : i === n - 1;
            const openings = [];
            if (r.openings) {
                for (const entry of r.openings.filter((o) => o.wall === i))
                    openings.push({
                        u0: entry.offset / 1000,
                        u1: (entry.offset + entry.width) / 1000,
                        y0: entry.sill / 1000,
                        y1: (entry.sill + entry.height) / 1000,
                        type: entry.kind,
                    });
            }
            if (!r.openings && isLeft && win && win.z0 >= b[1] && win.z1 <= a[1])
                openings.push({
                    u0: a[1] - win.z1,
                    u1: a[1] - win.z0,
                    y0: win.sill,
                    y1: win.top,
                    type: "window",
                });
            if (!r.openings && isBack && door && door.x0 >= a[0] && door.x1 <= b[0])
                openings.push({
                    u0: door.x0 - a[0],
                    u1: door.x1 - a[0],
                    y0: 0,
                    y1: door.top,
                    type: "door",
                });
            const mat = isBack && style.accent ? accentMat : wallMat;
            // wand zit aan de buitenzijde: lokale z < 0 is buiten (rotatie hierboven), dus middelpunt op -t/2
            openings.sort((p, q) => p.u0 - q.u0);
            for (const o of openings) {
                if (o.type === "window") {
                    const fw = 0.055, ow = o.u1 - o.u0, oh = o.y1 - o.y0, panes = ow > 1.7 ? 3 : 2;
                    /** @param {number} bw
                     * @param {number} bh
                     * @param {number} x
                     * @param {number} y */
                    const bar = (bw, bh, x, y) => {
                        const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.07), frameMat);
                        m.position.set(x, y, -t / 2);
                        m.castShadow = true;
                        m.receiveShadow = true;
                        full.add(m);
                        const gm = new THREE.Mesh(m.geometry, ghostMat);
                        gm.position.copy(m.position);
                        gm.castShadow = true;
                        ghost.add(gm);
                    };
                    bar(ow, fw, o.u0 + ow / 2, o.y0 + fw / 2);
                    bar(ow, fw, o.u0 + ow / 2, o.y1 - fw / 2);
                    bar(fw, oh, o.u0 + fw / 2, o.y0 + oh / 2);
                    bar(fw, oh, o.u1 - fw / 2, o.y0 + oh / 2);
                    for (let k = 1; k < panes; k++)
                        bar(fw * 0.8, oh, o.u0 + (ow * k) / panes, o.y0 + oh / 2);
                    const gl = new THREE.Mesh(new THREE.BoxGeometry(ow - fw, oh - fw, 0.008), glassMat);
                    gl.position.set(o.u0 + ow / 2, o.y0 + oh / 2, -t / 2);
                    full.add(gl);
                    const pane = new THREE.Mesh(new THREE.PlaneGeometry(ow - fw, oh - fw), paneMat);
                    pane.position.set(o.u0 + ow / 2, o.y0 + oh / 2, -t / 2 - 0.02);
                    full.add(pane);
                    const sl = new THREE.Mesh(new THREE.BoxGeometry(ow + 0.12, 0.032, 0.2), trimMat);
                    sl.position.set(o.u0 + ow / 2, o.y0 - 0.016, 0.05);
                    sl.castShadow = true;
                    sl.receiveShadow = true;
                    full.add(sl);
                }
                else {
                    const fw = 0.06, ow = o.u1 - o.u0;
                    /** @param {number} bw
                     * @param {number} bh
                     * @param {number} x
                     * @param {number} y */
                    const fr = (bw, bh, x, y) => {
                        const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, t + 0.024), frameMat);
                        m.position.set(x, y, -t / 2);
                        m.receiveShadow = true;
                        full.add(m);
                    };
                    fr(fw, o.y1, o.u0 + fw / 2, o.y1 / 2);
                    fr(fw, o.y1, o.u1 - fw / 2, o.y1 / 2);
                    fr(ow, fw, o.u0 + ow / 2, o.y1 - fw / 2);
                    const leaf = new THREE.Mesh(new THREE.BoxGeometry(ow - fw * 2, o.y1 - fw, 0.04), doorMat);
                    leaf.position.set(o.u0 + ow / 2, (o.y1 - fw) / 2, -0.03);
                    leaf.castShadow = true;
                    leaf.receiveShadow = true;
                    full.add(leaf);
                    const gm = new THREE.Mesh(leaf.geometry, ghostMat);
                    gm.position.copy(leaf.position);
                    gm.castShadow = true;
                    ghost.add(gm);
                    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.018, 0.018), metalMat);
                    hd.position.set(o.u0 + fw + 0.12, 1.04, 0.012);
                    full.add(hd);
                    const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 16), metalMat);
                    hb.rotation.x = Math.PI / 2;
                    hb.position.set(o.u0 + fw + 0.07, 1.04, -0.004);
                    full.add(hb);
                }
            }
            {
                const sh = new THREE.Shape();
                sh.moveTo(-e0, 0);
                sh.lineTo(len + e1, 0);
                sh.lineTo(len + e1, h);
                sh.lineTo(-e0, h);
                sh.closePath();
                for (const o of openings) {
                    const hp = new THREE.Path(), y0 = o.type === "door" ? -0.001 : o.y0;
                    hp.moveTo(o.u0, y0);
                    hp.lineTo(o.u0, o.y1);
                    hp.lineTo(o.u1, o.y1);
                    hp.lineTo(o.u1, y0);
                    hp.closePath();
                    sh.holes.push(hp);
                }
                const geo = new THREE.ExtrudeGeometry(sh, {
                    depth: t,
                    bevelEnabled: false,
                });
                geo.translate(0, 0, -t);
                geo.setAttribute("wallLength", new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(len), 1));
                const m = new THREE.Mesh(geo, mat);
                m.castShadow = true;
                m.receiveShadow = true;
                full.add(m);
                const gm = new THREE.Mesh(geo, ghostMat);
                gm.castShadow = true;
                ghost.add(gm);
            }
            // edge aan de binnenzijde, onderbroken bij de deur
            let bu = 0;
            /** @param {number} u0
             * @param {number} u1 */
            const edge = (u0, u1) => {
                decor?.edge(full, trimMat, u0, u1);
            };
            for (const o of openings)
                if (o.type === "door") {
                    edge(bu, o.u0);
                    bu = o.u1;
                }
            edge(bu, len);
            // lage doorsnede als de wand is weggelaten
            const sg = new THREE.Mesh(new THREE.BoxGeometry(len + e0 + e1, 0.045, t), [wallMat, wallMat, cutMat, wallMat, wallMat, wallMat]);
            sg.position.set((len + e1 - e0) / 2, 0.0225, -t / 2);
            sg.receiveShadow = true;
            stub.add(sg);
            // z-as corrigeren: buiten = -z
            full.children.forEach((m) => { });
            grp.add(full, ghost, stub);
            roomGroup.add(grp);
            walls.push({
                recess: !!r.polygon &&
                    out.some((q) => (q[0] - a[0]) * nor[0] + (q[1] - a[1]) * nor[1] > 0.0001),
                grp,
                full,
                ghost,
                stub,
                mid: new THREE.Vector3((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2),
                nor: new THREE.Vector3(nor[0], 0, nor[1]),
            });
        }
        // Slabs follow the same closed contour as the measurement drawing.
        const form = r.polygon;
        const plate = form
            ? new THREE.Shape(form.points.map(([x, y]) => new THREE.Vector2(x / 1000, -y / 1000)))
            : null;
        if (plate && form) {
            for (const obj of form.blocks) {
                const x = obj.x / 1000, y = -obj.y / 1000, u = x + obj.w / 1000, v = y - obj.d / 1000;
                plate.holes.push(new THREE.Path([
                    new THREE.Vector2(x, y),
                    new THREE.Vector2(x, v),
                    new THREE.Vector2(u, v),
                    new THREE.Vector2(u, y),
                ]));
                if (obj.kind === "Trapgat" || obj.kind === "Uitsparing")
                    continue;
                const height = Math.min(h, obj.height !== undefined
                    ? obj.height / 1000
                    : obj.kind === "Kookeiland"
                        ? 0.91
                        : obj.kind === "Vaste kast"
                            ? 2.1
                            : h);
                const block = new THREE.Mesh(new THREE.BoxGeometry(u - x, height, y - v), obj.kind === "Pilaar" ? trimMat : accentMat);
                block.position.set((x + u) / 2, height / 2, -(y + v) / 2);
                block.castShadow = block.receiveShadow = true;
                roomGroup.add(block);
                if (obj.kind === "Kookeiland") {
                    const top = new THREE.Mesh(new THREE.BoxGeometry(u - x + 0.015, 0.035, y - v + 0.015), metalMat);
                    top.position.copy(block.position);
                    top.position.y = height;
                    roomGroup.add(top);
                }
            }
            const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(plate, { depth: 0.138, bevelEnabled: false }), slabMat);
            slab.rotation.x = -Math.PI / 2;
            slab.position.y = -0.14;
            slab.receiveShadow = true;
            roomGroup.add(slab);
        }
        // vloerplaat en plafond
        for (const q of r.rects) {
            const x0 = q.x0 / 1000 - (q.x0 === 0 ? t : 0), x1 = q.x1 / 1000 + (q.x1 === r.w ? t : 0), z0 = q.y0 / 1000 - (q.y0 === 0 ? t : 0), z1 = q.y1 / 1000 + (q.y1 === r.d ? t : 0);
            const s = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.138, z1 - z0), slabMat);
            s.position.set((x0 + x1) / 2, -0.071, (z0 + z1) / 2);
            s.receiveShadow = true;
            s.castShadow = true;
            roomGroup.add(s);
            const c = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.06, z1 - z0), ghostMat);
            c.position.set((x0 + x1) / 2, h + 0.03, (z0 + z1) / 2);
            c.castShadow = true;
            roomGroup.add(c);
        }
        ground.scale.set(w * 1.75 + 1.5, d * 1.75 + 1.5, 1);
        ground.position.set(w / 2 + 0.25, -0.139, d / 2 + 0.15);
        const cg = new THREE.Mesh(plate ? new THREE.ShapeGeometry(plate) : new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({
            color: "#f6f5f2",
            roughness: 1,
            side: THREE.DoubleSide,
        }));
        cg.rotation.x = plate ? -Math.PI / 2 : Math.PI / 2;
        cg.position.set(plate ? 0 : w / 2, h, plate ? 0 : d / 2);
        cg.visible = false;
        roomGroup.add(cg);
        ceilingVis = cg;
        // maatlijnen
        disposeGroup(dimGroup);
        dimAnchors.length = 0;
        const lm = new THREE.LineBasicMaterial({ color: "#081321" });
        /** @param {number[][]} pts */
        const line = (pts) => {
            const g = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p[0], 0.004, p[1])));
            dimGroup.add(new THREE.Line(g, lm));
        };
        const off = 0.42, tk = 0.09;
        line([
            [0, d + off],
            [w, d + off],
        ]);
        line([
            [0, d + 0.12],
            [0, d + off + tk],
        ]);
        line([
            [w, d + 0.12],
            [w, d + off + tk],
        ]);
        line([
            [w + off, 0],
            [w + off, d],
        ]);
        line([
            [w + 0.12, 0],
            [w + off + tk, 0],
        ]);
        line([
            [w + 0.12, d],
            [w + off + tk, d],
        ]);
        for (const [x, z] of [
            [0, d + off],
            [w, d + off],
            [w + off, 0],
            [w + off, d],
        ])
            line([
                [x - tk * 0.5, z + tk * 0.5],
                [x + tk * 0.5, z - tk * 0.5],
            ]);
        dimAnchors.push({
            key: "w",
            pos: new THREE.Vector3(w / 2, 0, d + off),
            alt: new THREE.Vector3(w * 0.24, 0, d + off),
            value: r.w,
        }, {
            key: "d",
            pos: new THREE.Vector3(w + off, 0, d / 2),
            alt: new THREE.Vector3(w + off, 0, d * 0.2),
            value: r.d,
        });
        if (r.shape === "L") {
            const cw = r.cw / 1000, cd = r.cd / 1000;
            dimAnchors.push({
                key: "cw",
                pos: new THREE.Vector3(w - cw / 2, 0, d - cd + 0.02),
                value: Math.round(cw * 1000),
            }, {
                key: "cd",
                pos: new THREE.Vector3(w - cw + 0.02, 0, d - cd / 2),
                value: Math.round(cd * 1000),
            });
        }
        // zon en vlaklicht richten
        area.width = win ? win.z1 - win.z0 : 2;
        area.height = win ? win.top - win.sill : 1.4;
        area.position.set(0.02, win ? (win.sill + win.top) / 2 : 1.4, win ? (win.z0 + win.z1) / 2 : d / 2);
        area.lookAt(w, 0.2, area.position.z);
        area.visible = !!win;
        lampA.position.set(0.42, 1.35, 0.42);
        lampB.position.set(w * 0.45, 1.0, 0.5);
        applyLight();
    }
    function applyLight() {
        if (!cfg)
            return;
        const L = LIGHTS.find((l) => l.id === cfg.light) || LIGHTS[0];
        const r = cfg.room, w = r.w / 1000, d = r.d / 1000;
        const el = (L.elev * Math.PI) / 180, az = (L.az * Math.PI) / 180;
        // zon komt van links (door het raam), az draait richting de camera
        const dir = new THREE.Vector3(Math.cos(el) * Math.cos(az), -Math.sin(el), Math.cos(el) * Math.sin(az)).normalize();
        const c = new THREE.Vector3(w / 2, 0.6, d / 2);
        sun.target.position.copy(c);
        sun.position.copy(c).addScaledVector(dir, -22);
        sun.color.set(L.sun);
        sun.intensity = L.power;
        const ext = Math.hypot(w, d) * 0.5 + 2.2, sc = sun.shadow.camera;
        sc.left = -ext;
        sc.right = ext;
        sc.top = ext;
        sc.bottom = -ext;
        sc.near = 4;
        sc.far = 44;
        sc.updateProjectionMatrix();
        hemi.color.set(L.sky);
        hemi.intensity = L.amb;
        area.intensity = L.id === "avond" ? 1.6 : L.id === "ochtend" ? 3 : 4.2;
        area.color.set(L.id === "avond" ? "#ffd9b0" : L.id === "ochtend" ? "#ffd6ae" : "#eef4fb");
        renderer.toneMappingExposure = L.exposure;
        const vt = L.id === "avond" ? "#ffd4a8" : L.id === "ochtend" ? "#ffe2bb" : "#ffffff";
        paneMat.uniforms.tint.value.set(vt);
        const lamps = (L.lamps || 0) * (cfg.objects === false || !cfg.lightCount ? 0 : 1);
        lampA.intensity = lamps * 1.4;
        lampB.intensity = (cfg.lightCount ?? 0) > 1 ? lamps : 0;
        invalidate();
    }
    /** @param {number} slot
     * @param {import("./contract.js").Scene} c
     * @param {import("./contract.js").Plan} p */
    function buildFloor(slot, c, p) {
        const old = floors[slot];
        if (old) {
            floorGroup.remove(old.mesh);
            old.mesh.geometry.dispose();
        }
        const pos = [], uv = [], loc = [], dim = [], vr = [], ids = [], tri = [];
        /** @param {number} n */
        const rnd = (n) => {
            const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
            return x - Math.floor(x);
        };
        const TEX = c.palette?.surface.texSize ?? 1; // meter per textuurherhaling
        for (const pc of p.pieces) {
            const r1 = rnd(pc.id * 3 + 1), r2 = rnd(pc.id * 3 + 2), r3 = rnd(pc.id * 3 + 3), r4 = rnd(pc.id * 7 + 5), flip = r4 > 0.5 ? -1 : 1;
            const st = pc.category ?? 0;
            {
                const rings = pc.rings.map((r) => r.slice(0, -1).map(([x, y]) => new THREE.Vector2(x, y)));
                const faces = THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1)), points = rings.flat();
                for (const face of faces) {
                    for (const j of face.reverse()) {
                        const q = points[j].toArray();
                        const dx = q[0] - pc.o[0], dy = q[1] - pc.o[1];
                        const ly = dx * pc.v[0] + dy * pc.v[1], lx = dx * pc.u[0] + dy * pc.u[1] - pc.shear * ly;
                        pos.push(q[0] / 1000, 0, q[1] / 1000);
                        uv.push(r1 + (ly / 1000 / TEX) * flip, r2 * 3.1 + ((lx + pc.shear * ly) / 1000 / TEX) * flip);
                        loc.push(lx / 1000, ly / 1000);
                        dim.push(pc.sizeX / 1000, pc.sizeY / 1000);
                        vr.push(r3, r4, st);
                        ids.push(pc.id);
                    }
                    tri.push(pc.id);
                }
            }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        g.setAttribute("aLocal", new THREE.Float32BufferAttribute(loc, 2));
        g.setAttribute("aDim", new THREE.Float32BufferAttribute(dim, 2));
        g.setAttribute("aVar", new THREE.Float32BufferAttribute(vr, 3));
        g.setAttribute("aId", new THREE.Float32BufferAttribute(ids, 1));
        const nrm = new Float32Array(pos.length);
        for (let i = 1; i < nrm.length; i += 3)
            nrm[i] = 1;
        g.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
        const mesh = new THREE.Mesh(g, old
            ? old.mesh.material
            : (decor?.material() ??
                new THREE.MeshStandardMaterial({ color: 0xbfcbd0 })));
        mesh.receiveShadow = true;
        floorGroup.add(mesh);
        floors[slot] = {
            mesh,
            tri,
            materialId: c.materialId,
            plan: p,
            palette: c.palette,
        };
        decor?.apply(floors[slot]);
    }
    function buildInteriorNow() {
        scene.remove(interiorGroup);
        disposeGroup(interiorGroup);
        const r = cfg.room;
        const L = LIGHTS.find((l) => l.id === cfg.light) || LIGHTS[0];
        interiorGroup =
            !decor || !cfg.objects || r.w < 3000 || r.d < 2800 || r.h < 2200
                ? new THREE.Group()
                : decor.build(cfg.style, { w: r.w / 1000, d: r.d / 1000, h: r.h / 1000 }, win, door, L.lamps ? 1.4 : 0, !!cfg.accent);
        const form = r.polygon;
        if (form) {
            interiorGroup.children.forEach((o) => {
                const box = new THREE.Box3();
                o.updateWorldMatrix(true, true);
                o.traverse((child) => {
                    if (child instanceof THREE.Mesh && child.castShadow) {
                        if (!child.geometry.boundingBox)
                            child.geometry.computeBoundingBox();
                        box.union(child.geometry.boundingBox
                            .clone()
                            .applyMatrix4(child.matrixWorld));
                    }
                });
                if (box.isEmpty())
                    box.setFromObject(o);
                const x = box.min.x * 1000, y = box.min.z * 1000, u = box.max.x * 1000, v = box.max.z * 1000;
                o.visible =
                    !(door && y < 900 && x < door.x1 * 1000 && u > door.x0 * 1000) &&
                        freeBox(form, Math.max(1, x), Math.max(1, y), Math.min(r.w - 1, u), Math.min(r.d - 1, v));
            });
        }
        else if (r.shape !== "rect") {
            const hole = new THREE.Box3(new THREE.Vector3(r.hx / 1000, 0, r.hy / 1000), new THREE.Vector3((r.hx + r.cw) / 1000, 10, (r.hy + r.cd) / 1000));
            interiorGroup.children.forEach((o) => {
                if (new THREE.Box3().setFromObject(o).intersectsBox(hole))
                    o.visible = false;
            });
        }
        for (const obj of interiorGroup.children) {
            if (!obj.userData.wallDecoration || !obj.visible)
                continue;
            const box = new THREE.Box3().setFromObject(obj).expandByScalar(0.04);
            for (const aperture of r.openings ?? []) {
                const a = r.outline[aperture.wall], b = r.outline[(aperture.wall + 1) % r.outline.length];
                const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
                const end = (u = 0, y = 0) => new THREE.Vector3((a[0] + ((b[0] - a[0]) * u) / length) / 1000, y / 1000, (a[1] + ((b[1] - a[1]) * u) / length) / 1000);
                const opening = new THREE.Box3().setFromPoints([
                    end(aperture.offset, aperture.sill),
                    end(aperture.offset + aperture.width, aperture.sill + aperture.height),
                ]);
                if (box.intersectsBox(opening))
                    obj.visible = false;
            }
            if (!r.openings && door && box.min.x < door.x1 && box.max.x > door.x0)
                obj.visible = false;
        }
        scene.add(interiorGroup);
    }
    // ---- camera
    /** @param {number} fov
     * @param {number} radiusX
     * @param {number} radiusY */
    function fitDistance(fov, radiusX, radiusY) {
        const el = container, W = el.clientWidth - inset.left - inset.right, H = el.clientHeight - inset.top - inset.bottom;
        const tan = Math.tan((fov * Math.PI) / 360), fullH = Math.max(1, el.clientHeight);
        return Math.max(radiusY / ((tan * H) / fullH), radiusX / ((tan * W) / fullH));
    }
    /** @param {string} mode */
    function viewPose(mode) {
        const r = cfg.room, w = r.w / 1000, d = r.d / 1000, h = r.h / 1000;
        if (mode === "eye") {
            const pos = new THREE.Vector3(Math.max(w * 0.75, w - 0.55), Math.min(h * 0.78, 1.5), r.shape === "L"
                ? Math.max(0.05, (r.d - r.cd) / 1000 - 0.3)
                : Math.max(d * 0.75, d - 0.45)), look = new THREE.Vector3(w * 0.28, 0.75, d * 0.3);
            const place = r.polygon && eyePlace(r.polygon);
            if (place) {
                pos.x = place.start[0] / 1000;
                pos.z = place.start[1] / 1000;
                look.x = place.look[0] / 1000;
                look.z = place.look[1] / 1000;
            }
            const dirv = look.clone().sub(pos).normalize();
            return { pos, target: pos.clone().addScaledVector(dirv, 0.06), fov: 58 };
        }
        if (mode === "top") {
            const fov = 18, dist = fitDistance(fov, w / 2 + 0.75, d / 2 + 0.75);
            return {
                pos: new THREE.Vector3(w / 2, dist, d / 2 + 0.001),
                target: new THREE.Vector3(w / 2, 0, d / 2),
                fov,
            };
        }
        if (mode === "low") {
            const fov = 30, rad = Math.hypot(w, d) / 2 + 0.3, dist = fitDistance(fov, rad * 0.92, rad * 0.5 + h * 0.4);
            const az = (28 * Math.PI) / 180, el = (17 * Math.PI) / 180, target = new THREE.Vector3(w * 0.46, h * 0.3, d * 0.5);
            return {
                pos: target
                    .clone()
                    .add(new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist)),
                target,
                fov,
            };
        }
        const fov = 30, rad = Math.hypot(w, d) / 2 + 0.2;
        const dist = fitDistance(fov, rad * 1.14, rad * 0.59 + h * 0.38) *
            (container.clientHeight < 610 && container.clientWidth > 400 ? 1.12 : 1);
        const portrait = container.clientWidth < 600 &&
            container.clientHeight >= container.clientWidth * 0.8;
        const tall = Math.min(1, Math.max(0, (container.clientHeight / container.clientWidth - 0.8) / 0.38));
        const large = Math.min(1, Math.max(0, (Math.max(w, d) - 5.3) / 7)) *
            (portrait ? 0.46 + tall * 0.54 : 0.34);
        const az = ((36 + (w >= d ? 19 : -13) * large) * Math.PI) / 180, el = ((33 + 20 * large) * Math.PI) / 180;
        const target = new THREE.Vector3(w / 2 - 0.05, h * 0.26, d / 2 + 0.1);
        // Fit the projected floor and visible back walls, allowing room for
        // dimensions. A long room on a portrait screen benefits from a steeper look.
        let distance = dist;
        if (large > 0) {
            const tan = Math.tan((fov * Math.PI) / 360);
            const aspect = container.clientWidth / container.clientHeight;
            let need = 0;
            for (const x of [-w / 2, w / 2])
                for (const z of [-d / 2, d / 2])
                    for (const y of [0, h]) {
                        if (x > 0 && z > 0 && y > 0)
                            continue;
                        const forward = x * Math.sin(az) + z * Math.cos(az);
                        const horizontal = x * Math.cos(az) - z * Math.sin(az);
                        const up = (y - h * 0.26) * Math.cos(el) - forward * Math.sin(el);
                        const near = forward * Math.cos(el) + (y - h * 0.26) * Math.sin(el);
                        need = Math.max(need, near +
                            Math.max(Math.abs(up) / 0.88, Math.abs(horizontal) / aspect / 0.93) /
                                tan);
                    }
            distance = dist + (need - dist) * large;
        }
        const pos = target
            .clone()
            .add(new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(distance));
        return { pos, target, fov };
    }
    /** @param {string} mode */
    function setView(mode, animate = true) {
        tween = null;
        invalidate();
        viewMode = mode;
        const p = viewPose(mode);
        const eye = mode === "eye";
        if (!small && !lowered) {
            const ratio = Math.min(2, Math.max(window.devicePixelRatio || 1, eye ? 1.5 : 1));
            if (renderer.getPixelRatio() !== ratio)
                renderer.setPixelRatio(ratio);
        }
        controls.enablePan = !eye;
        controls.enableZoom = !eye;
        controls.rotateSpeed = eye ? -0.35 : 0.7;
        controls.maxPolarAngle = eye ? Math.PI * 0.68 : Math.PI * 0.47;
        controls.minPolarAngle = eye ? Math.PI * 0.3 : 0;
        controls.minDistance = eye ? 0.01 : 1.5;
        controls.maxDistance = eye
            ? 0.2
            : Math.max(60, p.pos.distanceTo(p.target) * 2);
        if (ceilingVis)
            ceilingVis.visible = eye;
        if (!animate || matchMedia("(prefers-reduced-motion: reduce)").matches) {
            camera.position.copy(p.pos);
            controls.target.copy(p.target);
            camera.fov = p.fov;
            camera.updateProjectionMatrix();
            controls.update();
            invalidate();
            return;
        }
        tween = {
            t0: performance.now(),
            dur: 750,
            p0: camera.position.clone(),
            t0v: controls.target.clone(),
            f0: camera.fov,
            p1: p.pos,
            t1: p.target,
            f1: p.fov,
        };
    }
    function updateWalls() {
        const eye = viewMode === "eye";
        for (const wl of walls) {
            const v = camera.position.clone().sub(wl.mid);
            v.y = 0;
            const hide = viewMode === "top" ||
                (!eye && (wl.recess || v.dot(wl.nor) > 0.15) && viewMode !== "top");
            if (wl.full.visible === hide)
                renderer.shadowMap.needsUpdate = true;
            wl.full.visible = !hide;
            wl.ghost.visible = hide;
            wl.stub.visible = hide;
        }
        dimGroup.visible = cfg.dims !== false && !eye;
    }
    function resize() {
        const el = container, W = el.clientWidth, H = el.clientHeight;
        if (!W || !H)
            return;
        // Extend the frustum to the right of the working area. Keep the
        // projection centre and reference width clear of the result card.
        const extra = Math.max(0, renderer.domElement.clientWidth - W);
        renderer.setSize(W + extra, H, false);
        camera.aspect = W / H;
        const ox = (inset.left - inset.right) / 2, oy = (inset.top - inset.bottom) / 2;
        if (ox || oy || extra)
            camera.setViewOffset(W, H, -ox, -oy, W + extra, H);
        else
            camera.clearViewOffset();
        camera.updateProjectionMatrix();
        invalidate();
    }
    function render() {
        if (!prepared || stopped)
            return;
        if (!cfg) {
            if (!options.independentScene)
                return;
            try {
                renderer.render(scene, camera);
                api.onFrame();
            }
            catch {
                api.onFailure();
            }
            return;
        }
        // Keep sufficient depth precision between the finish and the slab
        // even when a large room is seen from several dozen metres away.
        const distance = controls.target.distanceTo(camera.position);
        const radius = Math.hypot(cfg.room.w / 2, cfg.room.d / 2, cfg.room.h) / 1000 + 1;
        const near = viewMode === "eye" ? 0.035 :
            Math.max(0.035, Math.min(distance * 0.18, distance - radius));
        if (camera.near !== near) {
            camera.near = near;
            camera.updateProjectionMatrix();
        }
        updateWalls();
        try {
            renderer.render(scene, camera);
        }
        catch {
            api.onFailure();
            return;
        }
        if (!small && !upgraded)
            requestAnimationFrame(detail);
        api.onFrame && api.onFrame();
    }
    function invalidate() {
        dirty = true;
        if (!stopped && !raf)
            raf = requestAnimationFrame(loop);
    }
    function loop() {
        if (stopped)
            return;
        raf = 0;
        const now = performance.now(), elapsed = now - last;
        last = now;
        slow = elapsed > 42 && elapsed < 350 ? slow + 1 : 0;
        if (!lowered && slow >= 9) {
            lowered = true;
            dirty = true;
            renderer.setPixelRatio(Math.max(0.72, renderer.getPixelRatio() * 0.74));
            api.onLower?.();
        }
        if (tween) {
            const k = Math.min(1, (performance.now() - tween.t0) / tween.dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
            camera.position.lerpVectors(tween.p0, tween.p1, e);
            controls.target.lerpVectors(tween.t0v, tween.t1, e);
            camera.fov = tween.f0 + (tween.f1 - tween.f0) * e;
            camera.updateProjectionMatrix();
            invalidate();
            if (k >= 1)
                tween = null;
        }
        if (!tween)
            controls.update();
        else
            camera.lookAt(controls.target);
        if (dirty) {
            dirty = false;
            render();
        }
    }
    // ---- selectie
    const ray = new THREE.Raycaster();
    /** @type {number[]|null} */
    let down = null;
    renderer.domElement.addEventListener("pointerdown", (e) => {
        down = [e.clientX, e.clientY];
    });
    renderer.domElement.addEventListener("pointerup", (e) => {
        if (!down ||
            Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 ||
            !floors[0])
            return;
        const b = renderer.domElement.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), camera);
        /** @type {THREE.Mesh[]} */
        const blockers = [];
        interiorGroup.traverse((o) => {
            if (o instanceof THREE.Mesh && o.castShadow)
                blockers.push(o);
        });
        const hit = ray.intersectObjects([floors[0].mesh, ...blockers], false)[0];
        const id = hit && hit.faceIndex != null && hit.object === floors[0].mesh
            ? floors[0].tri[hit.faceIndex]
            : -1;
        select(id);
        api.onSelect &&
            api.onSelect(id >= 0 ? plan.pieces.find((p) => p.id === id) : null);
    });
    /** @param {number} id */
    function select(id) {
        sel = id;
        floors.forEach((f) => {
            if (f && decor)
                f.mesh.material.userData.u.uSel.value = id;
        });
        invalidate();
    }
    const api = {
        onFrame: () => { },
        onFailure: () => { },
        onInteract: () => { },
        onLower: () => { },
        /** @param {{id:number}|null|undefined} part */
        onSelect(part) { },
        renderer,
        scene,
        camera,
        controls,
        dimAnchors,
        /** @param {number} x @param {number} z */
        projectWall(x, z) {
            return api.toScreen(new THREE.Vector3(x / 1000, 0.05, z / 1000));
        },
        get plan() {
            return plan;
        },
        get viewMode() {
            return viewMode;
        },
        /** @param {import("./contract.js").Scene} next
         * @param {import("./contract.js").Plan} result
         * @param {{planWidth:number,planDepth:number}} [gesture] */
        setConfig(next, result, gesture) {
            const prev = cfg;
            cfg = next;
            const roomChanged = !prev || JSON.stringify(prev.room) !== JSON.stringify(cfg.room);
            const intChanged = roomChanged ||
                prev.scaling !== cfg.scaling ||
                prev.style !== cfg.style ||
                prev.objects !== cfg.objects ||
                prev.light !== cfg.light ||
                prev.accent !== cfg.accent;
            if (roomChanged || prev.style !== cfg.style)
                buildRoom();
            if (result !== plan) {
                plan = result;
                buildFloor(0, cfg, plan);
            }
            else if (prev.materialId !== cfg.materialId) {
                floors[0].materialId = cfg.materialId;
                decor?.apply(floors[0]);
            }
            // Until the worker commits, keep the old view surface aligned to the
            // current outline. Never change the actual parts or their measurements.
            floorGroup.scale.set(gesture ? cfg.room.w / gesture.planWidth : 1, 1, gesture ? cfg.room.d / gesture.planDepth : 1);
            if (cfg.scaling && prev) {
                interiorGroup.visible =
                    cfg.room.w >= 3000 && cfg.room.d >= 2800 && cfg.room.shape === "rect";
                interiorGroup.position.x += (cfg.room.w - prev.room.w) / 2000;
                interiorGroup.position.z += (cfg.room.d - prev.room.d) / 2000;
            }
            else if (intChanged) {
                buildInteriorNow();
                applyLight();
                renderer.shadowMap.needsUpdate = true;
            }
            if (decor)
                floors[0].mesh.material.userData.u.uCuts.value = cfg.highlight ? 1 : 0;
            if (!prev ||
                (!gesture &&
                    (roomChanged || prev.style !== cfg.style)))
                setView(viewMode, false);
            else if (roomChanged) {
                tween = null;
                const delta = new THREE.Vector3((cfg.room.w - prev.room.w) / 2000, 0, (cfg.room.d - prev.room.d) / 2000);
                controls.target.add(delta);
                camera.position.add(delta);
                const fit = viewPose(viewMode);
                const v = camera.position.clone().sub(controls.target);
                const limit = fit.pos.distanceTo(fit.target);
                controls.maxDistance = Math.max(60, limit * 2);
                // Preserve the eye distance when a real measurement changes. Only
                // follow at the visibility boundary, never zoom back on release.
                if (v.length() < limit * 0.69 || v.length() > limit * 1.55)
                    camera.position
                        .copy(controls.target)
                        .add(v.setLength(Math.max(limit * 0.69, Math.min(limit * 1.55, v.length()))));
            }
            invalidate();
        },
        setView,
        select,
        /** @param {Partial<typeof inset>} i */
        setInset(i) {
            inset = { ...inset, ...i };
            resize();
        },
        refit(animate = true) {
            if (cfg)
                setView(viewMode, animate);
        },
        /** @param {number} f */
        zoom(f) {
            tween = null;
            const v = camera.position.clone().sub(controls.target);
            const l = Math.max(controls.minDistance, Math.min(controls.maxDistance, v.length() * f));
            camera.position.copy(controls.target).add(v.setLength(l));
            invalidate();
        },
        /** @param {number} da */
        orbit(da) {
            const v = camera.position.clone().sub(controls.target);
            v.applyAxisAngle(new THREE.Vector3(0, 1, 0), da);
            camera.position.copy(controls.target).add(v);
            invalidate();
        },
        /** @param {THREE.Vector3} v */
        toScreen(v) {
            const p = v.clone().project(camera), el = renderer.domElement;
            return {
                x: ((p.x + 1) / 2) * el.clientWidth,
                y: ((1 - p.y) / 2) * el.clientHeight,
                behind: p.z > 1,
            };
        },
        capture() {
            const canvas = document.createElement("canvas"), ratio = renderer.getPixelRatio(), size = renderer.getSize(new THREE.Vector2());
            canvas.width = 1920;
            canvas.height = Math.round((1920 * size.y) / size.x);
            try {
                renderer.setPixelRatio(1);
                renderer.setSize(canvas.width, canvas.height, false);
                render();
                context(canvas).drawImage(renderer.domElement, 0, 0);
                return canvas;
            }
            finally {
                renderer.setPixelRatio(ratio);
                renderer.setSize(size.x, size.y, false);
                render();
            }
        },
        /** @param {number} [q] */
        snapshot(type = "image/png", q) {
            render();
            return renderer.domElement.toDataURL(type, q);
        },
        invalidate() {
            invalidate();
        },
        resize,
        renderNow() {
            controls.update();
            if (tween) {
                camera.position.copy(tween.p1);
                controls.target.copy(tween.t1);
                camera.fov = tween.f1;
                camera.updateProjectionMatrix();
                tween = null;
                controls.update();
            }
            render();
        },
        dispose() {
            stopped = true;
            cancelAnimationFrame(raf);
            observer.disconnect();
            controls.dispose();
            disposeGroup(scene);
            sun.shadow.dispose();
            envTarget.dispose();
            [viewTex, ...Object.values(maps)].forEach((t) => t?.dispose());
            renderer.dispose();
            renderer.forceContextLoss();
            renderer.domElement.remove();
        },
    };
    const observer = new ResizeObserver(() => {
        resize();
        if (cfg)
            setView(viewMode, false);
        // setSize clears the drawing buffer after the frame callbacks. Refill it
        // before paint. The scheduled loop still handles motion and quality.
        if ((cfg || options.independentScene) && dirty && !stopped) {
            dirty = false;
            render();
        }
    });
    observer.observe(container);
    resize();
    return api;
}
