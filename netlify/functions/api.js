import { getStore } from "@netlify/blobs";
import worker from "../../worker/index.js";
import { blobDB } from "../blob-db.js";

// Runs the same API as the Worker, with Netlify Blobs standing in for D1.
export default (req) =>
  worker.fetch(req, {
    DB: blobDB(
      getStore({ name: "original-thoughts", consistency: "strong" }),
    ),
  });

export const config = { path: ["/api/note", "/api/event", "/api/stats"] };
