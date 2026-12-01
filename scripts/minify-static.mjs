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

function* elements(node) {
  if (node.sourceCodeLocation?.startTag) yield node;
  for (const child of node.childNodes ?? []) yield* elements(child);
  if (node.content) yield* elements(node.content);
}

function inlineLoader(node) {
  const type = node.attrs.find(attribute => attribute.name === "type")?.value.toLowerCase();
  if (node.tagName === "style" && (!type || type === "text/css")) return "css";
  if (node.tagName === "script" && (!type || type === "text/javascript" || type === "module")
      && !node.attrs.some(attribute => attribute.name === "src")) return "js";
}

function calendlyAttributes(node, replacements) {
  const href = node.attrs.find(attribute => attribute.name === "href")?.value;
  if (!href || !/^(?:https?:)?\/\//i.test(href.trim())) return;
  const url = URL.parse(href, "https://thebizplans.com/");
  if (!url || (url.hostname !== "calendly.com" && !url.hostname.endsWith(".calendly.com"))) return;

  const location = node.sourceCodeLocation.startTag;
  let missing = "";
  for (const [name, value] of [["target", "_blank"], ["rel", "noopener"]]) {
    const existing = node.attrs.find(attribute => attribute.name === name);
    const markup = `${name}="${value}"`;
    if (!existing) {
      missing += ` ${markup}`;
    } else if (existing.value !== value) {
      const { startOffset, endOffset } = location.attrs[name];
      replacements.push({ start: startOffset, end: endOffset, compact: markup });
    }
  }
  if (missing) {
    const end = location.endOffset - 1;
    replacements.push({ start: end, end, compact: missing });
  }
}

async function minifyPage(file) {
  const source = await readFile(file, "utf8");
  // Patch source offsets to preserve authored formatting and structured data.
  const replacements = [];
  const document = parse(source, { sourceCodeLocationInfo: true });
  for (const node of elements(document)) {
    if (node.tagName === "a") calendlyAttributes(node, replacements);
    const location = node.sourceCodeLocation;
    const loader = location.endTag && inlineLoader(node);
    if (!loader) continue;
    const start = location.startTag.endOffset;
    const end = location.endTag.startOffset;
    const original = source.slice(start, end);
    const compact = await minify(original, loader);
    if (compact.length < original.length) replacements.push({ start, end, compact });
  }
  let result = source;
  for (const { start, end, compact } of replacements.sort((left, right) => right.start - left.start)) {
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
