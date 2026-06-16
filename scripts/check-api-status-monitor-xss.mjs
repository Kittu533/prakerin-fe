import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";

const __dirname = dirname(fileURLToPath(import.meta.url));
const monitorPath = join(__dirname, "..", "public", "api-status-monitor.html");
const source = readFileSync(monitorPath, "utf8");

const dangerousSinks = [
  /\.innerHTML\s*=/,
  /\.outerHTML\s*=/,
  /insertAdjacentHTML\s*\(/,
  /document\.write\s*\(/,
];

if (dangerousSinks.some((pattern) => pattern.test(source))) {
  throw new Error("api-status-monitor must not use HTML parsing sinks");
}

if (!source.includes("createElement") || !source.includes("textContent")) {
  throw new Error("api-status-monitor should render logs with DOM nodes and textContent");
}

if (!/appendFooterNote\(`Gagal mengambil data:/.test(source)) {
  throw new Error("failed fetch messages must use the textContent-backed footer renderer");
}

if (!/http-equiv=["']Content-Security-Policy["']/i.test(source)) {
  throw new Error("api-status-monitor must define a Content-Security-Policy");
}

const csp = source.match(
  /http-equiv=["']Content-Security-Policy["'][^>]*content="([^"]+)"/i,
)?.[1];
const inlineScripts = [...source.matchAll(/<script>([\s\S]*?)<\/script>/gi)];

for (const [, script] of inlineScripts) {
  const hash = `sha256-${createHash("sha256").update(script).digest("base64")}`;
  if (!csp?.includes(`'${hash}'`)) {
    throw new Error(`Content-Security-Policy is missing inline script hash ${hash}`);
  }
}

console.log("api-status-monitor XSS sink check passed");
