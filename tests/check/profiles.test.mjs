import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
for (const fast of [true, false])
  for (const fail of [false, true]) {
    test((fast ? "fast" : "full") + (fail ? " hata" : " başarı"), () => {
      const root = mkdtempSync(join(tmpdir(), "it-profile-"));
      try {
        const dir = join(root, "scripts");
        mkdirSync(dir);
        copyFileSync("scripts/check", join(dir, "check"));
        writeFileSync(join(root, "user"), "koru");
        const probe = (name, bad) =>
          name +
          ": trap 'rm -f temporary' EXIT; touch temporary; echo " +
          name.split(" ")[0] +
          " >> report; exit " +
          (bad ? 9 : 0);
        writeFileSync(
          join(dir, "check.conf"),
          [
            probe("first [fast]", fast && fail),
            probe("second", !fast && fail),
            probe("end [fast]", false),
          ].join("\n") + "\n",
        );
        const r = spawnSync(
          "sh",
          [join(dir, "check"), ...(fast ? ["--fast"] : [])],
          { cwd: root, encoding: "utf8" },
        );
        assert.equal(r.status, fail ? 1 : 0);
        assert.match(
          r.stdout + r.stderr,
          fail ? /CHECK FAILED/ : /CHECK GREEN/,
        );
        assert.equal(
          readFileSync(join(root, "report"), "utf8"),
          "first\n" + (fast ? "" : "second\n") + (fail ? "" : "end\n"),
        );
        assert.equal(readFileSync(join(root, "user"), "utf8"), "koru");
        assert.equal(existsSync(join(root, "temporary")), false);
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    });
  }

for (const existing of [false, true]) {
  test("0755 izinli sır dizinini reddeder, mevcut kurulum: " + existing, () => {
    const root = mkdtempSync(join(tmpdir(), "it-secret-"));
    try {
      chmodSync(root, 0o755);
      if (existing) writeFileSync(join(root, "proxy.env"), "koru");
      const r = spawnSync("sh", ["deploy/docker/local.sh", "config"], {
        env: { ...process.env, TRIAL_HOME: root },
        encoding: "utf8",
      });
      assert.equal(r.status, 1);
      assert.match(r.stderr, /TRIAL_HOME.*0700/);
      assert.equal(existsSync(join(root, "api")), false);
      if (existing)
        assert.equal(readFileSync(join(root, "proxy.env"), "utf8"), "koru");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}

for (const fail of ["mktemp", "node"]) {
  test("performans kurulumu güvenli durur: " + fail, () => {
    const root = mkdtempSync(join(tmpdir(), "it-perf-"));
    try {
      const stub = (name, body) =>
        writeFileSync(join(root, name), "#!/bin/sh\n" + body + "\n", {
          mode: 0o755,
        });
      stub(
        "mktemp",
        fail === "mktemp"
          ? "exit 17"
          : 'mkdir "$HOME/work" && echo "$HOME/work"',
      );
      stub("node", "exit 18");
      stub("docker", 'touch "$HOME/docker-called"; exit 19');
      const r = spawnSync("sh", ["tests/performance/run.sh"], {
        env: {
          ...process.env,
          HOME: root,
          PATH: root + ":" + process.env.PATH,
        },
      });
      assert.equal(r.status, fail === "mktemp" ? 17 : 18);
      for (const f of ["work", "docker-called", ".it-inventory"])
        assert.equal(existsSync(join(root, f)), false);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}

test("50597039351: tarayıcı çalışırken Testcontainers ağ temizliği beklemez", () => {
  const root = mkdtempSync(join(tmpdir(), "it-network-"));
  try {
    const dir = join(root, "scripts");
    mkdirSync(dir);
    copyFileSync("scripts/check", join(dir, "check"));
    // Ryuk, entegrasyon komutu döndükten sonra da ağ arayüzünü kaldırabilir.
    // Gerçek profil sırasını koru ve temizliğin geciktiği durumu modelle.
    const steps = readFileSync("scripts/check.conf", "utf8")
      .split("\n")
      .filter((line) => /^(integration|e2e):/.test(line))
      .map((line) =>
        line.startsWith("integration:")
          ? "integration: touch cleanup-pending"
          : "e2e: test ! -e cleanup-pending && touch browser-finished",
      );
    writeFileSync(join(dir, "check.conf"), steps.join("\n") + "\n");
    const result = spawnSync("sh", [join(dir, "check")], {
      cwd: root,
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.ok(existsSync(join(root, "browser-finished")));
    assert.ok(existsSync(join(root, "cleanup-pending")));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
