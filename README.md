# Get Thinking

**Let’s get you thinking.**

A free private thinking exercise. Open the landing page, choose a question, write or speak, then respond to a changed constraint. Only questions and twists are included in share links.

## Development

Use Node 22.13+ for the local SQLite preview. Run these commands from the repository root.

```sh
npm ci
npm run build
npm test
node scripts/preview.js
```

Visit http://127.0.0.1:8792 and /stats. Local totals reset when the preview stops. Rebuild and restart after changes. The build bundles web/ into one dependency-free Worker. Deploy the Worker with the DB binding and apply drizzle/ migrations in order. Sites deployment uses .openai/hosting.json. GitHub pushes alone do not deploy.

## Participation

The dashboard is visible to anyone with access to the site. An anonymous random browser identifier in local storage and three yes/no flags in D1 allow deduplicated all-time counts. The first page load counts an open. The first letter or number entered in the answer field counts as writing even if later deleted. Stopping a recording and reaching review count separately. Analytics requests carry only the browser ID and activity name. Shared prompts use URL fragments. Do not put secrets in links.

Browsers are an approximation of people. Multiple devices, blocked storage, bots, and cleared site data affect counts. This is a lightweight participation measure, not verification of independent thinking. Before a broad public launch consider platform rate limits and data retention.

## Private notebooks

Autosave starts enabled, with an on-screen switch before each editor. It saves the latest text of answers, reflections and custom challenges, including unfinished ones. The browser seals each revision with Web Crypto AES-GCM using a fresh IV and a non-exportable per-entry key. IndexedDB holds the key, a random access token and an encrypted working copy. After a pause, the app sends the encrypted snapshot, update time and access token to /api/note. The server stores the ciphertext, timestamp and a digest derived from the token and visitor scope. The server receives no decryption keys. There is no endpoint listing entries.

When Sites supplies an authenticated user ID, it scopes local notebooks and server lookups. Anonymous users share the guest scope within a browser profile. This is private from other visitors, not a lock against someone using the same profile or malicious scripts on the origin. Voice stays in memory. Deleting an entry removes the online copy then the local one. Clearing browser data first makes remaining online ciphertext inaccessible. There is no automatic expiry or cross-device recovery. The private preview uses platform access controls. Plan retention and abuse limits before public rollout.

## Questions

Edit web/app.js for the original seven and web/feed.js for scenario, constraint and twist combinations. Each pass offers 135 distinct questions, then recycles them. A manual load button backs up automatic infinite scrolling. No AI service or API key is needed.
