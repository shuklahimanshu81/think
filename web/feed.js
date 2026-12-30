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
    "<h1>What do <em>you</em> think?</h1><p>Pick any question. Write or speak in any language. Take as long as you need.</p><section id=cards></section><button id=more>More questions</button>",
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
  show(`<div class=hero><div><span class=tag>Private thinking practice</span><h1>Give yourself<br>the <em>first word.</em></h1><p>Before you ask AI or check what everyone else thinks, try forming your own answer. Then see what happens when one detail changes.</p><div id=shared></div><button class=dark id=begin>${shared ? "Try this question" : "Start thinking"}</button><p><small>No timer. No scores. Your answers stay on your device.</small></p></div>
<svg class=art viewBox="0 0 400 400" aria-hidden=true><rect width="400" height="400" rx="42" fill="#ddd9ff"/><g transform="translate(200 198)"><path fill="#ff743e" d="${Array.from(
    { length: 28 },
    (_, i) => {
      const angle = (Math.PI * i) / 14,
        r = i % 2 ? 118 : 180;
      return (i ? "L" : "M") + r * Math.cos(angle) + " " + r * Math.sin(angle);
    },
  ).join(
    "",
  )}Z"/><g fill="#24231f" transform="rotate(-10)"><ellipse cx="-32" cy="-17" rx="12" ry="31"/><ellipse cx="32" cy="-17" rx="12" ry="31"/><path d="M-63 31 Q0 111 63 31" fill="none" stroke="#24231f" stroke-width="8" stroke-linecap="round"/></g></g></svg></div>
<div class=steps><div><b>Pick a question</b><p>Choose a situation that makes you curious.</p></div><div><b>Write or speak</b><p>Explain what you’d try and why, in your own words.</p></div><div><b>Take on a twist</b><p>Revisit your first answer. What would you change or keep?</p></div></div>`);
  if (shared) {
    el("shared").textContent = shared[1];
    el("begin").onclick = () => start(shared);
  } else el("begin").onclick = home;
}
