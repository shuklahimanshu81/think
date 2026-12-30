// Keep the current draft locally and update one server snapshot after a pause.
// Older protected entries remain read-only and are never copied into plain text storage.
let notebookDB,
  currentEntry,
  saveTimer,
  savingEnabled = true;
let pendingLocal = Promise.resolve(),
  pendingRemote = Promise.resolve();
try {
  savingEnabled = localStorage.getItem("saveWriting") !== "off";
} catch {
  savingEnabled = false;
}
function openDB() {
  if (!notebookDB)
    notebookDB = new Promise((resolve, reject) => {
      const request = indexedDB.open(
        "get-thinking-" +
          document.querySelector('meta[name="notebook"]').content,
        1,
      );
      request.onupgradeneeded = () =>
        request.result.createObjectStore("entries", { keyPath: "token" });
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  return notebookDB;
}
async function storage(method, ...args) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(
      "entries",
      method.startsWith("get") ? "readonly" : "readwrite",
    );
    const req = tx.objectStore("entries")[method](...args);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
  });
}
async function readWriting(entry) {
  if (entry.content) return JSON.parse(entry.content);
  // Read existing entries only with the original browser key.
  const bytes = Uint8Array.from(atob(entry.sealed), (c) => c.charCodeAt(0));
  const clear = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes.slice(0, 12) },
    entry.key,
    bytes.slice(12),
  );
  return JSON.parse(new TextDecoder().decode(clear));
}
async function remote(entry, action) {
  const { token, content, updated } = entry;
  const r = await fetch("/api/note", {
    signal: AbortSignal.timeout(10000),
    method: "POST",
    headers: { "content-type": "application/json", ...identity() },
    body: JSON.stringify(
      action === "save"
        ? { action, token, content, updated }
        : { action, token },
    ),
    keepalive:
      action === "save" && new TextEncoder().encode(content).length < 56000,
  });
  if (action === "open" && r.status === 404) return null;
  if (!r.ok) throw Error("Sync failed");
  if (action === "open") return r.json();
}
function notice(entry, text) {
  if (currentEntry === entry && el("saveState") && savingEnabled)
    el("saveState").textContent = text;
}
function syncEntry(entry) {
  pendingRemote = pendingRemote.then(async () => {
    if (!entry.content || entry.synced === entry.updated || entry.failed)
      return;
    const updated = entry.updated;
    try {
      await remote(entry, "save");
      entry.synced = updated;
      if (updated === entry.updated) notice(entry, "Saved online");
    } catch {
      notice(entry, "Saved in this browser · Sync failed");
    }
  });
  return pendingRemote;
}
function flushWriting() {
  clearTimeout(saveTimer);
  const entry = currentEntry;
  if (entry && savingEnabled) return pendingLocal.then(() => syncEntry(entry));
}
function trackWriting() {
  if (!savingEnabled) return;
  const data = writingSnapshot();
  if (!currentEntry && !data.text.some(Boolean)) return;
  const entry = (currentEntry ??= {
    token: Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join(""),
  });
  notice(entry, "Saving…");
  clearTimeout(saveTimer);
  pendingLocal = pendingLocal
    .then(async () => {
      const content = JSON.stringify(data);
      const updated = Math.max(Date.now(), (entry.updated || 0) + 1);
      await storage("put", { token: entry.token, content, updated });
      Object.assign(entry, { content, updated, failed: false });
    })
    .catch(() => {
      entry.failed = true;
      notice(entry, "Couldn’t save · Keep a copy");
    });
  saveTimer = setTimeout(flushWriting, 650);
}
function writingSnapshot() {
  if (el("question"))
    return { type: "custom", text: [el("question").value, el("twist").value] };
  const text = [
    answers[0]?.txt || "",
    answers[1]?.txt || "",
    el("note")?.value || "",
  ];
  if (el("ans")) text[answers.length - 1] = el("ans").value;
  return {
    type: "answer",
    prompt: q.slice(0, 3),
    text,
    step: el("note") ? 2 : answers.length - 1,
  };
}
function saveOptions() {
  return (
    '<div class="status"><label><input type="checkbox" id="autoSave" onchange="changeSaving(this.checked)" ' +
    (savingEnabled ? "checked" : "") +
    '>Autosave writing</label><button class="plain" type="button" id="saveState" onclick="privacyInfo.showModal()">' +
    (savingEnabled ? "On · Browser and server" : "Off · No new saves") +
    '</button></div><p class="save-info" id="saveInfo" ' +
    (savingEnabled ? "" : "hidden") +
    '>The site owner can read what you save.</p>' +
    '<p class="save-info"><label class="name">Your name (optional, the owner sees it) <input maxlength="40" autocomplete="name" value="' +
    savedName() +
    '" onchange="saveName(this.value)"></label></p>'
  );
}
function savedName() {
  try {
    return (localStorage.getItem("visitorName") || "").replace(/[&<>"']/g, "");
  } catch {
    return "";
  }
}
function saveName(name) {
  try {
    localStorage.setItem("visitorName", name.trim());
  } catch {}
  // Send the current draft again so it carries the new name.
  if (currentEntry) trackWriting();
}
function changeSaving(enabled) {
  flushWriting();
  savingEnabled = enabled;
  el("saveInfo").hidden = !enabled;
  try {
    localStorage.setItem("saveWriting", enabled ? "on" : "off");
  } catch {}
  el("saveState").textContent = enabled
    ? "On · Browser and server"
    : "Off · No new saves";
  if (enabled) trackWriting();
}
function resetWriting() {
  flushWriting();
  currentEntry = null;
}
async function notebook() {
  if (!leave()) return;
  show(
    '<article><h2>My notebook</h2><p>Only this browser profile lists your entries. The site owner can read saved writing. Voice stays on your device.</p><div id="entries">Opening…</div></article>',
  );
  const list = el("entries");
  try {
    await pendingLocal;
    const entries = (await storage("getAll")).sort(
      (a, b) => b.updated - a.updated,
    );
    list.textContent = entries.length
      ? ""
      : "Your writing will appear here when autosave is on.";
    for (const entry of entries) {
      const box = document.createElement("div");
      box.className = "entry";
      box.innerHTML =
        '<p></p><h3></h3><div class="row"><button class="dark">Open</button><button>Delete</button></div><div role="status"></div>';
      const [open, del] = box.querySelectorAll("button");
      const status = box.lastElementChild;
      box.querySelector("p").textContent = new Date(
        entry.updated,
      ).toLocaleString();
      const name = box.querySelector("h3");
      try {
        const data = await readWriting(entry);
        name.textContent =
          data.type === "custom"
            ? data.text[0] || "Untitled question"
            : data.prompt[1];
        open.textContent =
          data.type === "custom"
            ? "Edit question"
            : data.step === 2
              ? "Read"
              : "Resume";
        if (entry.sealed) open.textContent = "Read original";
        open.onclick = async () => {
          if (entry.sealed) {
            show(
              '<article><h2>Earlier entry</h2><p>Read-only. This entry stays protected by its original browser key.</p><aside></aside><button onclick="notebook()">My notebook</button></article>',
            );
            m.querySelector("aside").textContent =
              data.type === "custom"
                ? data.text.join("\n\n")
                : [
                    data.prompt[1],
                    data.text[0],
                    data.prompt[2],
                    ...data.text.slice(1),
                  ].join("\n\n");
            return;
          }
          open.disabled = true;
          let saved = data;
          try {
            await pendingRemote;
            const latest = await remote(entry, "open");
            if (latest && latest.updated > entry.updated) {
              const newer = {
                ...entry,
                content: latest.content,
                updated: latest.updated,
              };
              saved = await readWriting(newer);
              await storage("put", newer);
              Object.assign(entry, newer);
            } else if (
              savingEnabled &&
              (!latest || latest.updated < entry.updated)
            )
              syncEntry(entry);
            else entry.synced = entry.updated;
          } catch {
            /* Offline or unavailable. Use the local copy. */
          }
          if (!box.isConnected) return;
          if (saved.type === "custom") {
            createQ();
            el("question").value = saved.text[0];
            el("twist").value = saved.text[1];
          } else {
            q = saved.prompt;
            answers = saved.text.slice(0, 2).map((txt) => ({ txt }));
            if (saved.step === 2) {
              review();
              el("note").value = saved.text[2];
            } else {
              answers.length = saved.step;
              step(saved.step);
              el("ans").value = saved.text[saved.step];
            }
          }
          currentEntry = entry;
        };
      } catch {
        name.textContent = "Unable to unlock this entry";
        open.disabled = true;
      }
      del.onclick = async () => {
        if (!confirm("Delete this entry from this browser and online?")) return;
        del.disabled = open.disabled = true;
        try {
          await pendingRemote;
          await remote(entry, "delete");
          await storage("delete", entry.token);
          box.remove();
          if (!list.children.length)
            list.textContent = "Your notebook is empty.";
        } catch {
          status.textContent =
            "Could not delete. Check your connection and retry.";
          del.disabled = open.disabled = false;
        }
      };
      list.append(box);
    }
  } catch {
    list.textContent = "Notebook unavailable. Allow browser storage to use it.";
  }
}
addEventListener("visibilitychange", () => {
  if (document.hidden) flushWriting();
});
