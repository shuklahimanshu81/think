// The subset of the D1 interface that worker/index.js uses, stored in Netlify Blobs.
// A query the Worker adds later must be added here too; unknown SQL throws.
const flags = ["wrote", "voice", "finished"];

export function blobDB(store) {
  // One blob per browser per activity, so concurrent events cannot overwrite each other.
  async function count(prefix) {
    return (await store.list({ prefix })).blobs.length;
  }

  async function query(sql, args) {
    if (sql.startsWith("SELECT count(*) opened")) {
      const [opened, wrote, voice, finished] = await Promise.all(
        ["open/", ...flags.map((f) => f + "/")].map(count),
      );
      return { opened, wrote, voice, finished };
    }
    if (sql.startsWith("INSERT INTO visits")) {
      const [browser, ...values] = args;
      const keys = ["open", ...flags.filter((_, i) => values[i])];
      await Promise.all(keys.map((k) => store.set(k + "/" + browser, "1")));
      return;
    }
    if (sql.startsWith("INSERT INTO writing")) {
      const [id, content, updated] = args;
      const key = "writing/" + id;
      // Conditional write: an older draft must never replace a newer one.
      for (let attempt = 0; attempt < 5; attempt++) {
        const current = await store.getWithMetadata(key, { type: "json" });
        if (current && current.data.updated >= updated) return;
        const { modified } = await store.setJSON(
          key,
          { content, updated },
          current ? { onlyIfMatch: current.etag } : { onlyIfNew: true },
        );
        if (modified) return;
      }
      throw Error("Could not save draft");
    }
    if (sql.startsWith("SELECT content,updated FROM writing"))
      return store.get("writing/" + args[0], { type: "json" });
    if (sql.startsWith("DELETE FROM writing"))
      return store.delete("writing/" + args[0]);
    // Older encrypted entries only ever existed in D1.
    if (sql.startsWith("DELETE FROM notes")) return;
    throw Error("Unsupported query: " + sql);
  }

  const statement = (sql, args) => ({
    run: () => query(sql, args),
    first: () => query(sql, args),
  });
  return {
    prepare: (sql) => ({
      ...statement(sql, []),
      bind: (...args) => statement(sql, args),
    }),
  };
}
