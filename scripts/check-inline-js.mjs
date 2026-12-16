import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const scripts = [...html.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/gi)];

if (!scripts.length) {
  throw new Error("No inline scripts found in index.html");
}

for (let index = 0; index < scripts.length; index += 1) {
  try {
    new Function(scripts[index][1]);
  } catch (error) {
    throw new Error(`Inline script ${index + 1} failed syntax validation: ${error.message}`);
  }
}

console.log(`Validated ${scripts.length} inline script(s) in index.html`);
