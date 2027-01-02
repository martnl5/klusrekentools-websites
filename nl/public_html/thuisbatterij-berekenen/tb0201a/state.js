import {room} from "/thuisbatterij-berekenen/tb0201a/rooms.js";
import { recovery, History } from "./workspace.js";
import { initial, parse, cm } from "./geometry.js";
// Short codes are the unchanged KR1 geometry and input contract. Only named data crosses the storage boundary.
export const keys = {
  w: "vrijeBreedte",
  h: "vrijeHoogte",
  d: "vrijeDiepte",
  a: "toestelBreedte",
  b: "toestelHoogte",
  c: "toestelDiepte",
  left: "linkerwand",
  wall: "wandmodel",
  room: "ruimte",
  x: "vanLinks",
  y: "vanVloer",
  z: "vanWand",
  plinth: "plint",
  ph: "plintHoogte",
  pd: "plintDikte",
  cab: "kast",
  cw: "kastBreedte",
  ch: "kastHoogte",
  cd: "kastDiepte",
  cx: "kastVanRechts",
  door: "deur",
  r: "deurBreedte",
  dh: "deurHoogte",
  extra: "extraAfstanden",
  L: "vrijLinks",
  R: "vrijRechts",
  B: "vrijOnder",
  T: "vrijBoven",
  K: "vrijAchter",
  F: "vrijVoor",
  own: "eigenMaten",
};
const codes = Object.fromEntries(Object.entries(keys).map(([k, v]) => [v, k]));
const pack = (s) =>
  Object.fromEntries(
    Object.entries(keys).map(([k, name]) => [
      name,
      k === "own" ? s.own.map((j) => keys[j]) : s[k],
    ]),
  );
function unpack(record, legacy = false) {
  const model = structuredClone(initial);
  for (const [k, name] of Object.entries(keys)) {
    let v = record[legacy ? k : name];
    if (k === "own" && Array.isArray(v))
      model.own = v
        .map((n) => (legacy ? n : codes[n]))
        .filter((n) => Object.hasOwn(keys, n));
    else if (k === "room") {
      if (["Bijkeuken","Garage", "Berging", "Technische ruimte"].includes(v))
        model.room = v;
    } else if (typeof initial[k] === "boolean") {
      if (typeof v === "boolean") model[k] = v;
    } else if (Number.isInteger(v) && v === parse(k, cm(v))) model[k] = v;
  }
  const pair=record.paar
  if(pair&&[pair.from,pair.to].every(v=>Number.isInteger(v*10)&&v>=.5&&v<=20)&&typeof pair.own==='boolean')model.pair=pair
  return model;
}
export function session() {
  const port = {
    getItem: (k) => sessionStorage.getItem(k),
    setItem: (k, v) => sessionStorage.setItem(k, v),
  };
  const store = recovery("eenvoud01."+room, JSON.stringify, JSON.parse, port);
  const undo = new History();
  let model = structuredClone(initial);
  try {
    const saved = store.read(null);
    if (saved?.schema === 2) {
      model = unpack(saved.ontwerp);
      undo.past = saved.herstel.map((v) => unpack(v)).slice(-60);
    } else {
      const old = JSON.parse(port.getItem("bat.01"));
      if (old?.s) {
        model = unpack(old.s, true);
        undo.past = old.historyList.slice(-60).map((v) => unpack(v, true));
      }
    }
  } catch {}
  const save = (value) =>
    store.write({
      schema: 2,
      eenheid: "mm",
      ontwerp: pack(value),
      herstel: undo.past.map(v=>v.pair?{...pack(v),paar:v.pair}:pack(v)),
    });
  save(model);
  return { model, undo, save };
}
