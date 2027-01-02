import { txt, lang, kindName } from "./language.js";
                                           
                       
             
                     
 
                                                                              
export function catalog(...tools                ) {
  const entries = new Map(tools.map((t) => [t.id, t]));
  if (!tools.length || entries.size !== tools.length)
    throw Error(txt.registration);
  return (id               ) => entries.get(id ?? "") ?? tools[0];
}
export class History    {
  past      = [];
  future      = [];
  group = "";
  record(value   , group = "") {
    if (!group || group !== this.group) {
      this.past.push(value);
      if (this.past.length > 80) this.past.shift();
    }
    this.group = group;
    this.future = [];
  }
  step(value   , redo = false) {
    const a = redo ? this.future : this.past,
      b = redo ? this.past : this.future;
    if (!a.length) return value;
    this.group = "";
    b.push(value);
    return a.pop() ;
  }
}
export function recovery   (
  id        ,
  encode                      ,
  decode                      ,
  cache                                       ,
) {
  const key = "KRT:laatste:" + id;
  return {
    read(fallback   ) {
      try {
        const data = (cache ?? localStorage).getItem(key);
        return data ? decode(data) : fallback;
      } catch {
        return fallback;
      }
    },
    write(value   ) {
      try {
        (cache ?? localStorage).setItem(key, encode(value));
        return true;
      } catch {
        return false;
      }
    },
  };
}
export function filename(name        , ext        ) {
  return (
    (name.trim().replace(/[^\p{L}\p{N} _-]/gu, "_") || "Project") +
    "-" +
    new Date().toLocaleDateString("sv-SE") +
    "." +
    ext
  );
}
export function delimited(rows            ) {
  return rows
    .map((row) =>
      row.map((field) => '"' + field.replaceAll('"', '""') + '"').join(";"),
    )
    .join("\r\n");
}
