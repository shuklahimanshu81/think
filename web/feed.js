function* streamDeck(topic = "", start = 0) {
  const choices = topic ? deck.filter((card) => card[0] === topic) : deck;
  for (let index = start; ; index = (index + 1) % choices.length)
    yield choices[index];
}
let observer;
function home(topic = "") {
  if (typeof topic !== "string" || !themes.includes(topic)) topic = "";
  if (!leave()) return;
  history.replaceState(null, "", "/");
  show(
    "<h1>Pick a <em>question.</em></h1><div id=themes role=group aria-label=Topics></div><section id=cards></section><button id=more>More questions</button>",
  );
  for (const name of ["", ...themes]) {
    const filter = document.createElement("button");
    filter.textContent = name || "All";
    filter.setAttribute("aria-pressed", String(name === topic));
    filter.onclick = () => home(name);
    el("themes").append(filter);
  }
  const cards = el("cards"),
    more = el("more"),
    items = streamDeck(topic);
  function append() {
    for (let i = 0; i < 12; i++) {
      const card = items.next().value,
        index = card[3];
      const button = document.createElement("button");
      button.className = "card";
      button.style.background = colours[index];
      button.innerHTML =
        "<span class=tag>" +
        card[0] +
        "</span>" +
        drawing(index) +
        "<b>" +
        card[1] +
        "</b>";
      button.onclick = () => start(card);
      cards.append(button);
    }
  }
  append();
  more.onclick = append;
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && more.isConnected) append();
      },
      { rootMargin: "350px" },
    );
    observer.observe(more);
  }
}
// One ID per browser, shared by every tab.
function visitorId() {
  const id = localStorage.getItem("first-take-id") || crypto.randomUUID();
  localStorage.setItem("first-take-id", id);
  return id;
}
function identity() {
  const headers = {};
  try {
    headers["x-visitor"] = visitorId();
    headers["x-name"] = encodeURIComponent(
      localStorage.getItem("visitorName") || "",
    );
  } catch {}
  return headers;
}
const sent = new Set();
function count(action) {
  if (sent.has(action) || location.pathname === "/stats") return;
  try {
    if (localStorage.getItem("owner")) return;
    const id = visitorId();
    sent.add(action);
    fetch("/api/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
      keepalive: true,
    })
      .then((r) => {
        if (!r.ok) sent.delete(action);
      })
      .catch(() => sent.delete(action));
  } catch {}
}
async function stats() {
  show(
    '<article><h2>Participation</h2><p>All-time unique browsers. A browser counts once per activity. Writing means entering a letter or number, even without submitting.</p><div id=totals>Loading…</div><p>Voice counts a recording stopped. Completion means reaching private review. One person may use several browsers. Clearing storage resets the identifier.</p><button onclick="stats()">Refresh</button></article>',
  );
  const box = el("totals");
  try {
    const r = await fetch("/api/stats");
    if (!r.ok) throw Error();
    let d = await r.json();
    box.innerHTML =
      ["Opened", "Wrote something", "Recorded voice", "Completed"]
        .map(
          (name, i) =>
            "<aside class=row>" +
            name +
            "<strong>" +
            Number(d[["opened", "wrote", "voice", "finished"][i]]) +
            "</strong></aside>",
        )
        .join("") +
      "<p>Writing rate · " +
      (d.opened ? ((100 * d.wrote) / d.opened).toFixed(1) + "%" : "—") +
      "</p>";
  } catch {
    box.textContent = "Totals unavailable. Try refreshing.";
  }
}
function landing(shared) {
  show(`
<div class="hero">
  <div class="intro">
    <h1>Let’s get you <br><em>thinking.<svg class="underline" viewBox="0 0 360 32" preserveAspectRatio="none" aria-hidden="true"><path d="M3 18C81 0 249 -5 356 12C241 6 140 9 80 19C158 12 228 12 266 18C209 16 136 22 62 28Q41 28 56 19L89 11Z" fill="currentColor"/></svg></em></h1>
    <p>Your own answer, not one borrowed from a post, a friend, Google or AI.</p>
  </div>
  <div class="stage">
    <div class="stack">
      <svg class="doodle" viewBox="0 0 60 65" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" aria-hidden="true"><path d="M9 30 18 4M22 39 46 16M30 52 55 45"/></svg>
      <div class="featured">
        <div class="rail"><span class="tag" id="topic"></span>${shared ? "" : '<button class="shuffle" aria-label="Shuffle question" title="Shuffle question">' + shuffleIcon + "</button>"}</div>
        <button class="face" id="play" aria-live="polite"></button>
      </div>
    </div>
  </div>
  <div class="actions">
    <button class="dark" id="try">${shared ? "Try this one" : "Try this one"}</button>
    <button class="plain" id="begin">${gridIcon}All questions</button>
  </div>
</div>`);
  let position = 0;
  // Cycle through the featured cards on return visits without logging the choice.
  if (!shared)
    try {
      const next = Number(localStorage.getItem("originalNext") || 0);
      if (Number.isInteger(next) && next >= 0 && next < deck.length)
        position = next;
    } catch {}
  const cards = streamDeck("", position);
  function deal() {
    const card = shared || cards.next().value;
    const index = shared ? 0 : card[3];
    if (!shared)
      try {
        localStorage.setItem(
          "originalNext",
          String((deck.indexOf(card) + 1) % deck.length),
        );
      } catch {}
    el("topic").textContent = shared ? "Shared question" : card[0];
    el("play").innerHTML = drawing(index) + '<b dir="auto"></b>';
    const question = el("play").lastElementChild;
    if (shared) question.id = "shared";
    question.textContent = card[1];
    const front = m.querySelector(".featured");
    front.style.setProperty("--tint", colours[index]);
    el("try").onclick = el("play").onclick = () => start(card);
  }
  deal();
  if (!shared)
    m.querySelector(".shuffle").onclick = () => {
      deal();
      const front = m.querySelector(".featured");
      front.classList.remove("flip");
      void front.offsetWidth;
      front.classList.add("flip");
    };
  el("begin").onclick = home;
}
