import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { createServer } from "node:net";
export async function stack() {
  const port = await new Promise<number>((ok, fail) => {
    const socket = createServer();
    socket.on("error", fail);
    socket.listen(0, "127.0.0.1", () => {
      const addr = socket.address();
      if (addr && typeof addr !== "string") socket.close(() => ok(addr.port));
    });
  });
  const dir = mkdtempSync(join(tmpdir(), "it-e2e-"));
  const cwd = resolve("../..");
  const env = {
    ...process.env,
    TRIAL_HOME: dir,
    SYNTHETIC_ACCESS_ENABLED: "true",
    TRIAL_PORT: String(port),
    COMPOSE_PROJECT_NAME: "trialtest" + randomUUID(),
  };
  const base = "https://127.0.0.1:" + port;
  const compose = (...args: string[]) =>
    execFileSync(
      "docker",
      ["compose", "-f", "deploy/docker/compose.yaml", ...args],
      {
        env,
        cwd,
        encoding: "utf8",
        timeout: 30000,
      },
    );
  // Yalnız bu koşuya ait konteynerleri kapat. Bir hata diğer kaynakları bırakmasın.
  function shutdown(final: boolean) {
    const errors: unknown[] = [];
    for (const service of ["web", "api", "db"]) {
      try {
        compose("stop", "--timeout", "10", service);
      } catch (error) {
        errors.push(error);
      }
    }
    try {
      compose("rm", "--force", "--stop");
    } catch (error) {
      errors.push(error);
    }
    if (final) {
      try {
        compose("down", "--timeout", "10", "--volumes", "--rmi", "local");
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length)
      throw new AggregateError(
        errors,
        "Test ortamı kapatılamadı: " + env.COMPOSE_PROJECT_NAME,
      );
  }
  function up() {
    execFileSync("deploy/docker/local.sh", ["up"], {
      env,
      cwd,
      timeout: 350000,
    });
    execFileSync(
      "curl",
      [
        "--cacert",
        join(dir, "ca.crt"),
        "--retry",
        "8",
        "--retry-delay",
        "1",
        "--retry-all-errors",
        "--max-time",
        "5",
        "-fsS",
        base + "/api/v1/trial",
      ],
      { env, cwd },
    );
  }
  return {
    base,
    privilegedAccount: () => {
      const secrets = readFileSync(
        join(dir, "api", "synthetic-users"),
        "utf8",
      ).split("\n");
      return {
        account: "kuzey-bt",
        password: secrets[2],
        authenticator: secrets[6],
      };
    },
    up,
    count: () =>
      compose(
        "exec",
        "-T",
        "db",
        "psql",
        "-U",
        "postgres",
        "-d",
        "trial",
        "-Atc",
        "select count(*) from trial",
      ).trim(),
    restart: () => {
      shutdown(false);
      up();
    },
    close: () => {
      try {
        if (existsSync(join(dir, "proxy.env"))) shutdown(true);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}
