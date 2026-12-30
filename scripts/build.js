import { cpSync, mkdirSync, readFileSync as read, writeFileSync } from "node:fs";
import { buildPages } from "./pages.js";
import { statementsScript } from "./statements.js";
let html = read("web/index.html", "utf8");
html = html.replace(
  /<link rel="stylesheet" href="site.css"\s*\/?>/,
  () => "<style>" + read("web/site.css", "utf8") + "</style>",
);
const statements = statementsScript();
html = html.replace(
  '<script src="questions.js"></script>',
  () => "<script>" + statements + '</script><script src="questions.js"></script>',
);
for (const name of ["notebook", "art", "questions", "feed", "app"])
  html = html.replace(
    '<script src="' + name + '.js"></script>',
    () => "<script>" + read("web/" + name + ".js", "utf8") + "</script>",
  );
const { topics } = new Function(
  statements + read("web/questions.js", "utf8") + "; return { topics };",
)();
const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const intro =
  "<h1>Let’s get you thinking.</h1><p>Your own answer, not one borrowed from a post, a friend, Google or AI.</p><p>Original Thoughts Only is a free private thinking exercise. Choose a question, write or speak your own answer, then respond to a twist that changes one detail. There’s no score and no sign-up.</p>";
const list = Object.entries(topics)
  .map(
    ([topic, cards]) =>
      "<h2>" +
      escape(topic) +
      " questions</h2><ul>" +
      cards
        .slice(0, 20)
        .map(([q]) => "<li>" + escape(q) + "</li>").join("") +
      "</ul>",
  )
  .join("");
html = html.replace("<!--static-->", () => intro + list);
writeFileSync(
  "dist/server/index.js",
  "const page=" +
    JSON.stringify(html) +
    ";\n" +
    read("worker/index.js", "utf8"),
);
// Static copy of the page for Netlify, which has no signed-in visitor scope.
mkdirSync("dist/public", { recursive: true });
cpSync("web/public", "dist/public", { recursive: true });
writeFileSync(
  "dist/public/index.html",
  html
    .replace("__NOTEBOOK_SCOPE__", "guest")
    .replace(
      '<a href="/stats">Participation</a>\n    </footer>',
      '<a href="/questions/">Topics</a>\n      <a href="/stats">Participation</a>\n    </footer>',
    ),
);
buildPages(topics);
