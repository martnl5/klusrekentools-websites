export const names = {
    l: "Lengte",
    b: "Breedte",
    h: "Hoogte",
    roomType: "Type ruimte",
    load: "Isolatie",
    sun: "Zon",
    people: "Personen",
    extra: "Extra warmte",
    seer: "SEER",
    hours: "Uren per jaar",
    price: "Stroomprijs",
};
export const options = {
    roomType: { 1: "Woon-/slaapkamer", 1.1: "Keuken", 1.15: "Zolder/serre" },
    load: { 30: "Goed", 40: "Gemiddeld", 50: "Matig" },
    sun: { 1: "Weinig", 1.1: "Normaal", 1.2: "Veel" },
};
export const wallNames = [
    "Achter",
    "Rechts",
    "Nis achter",
    "Nis links",
    "Voor",
    "Links",
];
export const decor = ["Slaapkamer", "Woonkamer", "Leeg"];
export const items = ["Bed", "Bank", "Kast", "Tafeltje met lamp"];
export const num = (n, d = 3) => n.toLocaleString("nl-NL", { maximumFractionDigits: d });
export const meters = (mm) => num(mm / 1000) + " m";
export const warning = "Schets met voorbeeldmaten. Laat maten en vrije ruimte controleren. Geen installatieadvies of voorspelling van temperatuur, tocht, geluid of bereik.";
export const errors = {
    nonNegative: "Gebruik een positief getal of nul.",
    precision: (n) => "Maximaal " + n + " decimalen.",
    invalid: "Dit bestand is beschadigd of bevat ongeldige maten.",
    size: "Bestand te groot (maximaal 64 kB).",
    syntax: "Onleesbaar JSON-bestand. Je ontwerp blijft staan.",
    format: "Geen Klusrekentools-aircoplan.",
    version: "Onbekende bestandsversie. Je ontwerp blijft staan.",
    save: "Opslaan mislukt",
    integer: "Gebruik een heel getal.",
    select: "Kies een optie.",
    dimension: "Voor deze schets is 0,5 tot 30 m mogelijk.",
    seer: "Vul een SEER boven 0 t/m 100 in.",
    maximum: "Gebruik maximaal 100.000.",
    Maximaal: "Maximaal ",
};
const hole = (door) => (door ? "Deur" : "Raam");
export const msg = {
    short: "Wand te kort. Kies een langere wand of pas de voorbeeldmaten aan.",
    edge: "Te dicht bij de hoek. Schuif naar het midden.",
    high: "Te weinig ruimte boven. Verlaag de unit of pas de hoogte aan.",
    opening: (d, wall) => hole(d) +
        " op de wand " +
        wallNames[wall] +
        " in de weg. Schuif de unit op of kies een andere plek.",
    outside: "Unit past niet binnen de kamer. Kies een andere wand.",
    item: (kind) => items[kind] + " in de weg. Verplaats het meubel of de unit.",
    badHole: (d, i) => hole(d) + " " + (i + 1) + " past niet. Wijzig de wand of maat.",
    badItem: (kind, i) => items[kind] + " " + (i + 1) + " past niet. Wijzig de plek of maat.",
};
