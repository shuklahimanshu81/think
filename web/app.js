const el = (id) => document.getElementById(id),
  m = document.querySelector("main"),
  deck = [
    [
      "Everyday",
      "How would you spend ₹100 to make a stranger’s day better?",
      "You can’t buy anything. What can you offer instead?",
      "#ffb994",
      "✹",
    ],
    [
      "Education",
      "Without grades, how would you tell if someone learned something?",
      "You have just five minutes with the student. What would you look for?",
      "#c4c2fa",
      "✎",
    ],
    [
      "Friendship",
      "A friend’s business idea worries you. What do you say first?",
      "They quit their job yesterday to pursue it. Would your opening change?",
      "#dae989",
      "✿",
    ],
    [
      "Work",
      "Which workplace rule would you scrap, and why?",
      "A new colleague says that rule protects them. What would you ask?",
      "#a6d9f4",
      "✤",
    ],
    [
      "Cities",
      "How would you make your street safer for walking?",
      "You can’t change the road or pavement. What else could work?",
      "#f7c1cc",
      "◉",
    ],
    [
      "Technology",
      "If follower counts disappeared, whose advice would you trust?",
      "Two people you trust disagree. How would you decide?",
      "#b5e4cd",
      "✺",
    ],
    [
      "Interview",
      "Your event budget just halved. What do you protect first?",
      "You promised free entry and cannot charge guests. Does your plan hold up?",
      "#ffd879",
      "✦",
    ],
  ];
let q,
  answers = [],
  rec,
  stream,
  rev = 0;
function clearAll() {
  resetWriting();
  rev++;
  if (rec?.state === "recording") rec.stop();
  stream?.getTracks().forEach((t) => t.stop());
  answers.forEach((a) => a.url && URL.revokeObjectURL(a.url));
  answers = [];
  rec = null;
}
function leave() {
  if (
    (answers.some((a) => a.url) ||
      rec?.state === "recording" ||
      (!savingEnabled && m.querySelector("textarea"))) &&
    !confirm("Leave this page? Recordings and unsaved writing will be lost.")
  )
    return false;
  clearAll();
  q = null;
  return true;
}
function show(html) {
  observer?.disconnect();
  m.innerHTML = html;
  scrollTo(0, 0);
}
function start(d) {
  q = d;
  step(0);
}
function step(n) {
  flushWriting();
  show(
    `<article><div class=row><span class=tag>${n ? "The twist" : "Your first take"}</span><button onclick="shareQ()">Share question</button></div><p id=prev></p><h2 id=prompt></h2><p>${n ? "What stays the same? What changes, and why?" : "Try it without AI or search. A rough idea is enough."}</p>${saveOptions()}<textarea maxlength="5000" autocomplete=off aria-label="Your answer" id=ans placeholder="Write in any language…"></textarea><div id=clip></div><div class=row><button id=mic onclick="record(${n})">● Record voice</button><button id=next class=dark onclick="advance(${n})">${n ? "Review my thoughts" : "Reveal the twist"}</button></div><p role=status id=msg></p><a href="index.html">Choose another question</a></article>`,
  );
  el("prompt").textContent = q[n + 1];
  if (n) el("prev").textContent = q[1];
  answers[n] = {};
  el("ans").oninput = (e) => {
    trackWriting();
    if (/[\p{L}\p{N}]/u.test(e.target.value)) count("wrote");
  };
  m.querySelector("a").onclick = (e) => {
    e.preventDefault();
    home();
  };
}
async function record(n) {
  if (rec?.state === "recording") {
    rec.stop();
    return;
  }
  const k = rev,
    a = answers[n],
    btn = el("mic");
  btn.disabled = el("next").disabled = true;
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (k !== rev) {
      st.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = st;
    rec = new MediaRecorder(st);
    let parts = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.onstop = () => {
      st.getTracks().forEach((t) => t.stop());
      if (k !== rev) return;
      if (a.url) URL.revokeObjectURL(a.url);
      count("voice");
      a.url = URL.createObjectURL(new Blob(parts, { type: rec.mimeType }));
      el("clip").innerHTML =
        "<audio controls></audio><button id=remove>Discard audio</button>";
      el("clip").firstChild.src = a.url;
      el("remove").onclick = () => {
        URL.revokeObjectURL(a.url);
        delete a.url;
        el("clip").replaceChildren();
      };
      btn.textContent = "Record again";
      el("next").disabled = false;
    };
    rec.start();
    btn.textContent = "■ Stop recording";
    btn.disabled = false;
    el("msg").textContent = "";
  } catch {
    if (k === rev) {
      stream?.getTracks().forEach((t) => t.stop());
      el("msg").textContent =
        "Microphone unavailable. Allow access or type your answer.";
      btn.disabled = el("next").disabled = false;
    }
  }
}
function advance(n) {
  let a = answers[n];
  a.txt = el("ans").value.trim();
  if (
    !a.url &&
    (!/[\p{L}\p{N}]/u.test(a.txt) ||
      /^(idk|i don.?t know|pata na?hi?n?|पता नहीं|no idea|unsure)[.!? ]*$/i.test(
        a.txt,
      ))
  ) {
    el("msg").textContent =
      "Unsure? Name one thing you’d need to know, or try a first guess.";
    return;
  }
  trackWriting();
  if (!n) return step(1);
  count("finished");
  review();
  trackWriting();
  flushWriting();
}
function review() {
  show(
    `<article><span class=tag>Private review</span><h2>What did you notice?</h2><div id=results></div>${saveOptions()}<textarea autocomplete=off maxlength="5000" id=note aria-label="Reflection" placeholder="One assumption I made was… (optional)"></textarea><div class=row><button id=save>Download text</button><button class=dark onclick="clearAll();q=null;home()">Finish</button></div></article>`,
  );
  el("note").oninput = trackWriting;
  answers.forEach((v, i) => {
    let box = document.createElement("aside");
    box.textContent = q[i + 1] + "\n\n" + v.txt;
    if (v.url) {
      let audio = new Audio(v.url);
      audio.controls = true;
      let l = document.createElement("a");
      l.href = v.url;
      l.download = "take-" + (i + 1);
      l.textContent = "Download recording";
      box.append(audio, l);
    }
    el("results").append(box);
  });
  el("save").onclick = () => {
    let l = document.createElement("a");
    l.href = URL.createObjectURL(
      new Blob(
        [
          answers.map((v, i) => q[i + 1] + "\n" + v.txt).join("\n\n") +
            "\n" +
            el("note").value,
        ],
        { type: "text/plain" },
      ),
    );
    l.download = "Get Thinking.txt";
    l.click();
    setTimeout(() => URL.revokeObjectURL(l.href), 3000);
  };
}
function createQ() {
  if (!leave()) return;
  show(
    `<article><h2>Challenge a friend</h2><p>Only the question and twist go in the link. Answers stay private.</p>${saveOptions()}<label for=question>Your question</label><textarea maxlength=220 id=question></textarea><label for=twist>Twist (optional)</label><input maxlength=180 id=twist placeholder="Change one detail…"><button class=dark id=make>Create link</button><p role=status id=msg></p></article>`,
  );
  el("question").oninput = el("twist").oninput = trackWriting;
  el("make").onclick = () => {
    let t = el("question").value.trim();
    if (t.length < 5) {
      el("msg").textContent = "Write a full question first.";
      return;
    }
    shareQ([
      "Custom",
      t,
      el("twist").value.trim() ||
        "What change in the situation would make you rethink your answer?",
    ]);
  };
}
function shareQ(d = q) {
  let link =
    location.origin +
    "/" +
    "#" +
    encodeURIComponent(JSON.stringify(d.slice(1, 3)));
  let pop = document.createElement("dialog");
  pop.style = "width:min(90vw,480px);border-radius:18px";
  pop.innerHTML =
    '<h2>Share a challenge</h2><p>Only people with site access can open this link.</p><textarea aria-label="Invitation" readonly></textarea><div class=row><button class=dark>Copy invite</button><button>Close</button></div>';
  document.body.append(pop);
  let field = pop.querySelector("textarea");
  field.value =
    "Let’s get you thinking. Try this without AI or Google.\n" +
    d[1] +
    "\n" +
    link;
  pop.querySelector("button").onclick = async (e) => {
    try {
      await navigator.clipboard.writeText(field.value);
      e.target.textContent = "Copied!";
    } catch {
      field.select();
      e.target.textContent = "Select and copy";
    }
  };
  pop.querySelector("button:last-child").onclick = () => pop.close();
  pop.onclose = () => pop.remove();
  pop.showModal();
}
function init() {
  if (location.pathname === "/stats") return stats();
  count("open");
  try {
    let data = JSON.parse(decodeURIComponent(location.hash.slice(1)));
    if (
      Array.isArray(data) &&
      data.length === 2 &&
      data.every((x) => typeof x === "string" && x.trim() && x.length <= 220)
    )
      return landing(["Custom", ...data]);
  } catch {}
  landing();
}
onpagehide = () => {
  clearAll();
  m.replaceChildren();
};
onpageshow = (e) => {
  if (e.persisted) init();
};
onhashchange = () => {
  clearAll();
  init();
};
init();
