# Original Thoughts Only.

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

## Netlify

netlify.toml builds the page into dist/public and serves /api/* from netlify/functions/api.js. It runs the same Worker code, with Netlify Blobs in place of D1 (netlify/blob-db.js), so there is no database to set up. Netlify data is separate from D1 data.

## Participation

The dashboard is visible to anyone with access to the site. An anonymous random browser identifier in local storage and three yes/no flags in D1 allow deduplicated all-time counts. The first page load counts an open. The first letter or number entered in the answer field counts as writing even if later deleted. Stopping a recording and reaching review count separately. Analytics requests carry only the browser ID and activity name. Shared prompts use URL fragments. Do not put secrets in links.

Browsers are an approximation of people. Multiple devices, blocked storage, bots, and cleared site data affect counts. This is a lightweight participation measure, not verification of independent thinking. Before a broad public launch consider platform rate limits and data retention.

## Notebook storage

Autosave defaults to on. An inline notice explains that database administrators can read saved writing. The switch stops new saves. The latest typed answers, notes and custom challenges are stored as plain text JSON in IndexedDB and the D1 writing table. HTTPS protects the connection. The notes table is retained for older encrypted entries. Those entries are read-only using their existing browser keys and never automatically converted. Voice stays in memory.

A random per-entry access token is kept separate from analytics. The server scopes record lookups to the token and the Sites identity when supplied. There is no listing endpoint. Other users of the same signed-in browser profile can see entries. Delete entries before clearing browser storage. Removing browser data alone leaves server copies without a recovery link.

## Questions

There are 1,141 prompts, each with a specific follow-up: 1,001 take-a-side statements in web/statements/ and 140 open questions in web/questions.js. Filter by seven themes or scroll through all of them before they repeat. The opening card rotates on each visit. No AI service or API key is needed.

Inspired by [Feifei’s essay on borrowed opinions](https://feifeiwrites.substack.com/p/you-share-other-peoples-thoughts).
