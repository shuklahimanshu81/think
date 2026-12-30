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
        [c, t, x, b, s] = card;
      const button = document.createElement("button");
      button.className = "card";
      button.style.background = b;
      button.innerHTML =
        "<span class=tag>" +
        c +
        '</span><svg aria-hidden=true viewBox="0 0 100 90"><text x="50" y="74" text-anchor="middle" font-size="82" fill="#222">' +
        s +
        "</text></svg><b>" +
        t +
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
      <svg class="art" viewBox="0 0 300 220" aria-hidden="true">
        <ellipse cx="148" cy="208" rx="58" ry="5" fill="#e6e3da"/>
        <path fill="#b4a5f9" d="M47 58Q50 84 72 88Q49 91 47 117Q44 91 22 88Q44 85 47 58M237 123Q240 143 256 145Q239 149 237 168Q234 149 218 145Q234 143 237 123"/>
        <path d="M65 149q-9 1-18 8m24 1-7 13" stroke="#262620" stroke-width="4" stroke-linecap="round"/>
        <g transform="translate(143 108) rotate(-12)">
          <path fill="#ff753e" d="M0-92 16-62 44-82 43-48 78-54 60-24 93-11 62 5 89 30 53 34 67 66 33 54 30 90 5 63-13 94-24 60-54 78-49 43-83 46-63 17-95 1-64-13-84-43-48-42-54-76-24-57Z"/>
          <g fill="#23241f">
            <ellipse cx="-18" cy="-9" rx="9" ry="19"/>
            <ellipse cx="20" cy="-9" rx="9" ry="19"/>
            <path d="M-26 23Q-1 46 26 19" stroke="#23241f" stroke-width="5" stroke-linecap="round" fill="none"/>
          </g>
        </g>
        <g transform="translate(220 21) rotate(16)" fill="#23241f">
          <path d="M0 16C0 -7 39 -8 39 14C39 31 20 29 20 42" fill="none" stroke="#23241f" stroke-width="9" stroke-linecap="round"/>
          <circle cx="20" cy="58" r="5.6"/>
        </g>
      </svg>
      ${shared ? '<h1 id="shared" dir="auto"></h1>' : "<h1>What do <em>you</em> think?</h1>"}
      <p>${shared ? "Try it" : "Try one question"} without AI or Google.</p>
      <button class="dark" id="begin">${shared ? "Answer privately" : "Start"}</button>
    </div>`);
  if (shared) {
    el("shared").textContent = shared[1];
    el("begin").onclick = () => start(shared);
  } else el("begin").onclick = home;
}
