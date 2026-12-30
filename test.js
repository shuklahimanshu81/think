import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import worker from "./dist/server/index.js";
const origin = "https://example.org";
async function open(path = "/") {
  const calls = [];
  const html = await (await worker.fetch(new Request(origin + path))).text();
  const { window: w } = new JSDOM(html, {
    url: origin + path,
    runScripts: "dangerously",
    beforeParse(w) {
      w.scrollTo = () => {};
      w.confirm = () => true;
      w.fetch = async (url, opts) => {
        calls.push(JSON.parse(opts.body));
        return { ok: true };
      };
    },
  });
  const $ = (sel) => w.document.querySelector(sel);
  return { w, $, calls };
}
test("landing gives one short instruction and one main action", async () => {
  const { w, $ } = await open();
  const main = $("main");
  assert.equal(main.querySelectorAll("button").length, 1);
  assert.equal($("#begin").textContent, "Start");
  assert.match(main.textContent, /without AI or Google/);
  assert.ok(main.textContent.trim().split(/\s+/).length <= 15);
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
  assert.equal($("h1"), $("#shared"));
  assert.equal($("#begin").textContent, "Answer privately");
  assert.equal($("img"), null);
  $("#begin").click();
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
