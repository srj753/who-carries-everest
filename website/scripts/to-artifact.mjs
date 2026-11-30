// Turns Vite's single-file build into the page fragment the artifact host expects:
// no doctype/html/head/body wrappers, <title> first.
import { readFileSync, writeFileSync } from "node:fs";

const html = readFileSync("dist/index.html", "utf8");
const head = html.match(/<head>([\s\S]*?)<\/head>/)[1];
const body = html.match(/<body>([\s\S]*?)<\/body>/)[1];
const title = head.match(/<title>[\s\S]*?<\/title>/)[0];
const rest = head
  .replace(title, "")
  .replace(/<meta charset[^>]*>/, "")
  .replace(/<meta name="viewport"[^>]*>/, "")
  .trim();
// module scripts run deferred; keep app script after the root div
const appScripts = [...rest.matchAll(/<script type="module"[\s\S]*?<\/script>/g)].map((m) => m[0]);
const headless = appScripts.reduce((s, sc) => s.replace(sc, ""), rest);
const out = `${title}\n${headless}\n${body.trim()}\n${appScripts.join("\n")}\n`;
writeFileSync("dist/who-carries-everest.html", out);
console.log("artifact page:", out.length, "bytes");
