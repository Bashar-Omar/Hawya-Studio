import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { extname, relative, resolve, sep } from "node:path";

const DIST_DIR = resolve("dist");
const SERVICE_WORKER_PATH = resolve(DIST_DIR, "sw.js");
const MANIFEST_PATH = resolve(DIST_DIR, "manifest.webmanifest");
const PRECACHE_EXTENSIONS = new Set([
  ".css",
  ".js",
  ".png",
  ".jpg",
  ".jpeg",
  ".svg",
  ".webp",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
]);

function normalizeBasePath(value) {
  const trimmed = value.trim();
  if (!trimmed || trimmed === "/") return "/";
  if (!trimmed.startsWith("/")) {
    throw new Error(`PWA base path must start with "/": ${value}`);
  }
  if (trimmed.includes("..") || trimmed.includes("#") || trimmed.includes("?")) {
    throw new Error(`PWA base path is not safe: ${value}`);
  }
  return `${trimmed.replace(/\/+$/, "")}/`;
}

const basePath = normalizeBasePath(process.argv[2] ?? "/");

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const absolute = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(absolute)));
    else if (entry.isFile()) files.push(absolute);
  }
  return files;
}

function withBase(pathname) {
  const relativePath = pathname.replace(/^\/+/, "");
  return basePath === "/" ? `/${relativePath}` : `${basePath}${relativePath}`;
}

function webPath(absolutePath) {
  return withBase(relative(DIST_DIR, absolutePath).split(sep).join("/"));
}

const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
manifest.start_url = basePath;
manifest.scope = basePath;
manifest.icons = (manifest.icons ?? []).map((icon) => ({
  ...icon,
  src: withBase(icon.src ?? ""),
}));
await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

const buildFiles = (await walk(DIST_DIR))
  .filter((path) => PRECACHE_EXTENSIONS.has(extname(path).toLowerCase()))
  .map(webPath)
  // Only the app shell belongs in offline storage. Exclude social cards and other public files.
  .filter((url) => url.startsWith(withBase("assets/")) || url.startsWith(withBase("icons/")));
const indexPath = withBase("index.html");
const shellAssets = [basePath, indexPath, withBase("manifest.webmanifest"), ...buildFiles]
  .filter((value, index, values) => values.indexOf(value) === index)
  .sort();
// Stable paths such as index.html and the bundled sample fonts can change between builds.
const fingerprint = createHash("sha256").update(shellAssets.join("\n"));
for (const url of shellAssets) {
  if (url === basePath) continue;
  const bytes = await readFile(resolve(DIST_DIR, url.slice(basePath.length)));
  fingerprint.update(createHash("sha256").update(bytes).digest());
}
const version = fingerprint.digest("hex").slice(0, 16);

const source = `const CACHE_PREFIX = "hawya-shell-";
const CACHE_NAME = CACHE_PREFIX + ${JSON.stringify(version)};
const BASE_PATH = ${JSON.stringify(basePath)};
const INDEX_PATH = ${JSON.stringify(indexPath)};
const APP_SHELL = ${JSON.stringify(shellAssets)};
const APP_SHELL_PATHS = new Set(APP_SHELL);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE_PATH)) return;

  if (request.mode === "navigate") {
    event.respondWith(caches
      .match(INDEX_PATH, { ignoreSearch: true, ignoreVary: true })
      .then((cached) => cached ?? fetch(request)));
    return;
  }

  if (!APP_SHELL_PATHS.has(url.pathname)) return;
  event.respondWith(
    caches
      .match(request, { ignoreSearch: true, ignoreVary: true })
      .then((cached) => cached ?? fetch(request)),
  );
});
`;

await writeFile(SERVICE_WORKER_PATH, source, "utf8");
console.log(
  `Generated ${webPath(SERVICE_WORKER_PATH)} with ${shellAssets.length} offline assets for base ${basePath}.`,
);
