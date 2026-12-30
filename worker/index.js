const headers = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (
      req.method === "GET" &&
      ["/", "/index.html", "/stats"].includes(url.pathname)
    ) {
      const scope = await notebookScope(req);
      return new Response(page.replace("__NOTEBOOK_SCOPE__", scope), {
        headers: { ...headers, "Content-Type": "text/html; charset=utf-8" },
      });
    }
    if (req.method === "POST" && url.pathname === "/api/note") {
      return handleNote(req, env, url);
    }
    if (req.method === "GET" && url.pathname === "/api/stats") {
      const result = await env.DB.prepare(
        "SELECT count(*) opened, total(wrote) wrote, total(voice) voice, total(finished) finished FROM visits",
      ).first();
      return Response.json(result, { headers });
    }
    if (req.method === "POST" && url.pathname === "/api/event") {
      if (
        req.headers.get("origin") !== url.origin ||
        req.headers.get("content-type") !== "application/json" ||
        Number(req.headers.get("content-length") || 0) > 140
      )
        return new Response(null, { status: 403 });
      let event;
      try {
        event = await req.json();
      } catch {}
      if (
        !event ||
        Object.keys(event).length !== 2 ||
        typeof event.id !== "string" ||
        !/^\w{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
          event.id,
        ) ||
        !["open", "wrote", "voice", "finished"].includes(event.action)
      )
        return new Response(null, { status: 400 });
      await env.DB.prepare(
        "INSERT INTO visits(browser,wrote,voice,finished) VALUES (?,?,?,?) ON CONFLICT(browser) DO UPDATE SET wrote=max(wrote,excluded.wrote), voice=max(voice,excluded.voice), finished=max(finished,excluded.finished)",
      )
        .bind(
          event.id,
          ...["wrote", "voice", "finished"].map((x) =>
            Number(event.action === x),
          ),
        )
        .run();
      return new Response(null, { status: 204, headers });
    }
    return new Response("Not found", { status: 404 });
  },
};

// Keep signed-in profiles separate without exposing account identifiers.
async function digest(value) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
function notebookScope(req) {
  const visitor = req.headers.get("oai-authenticated-user-id");
  return visitor ? digest("notebook:" + visitor) : "guest";
}
// One random capability per document. Never use analytics identifiers for access.
// Keep the capability out of URLs and store only its digest. No list endpoint.
async function handleNote(req, env, url) {
  const error = (status) => new Response(null, { status, headers });
  if (
    req.headers.get("origin") !== url.origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return error(403);
  const size = Number(req.headers.get("content-length") || 0);
  if (size > 100000) return error(413);
  let data;
  try {
    data = await req.json();
  } catch {
    return error(400);
  }
  if (
    !data ||
    typeof data.token !== "string" ||
    !/^[a-f0-9]{64}$/.test(data.token)
  )
    return error(400);
  const { action, token, sealed, updated } = data;
  const id = await digest((await notebookScope(req)) + ":" + token);
  if (action === "save") {
    if (
      Object.keys(data).length !== 4 ||
      typeof sealed !== "string" ||
      sealed.length > 99000 ||
      !/^([A-Za-z0-9+/]{40,})={0,2}$/.test(sealed) ||
      !Number.isSafeInteger(updated) ||
      updated <= 0
    )
      return error(400);
    await env.DB.prepare(
      "INSERT INTO notes(id,sealed,updated) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET sealed=excluded.sealed,updated=excluded.updated WHERE excluded.updated>notes.updated",
    )
      .bind(id, sealed, updated)
      .run();
    return error(204);
  }
  if (Object.keys(data).length !== 2) return error(400);
  if (action === "open") {
    const row = await env.DB.prepare(
      "SELECT sealed,updated FROM notes WHERE id=?",
    )
      .bind(id)
      .first();
    return row ? Response.json(row, { headers }) : error(404);
  }
  if (action === "delete") {
    await env.DB.prepare("DELETE FROM notes WHERE id=?").bind(id).run();
    return error(204);
  }
  return error(400);
}
