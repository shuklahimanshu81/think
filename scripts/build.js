import { readFileSync as read, writeFileSync } from "node:fs";
let html = read("web/index.html", "utf8");
for (const name of ["feed", "app"])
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
