import { mkdirSync, readFileSync as read, writeFileSync } from "node:fs";
let html = read("web/index.html", "utf8");
html = html.replace(
  /<link rel="stylesheet" href="site.css"\s*\/?>/,
  () => "<style>" + read("web/site.css", "utf8") + "</style>",
);
for (const name of ["notebook", "art", "questions", "feed", "app"])
  html = html.replace(
    '<script src="' + name + '.js"></script>',
    () => "<script>" + read("web/" + name + ".js", "utf8") + "</script>",
  );
writeFileSync(
  "dist/server/index.js",
  "const page=" +
    JSON.stringify(html) +
    ";\n" +
    read("worker/index.js", "utf8"),
);
// Static copy of the page for Netlify, which has no signed-in visitor scope.
mkdirSync("dist/public", { recursive: true });
writeFileSync(
  "dist/public/index.html",
  html.replace("__NOTEBOOK_SCOPE__", "guest"),
);
