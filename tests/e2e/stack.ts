import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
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
    TRIAL_PORT: String(port),
    COMPOSE_PROJECT_NAME: "trialtest" + port,
  };
  const base = "https://127.0.0.1:" + port;
  const compose = (...args: string[]) =>
    execFileSync(
      "docker",
      ["compose", "-f", "deploy/docker/compose.yaml", ...args],
      { env, cwd, encoding: "utf8", timeout: 150000 },
    );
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
      compose("down");
      up();
    },
    close: () => {
      if (existsSync(join(dir, "proxy.env")))
        compose("down", "--volumes", "--rmi", "local");
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
