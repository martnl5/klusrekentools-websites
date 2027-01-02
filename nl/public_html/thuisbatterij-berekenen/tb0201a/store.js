export function localProject                            (
  dbName        ,
  serialize                  ,
  action                                     ,
  c   ,
)                                         {
  return new Promise((ok, fail) => {
    const req = indexedDB.open(dbName, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("projects");
    req.onerror = () => fail(req.error);
    req.onsuccess = () => {
      const db = req.result,
        t = db.transaction(
          "projects",
          action === "save" || action === "delete" ? "readwrite" : "readonly",
        );
      const s = t.objectStore("projects"),
        job =
          action === "save"
            ? s.put(serialize(c), c.name)
            : action === "list"
              ? s.getAll()
              : action === "delete"
                ? s.delete(c.name)
                : s.get(c.name);
      t.oncomplete = () => {
        db.close();
        ok(job.result);
      };
      t.onabort = () => {
        db.close();
        fail(t.error);
      };
    };
  });
}
export function download(url        , name        ) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
}

                           
                               
                                               
  
export const browserStorage              = { project: localProject };

// A page preference, independent of the selected project and its format.
export function preferredLanguage() {
  if (typeof location === "undefined") return "nl";
  const code = new URLSearchParams(location.search).get("lang");
  const explicit = code === "nl" || code === "en";
  try {
    if (explicit) localStorage.setItem("KRT:language", code);
    return explicit ? code : localStorage.getItem("KRT:language");
  } catch {
    return explicit ? code : "nl";
  }
}
