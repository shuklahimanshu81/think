import { getStore } from "@netlify/blobs";
import worker from "../../worker/index.js";
import { blobDB } from "../blob-db.js";

// Runs the same API as the Worker, with Netlify Blobs standing in for D1.
export default (req) =>
  worker.fetch(req, {
    DB: blobDB(
      getStore({ name: "original-thoughts", consistency: "strong" }),
      visitor(req),
    ),
  });

// Who is saving, as reported by the page. Used only by the owner dashboard.
function visitor(req) {
  const browser = req.headers.get("x-visitor") || "";
  let name = "";
  try {
    name = decodeURIComponent(req.headers.get("x-name") || "").slice(0, 40);
  } catch {}
  return /^[a-f0-9-]{36}$/i.test(browser) ? { browser, name } : { name };
}

export const config = { path: ["/api/note", "/api/event", "/api/stats"] };
