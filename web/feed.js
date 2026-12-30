const challenges = [
  [
    "School",
    "help new students make their first friend",
    "Some students join halfway through the year.",
  ],
  [
    "Cities",
    "make a bus stop safer after dark",
    "The nearest streetlight is broken.",
  ],
  [
    "Work",
    "make meetings useful for quiet teammates",
    "Your team works across four time zones.",
  ],
  [
    "Food",
    "cut down on wasted food at a canteen",
    "Attendance changes every day.",
  ],
  [
    "Community",
    "turn an unused room into a neighbourhood library",
    "The room must double as a classroom.",
  ],
  [
    "Technology",
    "help someone spot misleading videos",
    "The video came from someone they trust.",
  ],
  [
    "Learning",
    "teach a difficult idea without a textbook",
    "The group speaks three languages.",
  ],
  [
    "Friendship",
    "reconnect a group of friends who drifted apart",
    "Two friends are no longer on speaking terms.",
  ],
  [
    "Design",
    "help a first-time visitor navigate a hospital",
    "Some visitors cannot read the signs.",
  ],
  [
    "Environment",
    "reduce plastic waste at a festival",
    "Vendors fear losing money.",
  ],
  [
    "Careers",
    "show an employer what you can do without a degree",
    "You have no previous work experience.",
  ],
  [
    "Sport",
    "get more beginners to join a local team",
    "There is only one practice slot per week.",
  ],
  [
    "Family",
    "divide household work fairly",
    "One person’s schedule changes every week.",
  ],
  [
    "Creativity",
    "bring live music to a small town",
    "There is no stage or sound system.",
  ],
  [
    "Travel",
    "help tourists discover local businesses",
    "Residents are worried about crowds.",
  ],
  [
    "Digital life",
    "help a study group focus without banning phones",
    "Everyone needs their phone for research.",
  ],
];
const constraints = [
  "with no money",
  "in just one day",
  "without using the internet",
  "with only two volunteers",
  "using only things you can borrow",
  "without organising a meeting",
  "with a budget of ₹500",
  "without making anyone sign up",
];
function* streamDeck() {
  let previous = "";
  while (true) {
    const unique = new Set();
    const fresh = deck.slice();
    for (let i = 0; i < constraints.length; i++) {
      let batch = challenges.map(([subject, goal, twist], j) => [
        subject,
        "How would you " +
          goal +
          " " +
          constraints[(i + j) % constraints.length] +
          "?",
        twist + " How would you adapt?",
        ...deck[j % deck.length].slice(3),
      ]);
      for (let k = batch.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [batch[k], batch[j]] = [batch[j], batch[k]];
      }
      fresh.push(...batch);
    }
    for (const card of fresh) {
      if (unique.has(card[1]) || previous === card[1]) continue;
      unique.add(card[1]);
      previous = card[1];
      yield card;
    }
  }
}
let observer;
function home() {
  if (!leave()) return;
  history.replaceState(null, "", "/");
  show(
    "<h1>Pick a <em>question.</em></h1><section id=cards></section><button id=more>More questions</button>",
  );
  const cards = el("cards"),
    more = el("more"),
    items = streamDeck();
  function append() {
    for (let i = 0; i < 12; i++) {
      const card = items.next().value,
        index = deck.findIndex((d) => d[3] === card[3]);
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
const sent = new Set();
function count(action) {
  if (sent.has(action) || location.pathname === "/stats") return;
  try {
    const id = localStorage.getItem("first-take-id") || crypto.randomUUID();
    localStorage.setItem("first-take-id", id);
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
    <p>Try one question without AI or Google.</p>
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
    <button class="dark" id="try">${shared ? "Answer privately" : "Try this one"}</button>
    <button class="plain" id="begin">${gridIcon}All questions</button>
  </div>
</div>`);
  const cards = streamDeck();
  // Cycle through the featured cards on return visits without logging the choice.
  if (!shared)
    try {
      const position = Number(localStorage.getItem("nextCard") || 0);
      if (
        Number.isInteger(position) &&
        position > 0 &&
        position < deck.length
      ) {
        for (let n = 0; n < position; n++) cards.next();
      }
      localStorage.setItem(
        "nextCard",
        String(((position || 0) + 1) % deck.length),
      );
    } catch {}
  function deal() {
    const card = shared || cards.next().value;
    const index = shared ? 0 : deck.findIndex((d) => d[3] === card[3]);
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
