# First Take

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

The dashboard is visible to anyone with access to the site. An anonymous random browser identifier in local storage and three yes/no flags in D1 allow deduplicated all-time counts. The first page load counts an open. The first letter or number entered in the answer field counts as writing even if later deleted. Stopping a recording and reaching review count separately. No server-side answer, audio, question, or reflection collection. Shared prompts use URL fragments. Do not put secrets in links.

Browsers are an approximation of people. Multiple devices, blocked storage, bots, and cleared site data affect counts. This is a lightweight participation measure, not verification of independent thinking. Before a broad public launch consider platform rate limits and data retention.

## Questions

Edit web/app.js for the original seven and web/feed.js for scenario, constraint and twist combinations. Each pass offers 135 distinct questions, then recycles them. A manual load button backs up automatic infinite scrolling. No AI service or API key is needed.
