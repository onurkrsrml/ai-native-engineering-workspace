import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { strictEqual } from "node:assert";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const run = (exe, args) => execFileSync(exe, args, { stdio: "inherit" });
const action = process.argv[2];
if (["unit", "integration", "architecture"].includes(action)) {
  const dir = "artifacts/" + action;
  rmSync(dir, { recursive: true, force: true });
  const filter = {
    integration: "Category=Integration",
    unit: "Category!=Integration&FullyQualifiedName!~.ArchitectureTests.",
    architecture:
      "Category!=Integration&FullyQualifiedName~.ArchitectureTests.",
  }[action];
  run("dotnet", [
    "test",
    "ITInventory.slnx",
    "--no-build",
    "--disable-build-servers",
    "--filter",
    filter,
    "--results-directory",
    dir,
    "--logger",
    "trx;LogFileName=report.trx",
    ...(action === "architecture" ? [] : ["--collect:XPlat Code Coverage"]),
  ]);
  const report = readFileSync(dir + "/report.trx", "utf8");
  if (!/<Counters[^>]* executed="[1-9]/.test(report))
    throw Error("Test çalışmadı: " + action);
} else if (action === "contract") {
  const dir = mkdtempSync(join(tmpdir(), "it-contract-"));
  try {
    const spec = join(dir, "api.json"),
      types = join(dir, "api.ts");
    run("dotnet", [
      "src/backend/ITInventory.WebAPI/bin/Debug/net10.0/ITInventory.WebAPI.dll",
      "export",
      spec,
    ]);
    strictEqual(
      readFileSync(spec, "utf8"),
      readFileSync("contracts/openapi.v1.json", "utf8"),
    );
    run("tools/openapi/node_modules/.bin/openapi-typescript", [
      spec,
      "-o",
      types,
    ]);
    run("src/frontend/node_modules/.bin/prettier", [
      "--config",
      "src/frontend/.prettierrc.json",
      "--write",
      types,
    ]);
    strictEqual(
      readFileSync(types, "utf8"),
      readFileSync("src/frontend/src/shared/api.generated.ts", "utf8"),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
} else throw Error("Bilinmeyen kontrol");
