import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getStore } from "@netlify/blobs";
import { BlobsServer } from "@netlify/blobs/server";
import worker from "./worker/index.js";
import { blobDB } from "./netlify/blob-db.js";
import { report } from "./netlify/report.js";

test("Netlify storage saves, opens, deletes and counts", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "blobs-"));
  const server = new BlobsServer({ directory, token: "t", logger: () => {} });
  const { port } = await server.start();
  t.after(async () => {
    await server.stop();
    await rm(directory, { recursive: true, force: true });
  });
  const url = "http://localhost:" + port;
  const store = getStore({
    name: "test",
    siteID: "site",
    token: "t",
    edgeURL: url,
    uncachedEdgeURL: url,
    consistency: "strong",
  });
  const id = "12345678-1234-4234-8234-123456789012";
  const DB = blobDB(store, { browser: id, name: "Asha" });
  const origin = "https://example.org";
  const call = (path, body) =>
    worker.fetch(
      new Request(origin + path, {
        method: body ? "POST" : "GET",
        headers: { origin, "content-type": "application/json" },
        body: body && JSON.stringify(body),
      }),
      { DB },
    );
  const token = "a".repeat(64);
  const content = (text) =>
    JSON.stringify({ type: "custom", text: [text, ""] });
  const save = (text, updated) =>
    call("/api/note", {
      action: "save",
      token,
      content: content(text),
      updated,
    });
  const open = () => call("/api/note", { action: "open", token });

  assert.equal((await open()).status, 404);
  assert.equal((await save("first", 1)).status, 204);
  assert.equal((await save("newer", 3)).status, 204);
  assert.equal((await save("stale", 2)).status, 204);
  assert.deepEqual(await (await open()).json(), {
    content: content("newer"),
    updated: 3,
  });
  const [person] = (await report(store)).people;
  assert.equal(person.name, "Asha");
  assert.equal(person.entries[0].text[0], "newer");
  assert.equal(
    (await call("/api/note", { action: "delete", token })).status,
    204,
  );
  assert.equal((await open()).status, 404);

  for (const action of ["open", "wrote", "wrote", "finished"])
    assert.equal((await call("/api/event", { id, action })).status, 204);
  assert.deepEqual(await (await call("/api/stats")).json(), {
    opened: 1,
    wrote: 1,
    voice: 0,
    finished: 1,
  });
});
