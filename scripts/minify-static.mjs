import { readFile, readdir, writeFile } from "node:fs/promises";
import { transform } from "esbuild";
import { parse } from "parse5";

const root = new URL("../", import.meta.url);
const pageDirectories = ["", "es/", "fr/", "industries/", "locations/", "resources/", "swot-analysis-business-plan/"];
const cache = new Map();

function minify(source, loader) {
  const key = loader + ":" + source;
  if (!cache.has(key)) {
    cache.set(key, transform(source, {
      loader,
      minifyWhitespace: true,
      legalComments: "inline",
      supported: loader === "js" ? { "inline-script": false } : { "inline-style": false }
    }).then(({ code }) => code.trim()));
  }
  return cache.get(key);
}

function* inlineAssets(node) {
  const location = node.sourceCodeLocation;
  if (location?.startTag && location.endTag) {
    const type = node.attrs?.find(attribute => attribute.name === "type")?.value.toLowerCase();
    if (node.tagName === "style" && (!type || type === "text/css")) {
      yield { location, loader: "css" };
    }
    if (node.tagName === "script" && (!type || type === "text/javascript" || type === "module")
        && !node.attrs.some(attribute => attribute.name === "src")) {
      yield { location, loader: "js" };
    }
  }
  for (const child of node.childNodes ?? []) yield* inlineAssets(child);
}

async function minifyPage(file) {
  const source = await readFile(file, "utf8");
  // Patch only the raw-text payloads so authored HTML and structured data stay intact.
  const replacements = [];
  for (const { location, loader } of inlineAssets(parse(source, { sourceCodeLocationInfo: true }))) {
    const start = location.startTag.endOffset;
    const end = location.endTag.startOffset;
    const original = source.slice(start, end);
    const compact = await minify(original, loader);
    if (compact.length < original.length) replacements.push({ start, end, compact });
  }
  let result = source;
  for (const { start, end, compact } of replacements.reverse()) {
    result = result.slice(0, start) + compact + result.slice(end);
  }
  if (result !== source) await writeFile(file, result);
}

let pages = 0;
for (const directory of pageDirectories) {
  const path = new URL(directory || "./", root);
  for (const file of await readdir(path, { recursive: Boolean(directory) })) {
    if (!file.endsWith(".html")) continue;
    await minifyPage(new URL(file, path));
    pages++;
  }
}
console.log(`Minified inline CSS and JavaScript across ${pages} static pages.`);
