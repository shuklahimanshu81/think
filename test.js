import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { IDBFactory } from "fake-indexeddb";
import worker from "./dist/server/index.js";
const origin = "https://example.org";
async function open(path = "/", indexedDB = new IDBFactory(), db) {
  const calls = [],
    notes = [];
  const html = await (await worker.fetch(new Request(origin + path))).text();
  const { window: w } = new JSDOM(html, {
    url: origin + path,
    runScripts: "dangerously",
    beforeParse(w) {
      w.scrollTo = () => {};
      w.indexedDB = indexedDB;
      w.TextEncoder = TextEncoder;
      w.TextDecoder = TextDecoder;
      Object.defineProperty(w, "crypto", { value: crypto });
      w.confirm = () => true;
      w.fetch = async (url, opts) => {
        if (url === "/api/note") {
          notes.push(JSON.parse(opts.body));
          return worker.fetch(
            new Request(origin + url, {
              ...opts,
              headers: { ...opts.headers, origin },
            }),
            { DB: db },
          );
        }
        calls.push(JSON.parse(opts.body));
        return { ok: true };
      };
    },
  });
  const $ = (sel) => w.document.querySelector(sel);
  return { w, $, calls, notes };
}
test("landing offers a playable card and shuffle", async () => {
  const { w, $ } = await open();
  const main = $("main");
  assert.match(main.querySelector("h1").textContent, /Let’s get you thinking/);
  const first = $("#play b").textContent;
  $(".shuffle").click();
  assert.notEqual($("#play b").textContent, first);
  assert.equal(
    $(".intro p").textContent,
    "Try one question without AI or Google.",
  );
  assert.equal($("#begin").textContent, "All questions");
  assert.match(main.textContent, /without AI or Google/);
  const current = $("#play b").textContent;
  $("#try").click();
  assert.equal($("#prompt").textContent, current);
  w.close();
});
test("start, scroll, write, twist, review and clear", async () => {
  const { w, $, calls } = await open();
  assert.equal($(".card"), null);
  $("#begin").click();
  for (let i = 0; i < 10; i++) $("#more").click();
  assert.equal(
    new Set(
      [...w.document.querySelectorAll(".card b")].map((x) => x.textContent),
    ).size,
    132,
  );
  $(".card").click();
  $("#ans").value = "pata nahi";
  $("#next").click();
  assert.ok($("#msg").textContent);
  for (const text of ["my private thought", "दूसरी बात"]) {
    $("#ans").value = text;
    $("#ans").dispatchEvent(new w.Event("input"));
    $("#next").click();
  }
  await w.flushWriting();
  assert.match($("#results").textContent, /private thought/);
  assert.deepEqual(
    calls.map((c) => c.action),
    ["open", "wrote", "finished"],
  );
  assert.ok(
    calls.every((c) => Object.keys(c).length === 2 && c.id === calls[0].id),
  );
  $("#save + button").click();
  assert.equal($("#results"), null);
  assert.ok($(".card"));
  w.close();
});
test("shared prompts are text and still visit landing", async () => {
  const { w, $ } = await open(
    "/#" + encodeURIComponent(JSON.stringify(["<img src=x>", "change it"])),
  );
  assert.equal($("#shared").textContent, "<img src=x>");
  assert.equal($(".shuffle"), null);
  assert.equal($("#try").textContent, "Answer privately");
  assert.equal($("img"), null);
  $("#try").click();
  assert.equal($("#prompt").textContent, "<img src=x>");
  w.close();
});
test("reject unexpected payloads before touching D1", async () => {
  const req = (data) =>
    new Request(origin + "/api/event", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify(data),
    });
  const row = { id: crypto.randomUUID(), action: "wrote" };
  assert.equal(
    (await worker.fetch(req({ ...row, text: "private" }))).status,
    400,
  );
  const DB = {
    prepare(sql) {
      return {
        bind(...args) {
          assert.deepEqual(args, [row.id, 1, 0, 0]);
          return { run() {} };
        },
      };
    },
  };
  assert.equal((await worker.fetch(req(row), { DB })).status, 204);
});
test("encrypted private drafts survive refresh and can be deleted", async () => {
  const sharedDB = new IDBFactory(),
    rows = new Map();
  const db = {
    prepare(sql) {
      return {
        bind(id, sealed, updated) {
          return {
            run() {
              if (sql.startsWith("DELETE")) rows.delete(id);
              else rows.set(id, { sealed, updated });
            },
            first() {
              return rows.get(id);
            },
          };
        },
      };
    },
  };
  const a = await open("/", sharedDB, db);
  a.$("#try").click();
  const type = (page, selector, value) => {
    page.$(selector).value = value;
    page.$(selector).dispatchEvent(new page.w.Event("input"));
  };
  type(a, "#ans", "A private thought 💭");
  await a.w.flushWriting();
  assert.equal(rows.size, 1);
  assert.ok(!JSON.stringify(a.notes).includes("private thought"));
  const [entry] = await a.w.storage("getAll");
  assert.equal(entry.key.extractable, false);
  assert.ok(!JSON.stringify(entry).includes("private thought"));
  a.w.close();
  const b = await open("/", sharedDB, db);
  await b.w.notebook();
  await b.$(".entry .dark").onclick();
  assert.equal(b.$("#ans").value, "A private thought 💭");
  b.$("#next").click();
  type(b, "#ans", "बदलाव");
  b.$("#next").click();
  type(b, "#note", "I changed my mind");
  await b.w.flushWriting();
  await b.w.notebook();
  await b.$(".entry .dark").onclick();
  assert.equal(b.$("#note").value, "I changed my mind");
  assert.match(b.$("#results").textContent, /बदलाव/);
  assert.equal(rows.size, 1);
  await b.w.notebook();
  await b.$(".entry button:last-child").onclick();
  assert.equal(rows.size, 0);
  assert.equal((await b.w.storage("getAll")).length, 0);
  b.w.createQ();
  b.$("#autoSave").click();
  type(b, "#question", "Off the record");
  await b.w.flushWriting();
  assert.equal(rows.size, 0);
  b.w.close();
});
test("note API isolates signed-in visitor scopes and exposes no list", async () => {
  const token = "a".repeat(64);
  const rows = new Map();
  const db = {
    prepare(sql) {
      return {
        bind(id, sealed, updated) {
          return {
            run() {
              if (sql.startsWith("DELETE")) rows.delete(id);
              else rows.set(id, { sealed, updated });
            },
            first() {
              return rows.get(id);
            },
          };
        },
      };
    },
  };
  const post = (visitor, action, props = {}) =>
    worker.fetch(
      new Request(origin + "/api/note", {
        method: "POST",
        headers: {
          origin,
          "content-type": "application/json",
          "oai-authenticated-user-id": visitor,
        },
        body: JSON.stringify({ token, action, ...props }),
      }),
      { DB: db },
    );
  assert.equal(
    (await post("one", "save", { text: "unsealed answer" })).status,
    400,
  );
  assert.equal(
    (await post("one", "save", { sealed: "z".repeat(64), updated: 1 })).status,
    204,
  );
  assert.equal((await post("two", "open")).status, 404);
  await post("two", "delete");
  assert.equal((await post("one", "open")).status, 200);
  assert.equal((await post("one", "list")).status, 400);
  assert.equal(
    (await worker.fetch(new Request(origin + "/api/note"))).status,
    404,
  );
});
