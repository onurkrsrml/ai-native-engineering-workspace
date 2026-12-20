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
