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
    )
      return new Response(page, {
        headers: { ...headers, "Content-Type": "text/html; charset=utf-8" },
      });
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
