import {choices,changePack,heightControl} from "./batterij.js";
import {room,preset,current,persist,suggest} from "/thuisbatterij-berekenen/tb0201a/rooms.js";
import {
  initial,
  geometry,
  summary,
  names,
  parse,
  cm,
  sides,
  optional,
} from "./geometry.js";
import { draw } from "./drawing.js";
const $ = (id) => document.getElementById(id);
import { catalog } from "./workspace.js";
import { pinch } from "./pinch.js";
import { session } from "./state.js";

import { dragPosition, limits } from "./position.js";
const select = catalog({ id: "thuisbatterij", App: mount });
setTimeout(() => select("thuisbatterij").App(), 0);
function mount() {
  const trial = document.documentElement.dataset.uitgave !== "website" ? "Proef 07" : "";
  const { undo, model, save: store } = session();
  $("kamer").textContent=room; let s = current(room),
    angle = "3D",
    detail = false,
    tab = "Maten",
    fold = false,
    scale,
    focusStart,
    drag,
    energy,
    failed = false,
    invalid = "",
    timer,
    flashTimer;
  const historyList = undo.past;
  function flash(message) {
    clearTimeout(flashTimer);
    $("notice").hidden = false;
    $("notice").textContent = message;
    flashTimer = setTimeout(() => ($("notice").hidden = true), 2800);
  }
  function save() {
    store(s); if(!persist(s))flash("Opslag lukt niet. Houd dit venster open.");
    share();
  }
  function share() {
    const lines = report().split("\n").slice(1, 7);
    try {
      sessionStorage.setItem("bat.plek.03", JSON.stringify(lines));
    } catch {}
    if (parent !== window)
      parent.postMessage({ kind: "plek", lines }, location.origin);
  }
  function record(before) {
    if (JSON.stringify(before) !== JSON.stringify(s)) {
      undo.record(before);
      if (historyList.length > 60) {
        historyList.shift();
        flash("Oudste stap vervallen (60).");
      }
      save();
    }
  }
  const blocked =
    "Het toestel is te groot voor deze richting. Controleer de maten.";
  function shift(axis, amount) {
    const g = geometry(s),
      max = limits(g)[axis],
      old = g.body[axis];
    if (max < 0) {
      flash(blocked);
      return;
    }
    let next = Math.min(max, Math.max(0, old + amount));
    if (next === old) {
      flash("Rand bereikt");
      return;
    }
    edit({ [axis]: next });
  }
  function edit(patch) {
    let before = s;
    s = { ...s, ...patch };
    record(before);
    refresh();
  }
  function button(key, text, selected, attrs = "") {
    return (
      '<button data-do="' +
      key +
      '" ' +
      (selected == null ? "" : 'aria-pressed="' + selected + '" ') +
      attrs +
      ">" +
      text +
      "</button>"
    );
  }
  function options(vals, key) {
    return (
      '<div class="row">' +
      vals.map(([id, text], i) => button(id, text, i === key)).join("") +
      "</div>"
    );
  }
  function fields(keys) {
    return (
      '<div class="fields">' +
      keys
        .map((k) => {
          let val =
            k === "x"
              ? geometry(s).body.x
              : k === "y"
                ? geometry(s).body.y
                : s[k];
          return (
            "<label>" +
            names[k] +
            '<span><input id="n' +
            k +
            '" data-key="' +
            k +
            '" type="text" inputmode="decimal" autocomplete="off" value="' +
            (val == null ? "" : cm(val)) +
            '" placeholder="?" aria-label="' +
            names[k] +
            ' in cm"><em>cm</em></span></label>'
          );
        })
        .join("") +
      "</div>"
    );
  }
  function source(keys) {
    return keys.every((k) => s.own.includes(k))
      ? "Eigen maten"
      : keys.some((k) => s.own.includes(k))
        ? "Deels voorbeeld"
        : "Voorbeeld";
  }
  function togg(k, label) {
    return (
      '<label class="toggle"><input type="checkbox" data-toggle="' +
      k +
      '" ' +
      (s[k] ? "checked" : "") +
      ">" +
      label +
      "</label>"
    );
  }
  function escapeText(text) {
    return String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  }
  function setCapacity(value,own){
    if(energy.capacity===value&&energy.ownCap===own)return
    energy={...energy,capacity:value,ownCap:own,calc:null}
    parent.postMessage({kind:'storage',value,own},location.origin)
  }
  function applyChoice(id,confirmed=false){
    const change=changePack(id,s,energy)
    if(!change)return
    const {value,next,confirm}=change
    if(confirm&&!confirmed){
      const section=$("panel").querySelector(".packs")
      section.innerHTML='<div class="replace"><strong>'+escapeText(confirm)+'</strong>'+button("keep","Eigen maten houden")+button("use"+id,"Voorbeeld gebruiken")+'</div>'
      section.querySelector("button").focus()
      return
    }
    const before={...s}
    if(value!==energy.capacity){
      before.pair={from:energy.capacity,to:value,own:energy.ownCap}
      setCapacity(value,true)
    }
    s=next
    record(before)
    refresh()
    if(id.startsWith("set")&&$("panel").scrollTop>0){
      $("panel").scrollTop=0
      $("heightSlider").focus({preventScroll:true})
      return
    }
    const active=$("panel").querySelector('[data-do="'+id+'"]:enabled')||$("panel").querySelector('.storage button:enabled')
    active?.focus({preventScroll:true})
  }

  // Tijdens het schuiven blijft het invoerelement staan. Bewaar één stap bij loslaten.
  let heightStart=null
  function syncHeight(){
    const range=$("heightSlider")
    if(!range)return
    const h=s.b/10
    if(!heightStart){
      range.min=Math.min(30,h)
      range.max=Math.max(200,h)
    }
    range.value=h
    const text=cm(s.b)+" cm"
    $("heightNow").textContent=text
    range.setAttribute("aria-valuetext",text)
    range.style.setProperty("--part",100*(h-Number(range.min))/(Number(range.max)-Number(range.min))+"%")
    $("shorter").disabled=s.b<=1
    $("taller").disabled=s.b>=5000
  }
  function sizeBattery(mm){
    heightStart??=s
    const b=Math.max(1,Math.min(5000,mm))
    s=b===heightStart.b?heightStart:{...heightStart,b,own:[...new Set([...heightStart.own,"b"])]}
    $("nb").value=cm(b)
    visualize()
  }
  function finishHeight(){
    if(!heightStart)return
    const start=heightStart
    heightStart=null
    record(start)
    syncHeight()
    $("undo").disabled=!historyList.length
  }
  $("panel").addEventListener("input",e=>{
    if(e.target.id==="heightSlider")sizeBattery(Math.round(e.target.valueAsNumber*10))
  })
  for(const action of ["change","focusout","pointercancel","pointerup"]){
    $("panel").addEventListener(action,e=>{if(e.target.id==="heightSlider")finishHeight()})
  }
  $("panel").addEventListener("click",e=>{
    if(!["shorter","taller"].includes(e.target.id))return
    sizeBattery(s.b+(e.target.id==="taller"?50:-50))
    finishHeight()
  })
  $("panel").addEventListener("keydown",e=>{
    if(e.target.id!=="heightSlider"||!["ArrowLeft","ArrowDown","ArrowRight","ArrowUp"].includes(e.key))return
    e.preventDefault()
    const step=e.shiftKey?1:10
    sizeBattery(s.b+(["ArrowUp","ArrowRight"].includes(e.key)?step:-step))
    finishHeight()
  })
  function content() {
    const mount = options(
      [
        ["floor", "Op de vloer"],
        ["wall", "Aan de wand"],
      ],
      Number(s.wall),
    );
    if (tab === "Maten")
      return (
        (energy?.calc ? button("report", "Maten en berekening →") : "") +
        '<h2><span>Vrije ruimte</span> <small id="source">' +
        source(["w", "h", "d"]) +
        "</small></h2>" +
        fields(["w", "h", "d"]) + button("suggest","",null,"hidden") +
        mount +
        button("compare","Vergelijk met andere plekken →") +
'<p class="note">Tik op de batterij om de opslag en de maten te veranderen.</p><p>Tik op een maat om die te wijzigen. Alle maten zijn in centimeters, tot op één millimeter.</p>' +
        button("device", "Batterij aanpassen →") +
        (energy?.calc ? "" : button("report", "Bekijk je overzicht →")) +
        button("reset", "Terug naar het voorbeeld")
      );
    if (tab === "Toestel")
      return (
        heightControl(s) + choices(s,energy) + '<h2>Buitenmaten in cm <small id="source">' +
        source(["a", "b", "c"]) +
        "</small></h2>" +
        fields(["a", "b", "c"]) +
        mount +
        '<p class="note">Gebruik de maten van je eigen model. kWh geeft de opslag aan. kW geeft aan hoe snel je laadt of ontlaadt.</p>' +
        button("move", "Batterij verplaatsen →") +
        button("clear", "Extra ruimte controleren")
      );
    if (tab === "Plek")
      return (
        "<h2>Verplaats de batterij</h2>" +
        options(
          [
            ["rear", "Achterwand"],
            ["left", "Linkerwand"],
          ],
          Number(s.left),
        ) +
        '<p class="tight">Verschuif 1 cm of vul de positie in.</p><div class="row">' +
        button("minus", "← Links") +
        button("middle", "Midden") +
        button("plus", "Rechts →") +
        '</div><div class="row">' +
        button("closer", "Naar wand") +
        button("away", "Van wand") +
        "</div>" +
        (s.wall
          ? '<div class="row">' +
            button("down", "Omlaag") +
            button("up", "Omhoog") +
            "</div>"
          : "") +
        fields(["x", ...(s.wall ? ["y"] : []), "z"]) +
        "<p>Pijltjes op de batterij verplaatsen 1 cm. Met Shift is dat 1 mm.</p><p>Gemeten vanaf de gekozen wand, gezien van voren. De vrije ruimte blijft even groot. Bij de linkerwand wisselen breedte en diepte van richting.</p>" +
        button("objects", "Voeg een deur, plint of kast toe")
      );
    if (tab === "Meer")
      return (
        "<h2>Meer opties</h2>" +
        button("objects", "Deur, plint en kast →") +
        button("clear", "Vrije ruimte rond het toestel →") +
        button("power", "Stroom en kosten →") +
        button("report", "Mijn overzicht →") +
        button("reset", "Terug naar het voorbeeld")
      );
    let back = button("more", "‹ Meer opties");
    if (tab === "Obstakels")
      return (
        "<h2>Wat staat er in de weg?</h2>" +
        togg("door", "Draaiende deur") +
        (s.door
          ? fields(["r", "dh"]) +
            "<p>Scharnier rechtsvoor. De kwartcirkel toont de beweging naar binnen. Voorbeeldmaten tot je ze aanpast.</p>"
          : "") +
        togg("plinth", "Plint op de achterwand") +
        (s.plinth ? fields(["ph", "pd"]) : "") +
        togg("cab", "Kast rechtsachter") +
        (s.cab ? fields(["cw", "ch", "cd", "cx"]) : "") +
        "<p>Alle obstakels beginnen met voorbeeldmaten. De controle gaat over de batterij en de opgegeven obstakels.</p>" +
        back
      );
    if (tab === "Afstanden")
      return (
        "<h2>Ruimte rond het toestel</h2>" +
        togg("extra", "Afstanden uit mijn productblad") +
        (s.extra ? fields(sides) : "") +
        "<p>Laat onbekende afstanden leeg. Vul 0 alleen in als dat uit het productblad blijkt. De gele rand toont alleen de ingevulde extra ruimte. Je positie verandert niet automatisch.</p><p>Montage, ventilatie, bereikbaarheid en veiligheid zijn niet beoordeeld.</p>" +
        button("move", "Positie aanpassen") +
        back
      );
    if (tab === "Energie")
      return (
        "<h2>Stroom en kosten</h2>" +
        (energy?.calc
          ? "<p>" +
            (energy.changed
              ? "Invoer uit de rekenhulp, mogelijk deels voorbeeld."
              : "Voorbeeld uit de rekenhulp.") +
            "</p><dl>" +
            [
              "Met salderen",
              "Zonder batterij vanaf 2027",
              "Extra met batterij per jaar",
              "Terugverdientijd",
              "Cycli per jaar",
            ]
              .map(
                (l, i) => "<dt>" + l + "</dt><dd>" + escapeText(energy.calc[i]) + "</dd>",
              )
              .join("") +
            "</dl>"
          : "<p>Bereken eerst in de rekenhulp met je eigen opwek, verbruik en tarieven.</p>") +
        "<p>kWh is hoeveel energie je opslaat. kW is hoe snel je laadt of ontlaadt. De euro’s zijn een schatting. De berekende verschuiving is een bovengrens op basis van gemiddelde dagen. Geen gegarandeerde besparing.</p><p>De plek heeft geen invloed op de bedragen. Bij nul of negatieve extra opbrengst is er geen positieve terugverdientijd.</p>" +
        button("calc", "Naar de rekenhulp") +
        back
      );
    return (
      "<h2>Mijn overzicht</h2>" +
      button("diagram", "Bewaar met maattekening") +
      '<p style="white-space:pre-line">' +
      escapeText(report()) +
      "</p>" +
      button("download", "Bewaar als tekst") +
      back
    );
  }
  function report() {
    let g = geometry(s),
      r = summary(s, g);
    let lines = [
      ["Mijn batterijplek", trial].filter(Boolean).join(" · "),
      s.room +
        " · " +
        (s.wall ? "Wandmodel" : "Vloermodel") +
        " · " +
        (s.left ? "Linkerwand" : "Achterwand"),
    ];
    for (let [label, keys] of [
      ["Vrije ruimte", ["w", "h", "d"]],
      ["Behuizing", ["a", "b", "c"]],
    ])
      lines.push(
        label +
          " (" +
          source(keys) +
          ") " +
          keys.map((k) => cm(s[k])).join(" × ") +
          " cm",
      );
    lines.push(
      "Links, onder, achter " +
        [g.body.x, g.body.y, g.body.z].map(cm).join(" / ") +
        " cm",
      r.title,
      r.sub,
    );
    for (let [enabled, label, keys] of [
      [s.door, "Deur", ["r", "dh"]],
      [s.cab, "Kast", ["cw", "ch", "cd", "cx"]],
      [s.plinth, "Plint", ["ph", "pd"]],
      [s.extra, "Extra afstanden", sides],
    ])
      if (enabled)
        lines.push(
          label +
            " (" +
            source(keys) +
            ") " +
            keys.map((k) => names[k] + " " + cm(s[k]) + " cm").join(", "),
        );
    lines.push(
      "Onbekende afstanden " +
        (g.missing.map((k) => names[k]).join(", ") || "geen"),
      "Alleen de ingevoerde geometrie. Veiligheid en geschiktheid zijn niet beoordeeld.",
    );
    if(energy?.capacity)lines.push("Opslag in de rekenhulp " + String(energy.capacity).replace(".",",") + " kWh")
    if (!energy?.calc)
      lines.push(
        "Berekening nog niet uitgevoerd. Vul je eigen gegevens in de rekenhulp in.",
      );
    if (energy?.calc)
      lines.push(
        "Rekenhulp (mogelijk voorbeeld) · zonder batterij " +
          energy.calc[1] +
          " · extra met batterij " +
          energy.calc[2] +
          " · " +
          energy.calc[3] +
          " · schatting, geen garantie.",
      );
    return lines.join("\n");
  }
  function visualize() {
    const g = geometry(s),
      r = summary(s, g);
    const marker = document.activeElement?.dataset.edit;
    scale = draw(s, g, angle, detail, (ok) => {
      if (!ok) {
        failed = true;
        angle = "Voor";
      }
      refresh(false);
    });
    if (marker) $("labels").querySelector('[data-edit="'+marker+'"]')?.focus({preventScroll:true});
    $("result").classList.toggle("error", r.error || !!invalid);
    $("result").innerHTML = invalid
      ? "<strong>" +
        invalid +
        "</strong><span>De laatste geldige maat blijft staan.</span>"
      : "<strong>" + r.title + "</strong><span>" + r.sub + "</span>";
    const offer=$("panel").querySelector('[data-do=suggest]')
    if(offer){
      const step=invalid||drag||!r.error?null:suggest(s)
      offer.hidden=!step
      offer.textContent=step?.text||""
    }
    $("badge").textContent =
      [failed && "2D", trial, source(["a","b","c"])].filter(Boolean).join(" · ");
    $("undo").disabled = !historyList.length && !focusStart;
    $("hit").classList.toggle("chosen", tab === "Plek");
    $("hit").setAttribute(
      "aria-label",
      (s.wall ? "Wandmodel" : "Vloermodel") +
        " " +
        [s.a, s.b, s.c].map(cm).join(" bij ") +
        " centimeter. Tik voor opslag en maten. Sleep om te verplaatsen.",
    );
    $("fold").setAttribute(
      "aria-label",
      fold ? "Open instellingen" : "Sluit instellingen",
    );
    if (s.left && r.error && !invalid) {
      $("result").dataset.direction = "Linkerwand";
      $("result").insertAdjacentHTML(
        "beforeend",
        "<small>De diepte loopt nu langs de linkerwand.</small>",
      );
    } else delete $("result").dataset.direction;
    syncHeight()
    if(tab==="Toestel"&&s.own.some(k=>["a","b","c"].includes(k)))
      $("panel").querySelectorAll(".samples button").forEach(el=>el.setAttribute("aria-pressed","false"))
    if ($("source"))
      $("source").textContent = source(
        tab === "Maten" ? ["w", "h", "d"] : ["a", "b", "c"],
      );
  }
  function refresh(panel = true) {
    $("app").dataset.tab = tab;
    $("app").classList.toggle("fold", fold);
    $("fold").textContent = fold ? "Open" : "Sluit";
    $("fold").setAttribute("aria-expanded", !fold);
    $("tabs").innerHTML = ["Maten", "Toestel", "Plek", "Meer"]
      .map((t) =>
        button(
          t,
          t === "Plek" ? "Positie" : t === "Toestel" ? "Batterij" : t,
          tab === t ||
            (t === "Meer" && !["Maten", "Toestel", "Plek"].includes(tab)),
        ),
      )
      .join("");
    $("angles").innerHTML =
      ["3D", "Voor", "Zij", "Boven"]
        .map((t) =>
          button(
            t,
            t,
            angle === t,
            t === "3D" && failed ? 'disabled title="3D niet beschikbaar"' : "",
          ),
        )
        .join("") + button("detail", detail ? "Geheel" : "Dichterbij", detail);
    $("panel").hidden = fold;
    if (panel) {
      let scroll = $("panel").scrollTop;
      $("panel").innerHTML = content();
      $("panel").scrollTop = scroll;
    }
    visualize();
  }
  function choose(t) {
    tab = t;
    fold = false;
    refresh();
    $("panel").scrollTop = 0;
  }
  function restore() {
    $("notice").hidden = true;
    if (historyList.length) {
      s = undo.step(s);
      if(s.pair){
        if(energy?.capacity===s.pair.to)setCapacity(s.pair.from,s.pair.own)
        delete s.pair
      }
      save();
      detail = false;
      invalid = "";
      refresh();
    }
  }
  $("undo").onclick = restore;
  function back(action = "back") {
    if (parent !== window) parent.postMessage(action, location.origin);
    else location.href = "/thuisbatterij-berekenen/";
  }
  $("back").onclick = () => back();
  let gripY;
  $("grip").onpointerdown = (e) => {
    gripY = e.clientY;
    $("grip").setPointerCapture(e.pointerId);
  };
  $("grip").onpointerup = (e) => {
    if (Math.abs(e.clientY - gripY) > 8) fold = e.clientY > gripY;
    else fold = !fold;
    refresh();
  };
  $("fold").onclick = () => {
    fold = !fold;
    refresh();
  };
  addEventListener("keydown", (e) => {
    // Only wrap the modal planner. Standalone pages keep normal browser navigation.
    if (e.key === "Tab" && window.frameElement?.closest("dialog[open]") && !e.ctrlKey && !e.altKey && !e.metaKey) {
      const first = $("back");
      const last = [...$("app").querySelectorAll("button:enabled,input:enabled")].reverse()
        .find(el => el.tabIndex >= 0 && el.getClientRects().length);
      if (e.target === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    }
    if (e.key === "Escape") {
      e.preventDefault();
      if (detail) {
        detail = false;
        refresh(false);
      } else back();
    }
    if (
      (e.ctrlKey || e.metaKey) &&
      !e.shiftKey &&
      !e.altKey &&
      e.key.toLowerCase() === "z"
    ) {
      e.preventDefault();
      const sliderFocus=e.target.id==="heightSlider"
      finishHeight()
      const field = e.target.dataset.key && e.target.id;
      // Undo an uncommitted draft locally. A confirmed edit belongs to the project history.
      if (field && dirty && focusStart) {
        clearTimeout(timer);
        dirty = false;
        s = focusStart;
        invalid = "";
        focusStart = null;
        refresh();
      } else restore();
      if(sliderFocus)$("heightSlider")?.focus({preventScroll:true});
      if (field) {
        const next = $(field) || $("panel").querySelector("input,button");
        next?.focus({ preventScroll: true });
        next?.select?.();
        next?.scrollIntoView({ block: "nearest" });
      }
      return;
    }
    if (e.key === "Enter" && e.target.dataset.key) {
      e.preventDefault();
      commit(e.target);
      e.target.select();
      focusStart = s;
    }
  });
  document.addEventListener("click", (e) => {
    const target = e.target.closest("button");
    if (!target) return;
    let key = target.dataset.edit,
      id = target.dataset.do;
    if (key) {
      choose("abc".includes(key) ? "Toestel" : "Maten");
      $("n" + key).focus();
      $("n" + key).select();
      return;
    }
    if (!id) return;
    if(id==='keep'){choose('Toestel');$("panel").querySelector('button').focus();return}
    if(id==='less'||id==='moreCap'||/^set[0-2]$/.test(id)){applyChoice(id);return}
    if(/^useset[0-2]$/.test(id)){applyChoice(id.slice(3),true);return}
    const g = geometry(s);
    if (["Maten", "Toestel", "Plek", "Meer"].includes(id)) choose(id);
    else if (["3D", "Voor", "Zij", "Boven"].includes(id)) {
      angle = id;
      detail = false;
      refresh(false);
    } else if(id==="suggest"){
      const step=suggest(s)
      if(!invalid&&step&&target.textContent===step.text){
        edit(step.patch)
        $("undo").focus({preventScroll:true})
        return
      }
    } else if (id === "detail") {
      detail = !detail;
      refresh(false);
    } else if (id === "floor" || id === "wall")
      edit({ wall: id === "wall", y: null });
    else if (id === "rear" || id === "left")
      edit({ left: id === "left", x: null, z: 0 });
    else if (id==="compare") back("compare");
    else if (id === "middle") edit({ x: null });
    else if (["minus", "plus", "closer", "away", "up", "down"].includes(id)) {
      let [axis, amount] = {
        minus: ["x", -10],
        plus: ["x", 10],
        closer: ["z", -10],
        away: ["z", 10],
        up: ["y", 10],
        down: ["y", -10],
      }[id];
      shift(axis, amount);
    } else if (id === "reset") {
      detail = false;
      angle = failed ? "Voor" : "3D";
      tab = "Maten";
      edit(preset(room));
    } else if (id === "calc") back("calc");
    else if (id === "download" || id === "diagram") {
      if (!e.isTrusted) return;
      const lines = report(), snapshot = s;
      const info = $("saveInfo") || document.createElement("div");
      info.id = "saveInfo";
      info.setAttribute("role","status");
      target.after(info);
      const note = (text) => {
        info.textContent = text;
        info.scrollIntoView({block:"nearest"});
      };
      note("Bestand voorbereiden…");
      import("/thuisbatterij-berekenen/tb0201a/export.js")
        .then(({ diagram, textFile }) => {
          if (!target.isConnected || document.hidden) throw new Error("Pagina niet actief");
          if (id === "download") textFile(lines);
          else diagram(snapshot, lines);
          note("Kijk bij Downloads in je browser.");
        })
        .catch(() => note("Download niet gestart. Probeer opnieuw."));
    } else
      choose(
        {
          device: "Toestel",
          move: "Plek",
          objects: "Obstakels",
          more: "Meer",
          clear: "Afstanden",
          power: "Energie",
          report: "Overzicht",
        }[id],
      );
    if (e.detail === 0) {
      const dest =
        document.querySelector('[data-do="' + id + '"]') ||
        $("panel").querySelector("button,input");
      dest?.focus({ preventScroll: true });
      dest?.scrollIntoView({ block: "nearest" });
    }
  });
  $("panel").addEventListener("change", (e) => {
    let k = e.target.dataset.toggle;
    if (!k) return;
    let pos = $("panel").scrollTop;
    if (k !== "extra") {
      if (angle !== "3D") angle = k === "plinth" ? "Zij" : "Boven";
      detail = false;
    }
    edit({ [k]: e.target.checked });
    $("panel").scrollTop = pos;
    $("panel")
      .querySelector('[data-toggle="' + k + '"]')
      .focus({ preventScroll: true });
  });
  $("panel").addEventListener("focusin", (e) => {
    if (e.target.dataset.key) {
      focusStart = s;
      e.target.select();
      requestAnimationFrame(() =>
        e.target.scrollIntoView({ block: "nearest" }),
      );
    }
  });
  function apply(field) {
    clearTimeout(timer);
    let k = field.dataset.key,
      value = parse(k, field.value);
    invalid =
      value === undefined
        ? "Vul " +
          (optional.includes(k) ? "0" : "0,1") +
          " t/m 500 cm in (één decimaal)."
        : "";
    field.setAttribute("aria-invalid", !!invalid);
    if (!invalid) {
      s = { ...s, [k]: value, own: [...new Set([...s.own, k])] };
    }
    visualize();
  }
  let dirty = false;
  function commit(field) {
    clearTimeout(timer);
    if (!dirty || !field.dataset.key || !focusStart) return;
    apply(field);
    if (invalid) {
      s = focusStart;
      field.value = cm(s[field.dataset.key]).replace("?", "");
      invalid = "";
      field.setAttribute("aria-invalid", "false");
    }
    record(focusStart);
    focusStart = null;
    dirty = false;
    visualize();
  }
  $("panel").addEventListener("input", (e) => {
    const field = e.target;
    if (!field.dataset.key) return;
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(() => apply(field), 900);
  });
  $("panel").addEventListener("focusout", (e) => {
    commit(e.target);
    focusStart = null;
  });
  function abortDrag() {
    if (drag) {
      s = drag.start;
      drag = null;
      visualize();
    }
  }
  pinch(
    $("view"),
    () => true,
    (phase, factor) => {
      abortDrag();
      if (phase === "end" && Math.abs(factor - 1) > 0.15) {
        detail = factor > 1;
        refresh(false);
      }
    },
  );
  $("view").addEventListener("pointercancel", abortDrag, true);
  addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isPrimary && e.pointerType === "touch") abortDrag();
    },
    true,
  );
  addEventListener("blur", abortDrag);
  $("hit").addEventListener("pointerdown", (e) => {
    if (!scale || !e.isPrimary || e.button !== 0) return;
    $("notice").hidden = true;
    const g = geometry(s);
    drag = {
      start: s,
      x: e.clientX,
      y: e.clientY,
      q: g.body,
      limits: limits(g),
      scale,
      id: e.pointerId,
    };
    $("hit").setPointerCapture(e.pointerId);
  });
  $("hit").addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    // Each axis starts at the edge of the tap tolerance, independent of available space.
    const delta = (v) => Math.sign(v) * Math.max(0, Math.abs(v) - 5);
    const dx = delta(e.clientX - drag.x),
      dy = delta(e.clientY - drag.y);
    if (!dx && !dy && !drag.moved) return;
    drag.moved = true;
    s = dragPosition(drag, dx, dy, angle, s.wall);
    visualize();
  });
  $("hit").onpointerup = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    if (d.moved) record(d.start);
    if (d.blocked) flash(blocked);
    choose(d.moved ? "Plek" : "Toestel");
    if (
      d.moved &&
      Object.keys(d.limits).some(
        (k) => d.start[k] !== s[k] && (s[k] === 0 || s[k] === d.limits[k]),
      )
    )
      flash("Rand bereikt");
  };
  $("hit").onclick = (e) => {
    if (!e.detail) choose("Toestel");
  };
  $("hit").onkeydown = (e) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    let horiz = ["ArrowLeft", "ArrowRight"].includes(e.key);
    let axis = horiz
      ? angle === "Zij"
        ? "z"
        : "x"
      : angle === "Boven" || !s.wall
        ? "z"
        : "y";
    let sign = horiz
      ? e.key === "ArrowRight"
        ? 1
        : -1
      : (e.key === "ArrowUp" ? 1 : -1) * (axis === "z" ? -1 : 1);
    if (tab !== "Plek") choose("Plek");
    shift(axis, sign * (e.shiftKey ? 1 : 10));
  };
  addEventListener("message", (e) => {
    if (
      e.source === parent &&
      e.origin === location.origin &&
      e.data?.kind === "energy"
    ) {
      const first=!energy?.capacity
      energy = e.data
      if(first&&tab==="Toestel")refresh()
      if (["Energie", "Overzicht", "Maten"].includes(tab)) refresh();
    }
  });
  function size() {
    let h = visualViewport?.height || innerHeight,
      w = visualViewport?.width || innerWidth,
      x = visualViewport?.offsetLeft || 0,
      y = visualViewport?.offsetTop || 0;
    if (window.frameElement)
      try {
        const b = frameElement.getBoundingClientRect(),
          v = parent.visualViewport;
        let l = Math.max(x, v.offsetLeft - b.left),
          t = Math.max(y, v.offsetTop - b.top);
        w = Math.min(w + x, v.offsetLeft + v.width - b.left) - l;
        h = Math.min(h + y, v.offsetTop + v.height - b.top) - t;
        x = l;
        y = t;
      } catch {}
    if (w < 1 || h < 1) return;
    Object.assign($("app").style, {
      height: h + "px",
      width: w + "px",
      left: x + "px",
      top: y + "px",
    });
    const wasLarge = $("app").classList.contains("large");
    $("app").classList.toggle(
      "large",
      parseFloat(getComputedStyle(document.documentElement).fontSize) > 20,
    );
    $("app").classList.toggle("wide", w >= 850 || (w >= 600 && w > h * 1.35));
    $("app").classList.toggle("low", h < 530);
    $("app").classList.toggle("compact", w <= 430 && h < 730);
    $("app").classList.toggle("short", h < 610 && w <= 430);
    if ((h < 530 && document.activeElement?.dataset.key) ||
        wasLarge !== $("app").classList.contains("large"))
      requestAnimationFrame(() => {
        const active = document.activeElement;
        if ($("app").contains(active)) active.scrollIntoView({block:"nearest",inline:"nearest"});
      });
    if (h >= 530 && !$("app").classList.contains("large"))
      $("app").scrollTop = 0;
    $("app").style.setProperty("--half", Math.ceil(h * 0.51) + "px");
  }
  for (let t of [
    window,
    visualViewport,
    ...(window.frameElement ? [parent, parent.visualViewport] : []),
  ])
    for (let n of ["resize", "scroll", "pageshow", "focus"])
      t?.addEventListener(n, size);
  document.addEventListener("visibilitychange", size);
  // A rem changes with text zoom even when no window resize event is fired.
  new ResizeObserver(size).observe($("textSize"));
  new ResizeObserver(visualize).observe($("view"));
  size();
  refresh();
  if (parent !== window) parent.postMessage("ready", location.origin);
  persist(s);share();
}
