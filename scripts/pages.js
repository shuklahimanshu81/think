// Static, linkable question pages for search and AI assistants (Netlify only).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const site = "https://originalthoughts.netlify.app";
const faq = [
  [
    "What’s a borrowed thought?",
    "It’s an opinion you repeat without having worked it out yourself. A reel tells you a film is overrated. A friend is sure about some news story. You ask AI what to think about a career choice. A day later you’re saying it as if it were yours.",
  ],
  [
    "How can you tell?",
    "Ask “why do I think that?” or change one detail. If you have no reason of your own, or can’t say whether the change matters, you were probably holding someone else’s view.",
  ],
  [
    "Is borrowing bad?",
    "No. Everyone learns from other people. Just think first, then read, ask and compare. That way you can tell what changed your mind.",
  ],
  [
    "What happens here?",
    "You answer a question in your own words. Then one detail changes, and you see whether your answer holds.",
  ],
  ["Is it free? Do I need an account?", "It is free and there is no sign-up."],
  [
    "Are there right answers?",
    "No. There is no score. The point is to notice what you think and what would change your mind.",
  ],
  [
    "Where does my writing go?",
    "Autosave is on by default and stores writing as plain text in your browser and on the server, where the site owner can read it. You can turn it off. Voice recordings are not uploaded.",
  ],
];
const escape = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const json = (data) =>
  '<script type="application/ld+json">' +
  JSON.stringify(data).replace(/</g, "\\u003c") +
  "</script>";

export function buildPages(topics) {
  const css = readFileSync("web/site.css", "utf8");
  const pages = Object.entries(topics).map(([name, cards]) => ({
    name,
    cards,
    path: "/questions/" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "/",
  }));
  const links = (current) =>
    "<p>" +
    pages
      .filter((p) => p.name !== current)
      .map((p) => `<a href="${p.path}">${escape(p.name)} questions</a>`)
      .join(" · ") +
    "</p>";
  function write(path, title, description, body, data) {
    mkdirSync("dist/public" + path, { recursive: true });
    writeFileSync(
      "dist/public" + path + "index.html",
      `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${site + path}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${site + path}">
<meta property="og:image" content="${site}/og.png">
<meta name="twitter:card" content="summary_large_image">
${json(data)}
<style>${css}
.doc{max-width:720px;margin:0 auto;padding:40px 0;line-height:1.6}
.doc h1{font-size:clamp(2rem,6vw,3rem);line-height:1.1}
.doc li{margin:0 0 14px}
.doc a{font:inherit;text-decoration:underline}
</style>
</head>
<body>
<header><a class="brand" href="/">Original Thoughts <strong>Only.</strong></a><a href="/questions/">All topics</a></header>
<main class="doc">${body}</main>
</body>
</html>
`,
    );
  }
  for (const { name, cards, path } of pages) {
    const title = `${cards.length} ${name.toLowerCase()} questions and statements to make you think`;
    write(
      path,
      title + " · Original Thoughts Only",
      `${title}. Answer one without AI or Google, then try a twist. Free, no sign-up.`,
      `<h1>${escape(title)}</h1><p>Pick one and answer in your own words, without AI or Google. Each question opens with a twist waiting after your first answer.</p><ol>` +
        cards
          .map(([q, twist]) => {
            const hash = encodeURIComponent(JSON.stringify([q, twist]));
            return `<li><a rel="nofollow" href="/#${hash}">${escape(q)}</a></li>`;
          })
          .join("") +
        "</ol><h2>More topics</h2>" +
        links(name),
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: title,
        itemListElement: cards.map(([q], i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: q,
        })),
      },
    );
  }
  write(
    "/questions/",
    "Thinking questions by topic · Original Thoughts Only",
    "Open-ended questions to think through without AI or Google, sorted by topic, with answers to common questions.",
    "<h1>Thinking questions by topic</h1>" +
      links() +
      faq
        .map(([q, a]) => `<h2>${escape(q)}</h2><p>${escape(a)}</p>`)
        .join(""),
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq.map(([name, text]) => ({
        "@type": "Question",
        name,
        acceptedAnswer: { "@type": "Answer", text },
      })),
    },
  );
  const paths = ["/", "/questions/", ...pages.map((p) => p.path)];
  writeFileSync(
    "dist/public/sitemap.xml",
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      paths.map((p) => `  <url><loc>${site + p}</loc></url>`).join("\n") +
      "\n</urlset>\n",
  );
  const llms = readFileSync("web/public/llms.txt", "utf8");
  writeFileSync(
    "dist/public/llms.txt",
    llms +
      pages.map((p) => `- [${p.name} questions](${site + p.path})`).join("\n") +
      "\n",
  );
}
