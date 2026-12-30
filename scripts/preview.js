import { createServer } from "node:http";
import worker from "../dist/server/index.js";
// Local preview uses the actual SQL with an in-memory SQLite database on Node 22.13+.
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
const db = new DatabaseSync(":memory:");
for (const f of readdirSync("drizzle")
  .filter((f) => f.endsWith(".sql"))
  .sort())
  db.exec(readFileSync("drizzle/" + f, "utf8"));
const DB = {
  prepare(sql) {
    const s = db.prepare(sql);
    return {
      first: () => s.get(),
      bind: (...args) => ({
        run: () => s.run(...args),
        first: () => s.get(...args),
      }),
    };
  },
};
const origin = "http://127.0.0.1:8792";
createServer(async (req, res) => {
  try {
    const opts = { method: req.method, headers: req.headers };
    if (req.method === "POST") {
      opts.body = req;
      opts.duplex = "half";
    }
    const response = await worker.fetch(new Request(origin + req.url, opts), {
      DB,
    });
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(500);
    res.end();
  }
}).listen(8792, "127.0.0.1", () => console.log(origin));
