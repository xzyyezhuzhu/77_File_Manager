const fs = require("node:fs");
const zlib = require("node:zlib");
const esbuild = require("esbuild");
const icons = Object.assign({},
  require("./icons-1.json"),
  require("./icons-2.json"),
  require("./icons-3.json"),
  require("./icons-4.json"),
  require("./icons-5.json"),
  require("./icons-6.json"),
  require("./icons-7.json"),
  require("./icons-8.json"),
  require("./icons-9.json"),
  require("./icons-10.json")
);
// Share repeated SVG markup within small blocks without inflating the full library.
const names = Object.keys(icons);
const packed = [];
for (let i = 0; i < names.length; i += 32) {
  const paths = names.slice(i, i + 32);
  const content = JSON.stringify(paths.map(path => icons[path]));
  const data = zlib.brotliCompressSync(content, {
    params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 }
  });
  packed.push([paths, data.toString("base64")]);
}
const licenses = ["LICENSE", "NOTICE.txt", "LICENSE-VRP.txt"]
  .map(file => fs.readFileSync(file, "utf8")).join("\n");
esbuild.build({
  entryPoints: ["entry.js"], bundle: true, platform: "node", target: "es2021",
  external: ["obsidian", "electron"], loader: {".wasm": "binary", ".css": "text"},
  nodePaths: (process.env.NODE_PATH || "").split(require("node:path").delimiter).filter(Boolean),
  outfile: "main.js", footer: {js: "/*\n" + licenses.replaceAll("*/", "* /") + "\n*/"},
  plugins: [{
    name: "pack-icons",
    setup(build) {
      build.onResolve({filter: /^\.\/packed-icons\.json$/}, () => ({path: "icons", namespace: "packed"}));
      build.onLoad({filter: /.*/, namespace: "packed"}, () => ({contents: JSON.stringify(packed), loader: "json"}));
    }
  }]
}).catch(() => process.exitCode = 1);
