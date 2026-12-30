// Take-a-side statements live in web/statements/<topic>.txt, one "statement|twist" per line.
import { readFileSync, readdirSync } from "node:fs";

export function statementsScript() {
  const statements = {};
  for (const file of readdirSync("web/statements").sort()) {
    const topic = file[0].toUpperCase() + file.slice(1, -".txt".length);
    statements[topic] = readFileSync("web/statements/" + file, "utf8")
      .trim()
      .split("\n")
      .map((line) => line.split("|"));
  }
  return "const statements=" + JSON.stringify(statements) + ";";
}
