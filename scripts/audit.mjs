import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const result = JSON.parse(
  execFileSync(
    "dotnet",
    [
      "package",
      "list",
      "--project",
      "ITInventory.slnx",
      "--include-transitive",
      "--vulnerable",
      "--no-restore",
      "--format",
      "json",
    ],
    { encoding: "utf8" },
  ),
);
if (!result.projects?.length) throw Error("NuGet raporu alınamadı");
for (const project of result.projects)
  for (const target of project.frameworks ?? [])
    for (const dep of [
      ...(target.topLevelPackages ?? []),
      ...(target.transitivePackages ?? []),
    ])
      for (const finding of dep.vulnerabilities ?? []) {
        console.log(dep.id, finding.severity, finding.advisoryurl);
        if (/high|critical/i.test(finding.severity)) process.exitCode = 1;
      }
