import { readFileSync, globSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const { XMLParser } = createRequire(
  new URL("../src/frontend/package.json", import.meta.url),
)("fast-xml-parser");
const parse = new XMLParser({
  ignoreAttributes: false,
  isArray: (tag) => ["package", "class", "line"].includes(tag),
});
const groups = new Map();
for (const stage of ["unit", "integration"]) {
  const files = globSync("artifacts/" + stage + "/**/coverage.cobertura.xml");
  if (!files.length) throw Error(stage + " raporu yok");
  for (const report of files) {
    for (const pkg of parse.parse(readFileSync(report, "utf8")).coverage
      .packages.package) {
      const name = pkg["@_name"].replace("ITInventory.", "");
      if (!groups.has(name)) groups.set(name, new Map());
      for (const type of pkg.classes.class ?? []) {
        const file = type["@_filename"].replaceAll("\\", "/");
        // SDK OpenAPI üreticisinin obj çıktısını uygulama kaynaklarından ayrı raporla.
        const key = file.includes("/obj/") ? "SDK" : name;
        if (!groups.has(key)) groups.set(key, new Map());
        const lines = groups.get(key);
        for (const row of type.lines.line ?? []) {
          const id = file + ":" + row["@_number"];
          lines.set(id, lines.get(id) || Number(row["@_hits"]) > 0);
        }
      }
    }
  }
}
let total = 0,
  covered = 0;
function check(label, n, c, min) {
  console.log(label, c + "/" + n, ((100 * c) / n).toFixed(2) + "%");
  if (!n || !Number.isFinite(c) || 100 * c < n * min)
    throw Error(label + " kapsamı hedefin altında: " + min);
  total += n;
  covered += c;
}
if (groups.has("SDK"))
  console.log("SDK tarafından üretilen satırlar:", groups.get("SDK").size);
for (const [name, min] of Object.entries({
  Domain: 95,
  Application: 90,
  Persistence: 80,
  Infrastructure: 75,
  WebAPI: 80,
})) {
  const lines = groups.get(name);
  check(name, lines.size, [...lines.values()].filter(Boolean).length, min);
}
const summary = JSON.parse(
  readFileSync("src/frontend/coverage/coverage-summary.json", "utf8"),
);
for (const [ext, min] of [
  [".tsx", 80],
  [".ts", 85],
]) {
  const data = Object.entries(summary)
    .filter(([file]) => file.endsWith(ext))
    .map(([, v]) => v.lines);
  check(
    ext,
    data.reduce((n, v) => n + v.total, 0),
    data.reduce((n, v) => n + v.covered, 0),
    min,
  );
}
check("Toplam", total, covered, 85);
