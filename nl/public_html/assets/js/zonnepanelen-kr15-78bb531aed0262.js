window.addEventListener("DOMContentLoaded", () => {
  const $ = (s) => document.querySelector(s),
    id = (k) => document.getElementById(k);
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  function fold(title, ...items) {
    const el = make("details", "zon-fold");
    items[0].before(el);
    el.append(make("summary", "", title), ...items);
    return el;
  }
  const bar = id("rekenstand"),
    form = $(".igx-form"),
    output = id("resultPanel"),
    intro = id("zonIntro"),
    advanced = id("uitgebreideInstellingen"),
    warning = id("zonGewijzigd");
  $(".zon-links").prepend(bar);
  const mode = $(".rs-switch button:last-child");
  mode.textContent = "Geavanceerd · tarieven";
  const rates = make("a", "zon-rates", "Naar tarieven ↓");
  rates.href = "#uitgebreideInstellingen";
  bar.append(rates);
  rates.addEventListener("click", () => (advanced.open = true));
  const area = id("oppervlak").closest(".field"),
    usage = id("verbruik").closest(".field");
  const pair = make("div", "field-grid");
  area.before(pair);
  pair.append(area, usage);
  const help = $(".igx-form #verbruiksprofiel").parentNode.querySelector(
    ".field-help",
  );
  id("modusUitleg").append(help);
  const basic = $(".rs-help");
  // Keep custom profile warnings intact.
  function shorten() {
    if (
      basic.textContent ===
      "Snel rekenen met de standaardwaarden van de calculator."
    )
      basic.textContent = "Met standaardtarieven en panelen van 370 Wp.";
  }
  shorten();
  new MutationObserver(shorten).observe(basic, { childList: true });
  advanced.before(id("modusUitleg"));
  // Keep site fields, IDs and handlers. Only group less common assumptions.
  const grid = advanced.querySelector(".assumption-grid");
  const fields = [...grid.children];
  function group(label, rows) {
    const inner = make("div", "assumption-grid");
    grid.after(inner);
    inner.append(...rows);
    return fold(label, inner);
  }
  group("Paneelmaten, kosten en looptijd", fields.slice(7));
  group("Eigen verbruik en opbrengst", fields.slice(4, 7));
  const tips = [...grid.querySelectorAll(".field-help")];
  if (tips.length) {
    const text = make("div", "zon-tips");
    grid.after(text);
    tips.forEach((t) => {
      t.prepend(
        make(
          "strong",
          "",
          t.closest(".field").querySelector("label").textContent + " · ",
        ),
      );
      text.append(t);
    });
    fold("Uitleg bij de tarieven", text);
  }
  grid.before(
    advanced.querySelector(".check-row"),
    id("exactOrientatieVelden"),
  );
  const data = id("financialDataGroup");
  const hasArea = () => id("oppervlak").value !== "";
  const hint = () => {
    id("dakUitleg").textContent = hasArea()
      ? "We tekenen één dakvlak met afgeleide maten. Je kunt ze aanpassen."
      : "Vul m² in voor je eigen dakvlak. Zonder m² zie je een voorbeeld.";
  };
  id("oppervlak").addEventListener("input", hint);
  window.addEventListener("pageshow", hint);
  hint();
  const row = (k) => id(k).closest(".result-row");
  const after = make("div", "zon-kern");
  const title = row("adviesPanelen").querySelector("span");
  const keys = [
    "adviesPanelen",
    "maxPanelen",
    "besparing2027",
    "tvt2027",
    "opbrengst2027",
    "kosten2027",
  ];
  after.append(...keys.map(row));
  id("planStart").before(
    after,
    make(
      "p",
      "zon-redenen",
      "Het advies weegt kosten en besparing af. Het maximum kijkt alleen naar m². Bekijk in 3D wat past met dakranden, tussenruimte en obstakels.",
    ),
  );
  const reasons = $(".zon-redenen"),
    normal = reasons.textContent;
  const details27 = make("div", "zon-rijen"),
    details26 = make("div", "zon-rijen");
  for (const el of [...data.querySelectorAll(".result-row")]) {
    const y = el.querySelector("strong").id.endsWith("2026");
    (y ? details26 : details27).append(el);
  }
  const explanation = make("div", "zon-notes");
  explanation.append(
    id("adviesUitleg"),
    id("oppervlakWarning"),
    id("dakGeometrieUitleg"),
    id("gebruikteAannames"),
    id("zonResultaatInfo"),
  );
  data.replaceChildren(details27, details26, explanation);
  fold("Alle cijfers 2027+ · zonder salderen", details27);
  fold("Vergelijk met 2026 · met salderen", details26);
  fold("Zo rekenen we met je gegevens", explanation);
  const actions = make("div", "zon-acties");
  const list =
    output.querySelector(".project-result-link") ||
    make("a", "project-result-link");
  list.textContent = "Mijn materiaallijst openen";
  list.href = "/mijn-klussen/";
  actions.append(output.querySelector(".secondary"), list);
  output.append(
    actions,
    make(
      "small",
      "zon-lijst",
      "Opent je bestaande lijst. Vul bij \"Nieuw materiaal\" je panelen in en kies \"Item toevoegen\".",
    ),
  );
  const comp = id("vergelijkResultaat");
  const changed = make(
    "p",
    "zon-veranderd",
    "Je gegevens zijn gewijzigd. Vergelijk de opties opnieuw.",
  );
  changed.hidden = true;
  changed.setAttribute("role", "status");
  $(".solar-compare-actions").before(changed);
  const invalidate = (e) => {
    if (form.contains(e.target)) {
      if (laatsteBerekening) {
        laatsteBerekening = null;
        output.style.display = "none";
        warning.hidden = false;
        intro.hidden = false;
      }
    } else if (!id("vergelijkForm").contains(e.target)) return;
    if (!comp.hidden) {
      comp.hidden = true;
      changed.hidden = false;
      window.dispatchEvent(
        new CustomEvent("klusrekentools:calculator-result", {
          detail: {
            calculatorId: "zonnepanelen",
            leads: [],
            preferredLeadType: "zonnepanelen",
          },
        }),
      );
    }
  };
  for (const ev of ["input", "change"])
    document.addEventListener(ev, invalidate);
  id("vergelijkForm").addEventListener("submit", () => (changed.hidden = true));
  document.addEventListener("zonberekend", () => {
    warning.hidden = true;
    intro.hidden = true;
    reasons.textContent = laatsteBerekening.invoer.gebruikOfferte
      ? "We rekenen met je offerte. Het maximum kijkt alleen naar m². Controleer in 3D of dit aantal past met dakranden, tussenruimte en obstakels."
      : normal;
    title.textContent = laatsteBerekening.invoer.gebruikOfferte
      ? "Je offerte"
      : "Modeladvies";
    const exact =
      id("modusOfferte").checked && id("exactOrientatieAan").checked;
    const az = exact
      ? id("exactOrientatie").value + "° t.o.v. zuid"
      : id("orientatie").selectedOptions[0].textContent;
    id("zonBasis").textContent = [
      id("oppervlak").value.replace(".", ",") + " m²",
      az,
      id("hellingshoek").value.replace(".", ",") + "°",
      "zonder salderen",
    ].join(" · ");
  });
  // Let owners jump directly to their existing installation, also via a deep link.
  const compare = id("vergelijk-2027"),
    price = id("prijstabel"),
    offer = id("offerte-aanvraag");
  const owner = fold("Al panelen? Vergelijk je opties vanaf 2027", compare);
  const prices = fold("Prijstabel · richtprijzen december 2026", price);
  const more = make("div", "zon-meer");
  offer.before(more);
  more.append(owner, prices);
  const links = make("div", "zon-snel");
  links.innerHTML =
    '<a href="#prijstabel">Prijzen uit 2026</a><a href="#faq-title">Veelgestelde vragen</a>';
  intro.append(links);
  const info = make("section", "zon-info");
  offer.after(info);
  info.append(make("h2", "", "Uitleg en veelgestelde vragen"));
  for (const [selector, text] of [
    ['[aria-labelledby="methode-title"]', "Opbrengst en ligging"],
    ['[aria-labelledby="kosten-title"]', "Besparing en kosten"],
    ['[aria-labelledby="praktijk-title"]', "Praktijkvoorbeelden"],
    [".igx-sources", "Bronnen en actualiteit"],
  ]) {
    const section = $(selector);
    if (selector === ".igx-sources") section.append($(".calc-source"));
    info.append(fold(text, section));
  }
  const faq = $(".igx-faq-section");
  const apps = fold(
    "Apps voor klussen en meten",
    $(".kit-pair"),
    $(".app-download-strip"),
  );
  info.after(apps);
  apps.classList.add("zon-apps");
  info.append(fold("Alle veelgestelde vragen", faq));
  fold(
    "Uitleg over de vergelijking en dakrichting",
    $(".solar-compare-explain"),
  );
  const basis = make("p", "zon-samenvatting");
  id("vergelijk-2027-title").textContent =
    "Houden, uitbreiden of een batterij?";
  const head = $(".solar-compare-head");
  head.querySelector(".solar-compare-eyebrow").remove();
  head.querySelector("p").textContent =
    "Vergelijk je huidige panelen met extra panelen of een thuisbatterij, zonder salderen. Je hoeft geen dakoppervlak in te vullen.";
  $(".solar-compare-explain").prepend($(".solar-compare-basis"));
  fold("Aannames van deze vergelijking", $(".solar-compare-assumptions"));
  $(".solar-compare-head").after(basis);
  function shared() {
    const verbruik = id("verbruik").value;
    basis.textContent =
      "We gebruiken " +
      (verbruik
        ? verbruik.replace(".", ",") + " kWh per jaar"
        : "je jaarverbruik") +
      ", dakrichting, helling, profiel en tarieven. ";
    const a = make("a", "", "Rekenbasis aanpassen");
    a.href = "#rekenstand";
    basis.append(a);
  }
  shared();
  form.addEventListener("input", shared);
  form.addEventListener("change", shared);
  function jump(hash) {
    const dest = id(hash.slice(1));
    if (!dest) return;
    const wrap = dest.closest("details.zon-fold");
    if (!wrap) return;
    wrap.open = true;
    wrap.firstElementChild.focus({ preventScroll: true });
    wrap.scrollIntoView({ block: "start" });
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a) jump(a.hash);
  });
  window.addEventListener("hashchange", () => jump(location.hash));
  jump(location.hash);
});
