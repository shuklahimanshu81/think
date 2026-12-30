// Everyone who has used the site, with their saved writing.
export async function report(store) {
  const people = new Map();
  const person = (id) => {
    if (!people.has(id))
      people.set(id, {
        id,
        name: "",
        firstSeen: "",
        wrote: false,
        voice: false,
        finished: false,
        entries: [],
      });
    return people.get(id);
  };
  for (const activity of ["open", "wrote", "voice", "finished"]) {
    const { blobs } = await store.list({ prefix: activity + "/" });
    for (const { key } of blobs) {
      const p = person(key.slice(activity.length + 1));
      if (activity !== "open") p[activity] = true;
      else {
        const seen = await store.get(key);
        // Visits recorded before this dashboard existed hold "1", not a date.
        p.firstSeen = seen === "1" ? "" : seen;
      }
    }
  }
  const { blobs } = await store.list({ prefix: "writing/" });
  for (const { key } of blobs) {
    const entry = await store.get(key, { type: "json" });
    if (!entry) continue;
    const p = person(entry.browser || "unknown");
    if (entry.name) p.name = entry.name;
    let content;
    try {
      content = JSON.parse(entry.content);
    } catch {
      continue;
    }
    p.entries.push({ updated: entry.updated, ...content });
  }
  return { people: [...people.values()] };
}
