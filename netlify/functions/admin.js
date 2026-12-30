import { createHash, timingSafeEqual } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { report } from "../report.js";

const hash = (value) => createHash("sha256").update(value).digest();

// Owner only. Stays locked until ADMIN_KEY is set in Netlify.
export default async (req) => {
  const key = process.env.ADMIN_KEY || "";
  const given = req.headers.get("authorization") || "";
  const headers = { "Cache-Control": "no-store" };
  if (key.length < 16 || !timingSafeEqual(hash(given), hash("Bearer " + key)))
    return new Response(null, { status: 401, headers });
  const store = getStore({ name: "original-thoughts", consistency: "strong" });
  return Response.json(await report(store), { headers });
};

export const config = { path: "/api/admin" };
