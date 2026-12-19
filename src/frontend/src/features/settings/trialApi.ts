import type { components } from "../../shared/api.generated";
import tr from "../../shared/tr.json";
export type Trial = components["schemas"]["TrialDto"];
export async function request(method: "GET" | "POST", signal?: AbortSignal): Promise<Trial | null> {
  const response = await fetch(new URL("/api/v1/trial", location.origin), {
    method,
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(15000)])
      : AbortSignal.timeout(15000),
    headers: method === "POST" ? { "X-Trial-Action": "create" } : {},
  });
  if (!response.ok)
    throw new Error(
      response.status === 403 ? tr.denied : response.status === 400 ? tr.invalid : tr.offline,
    );
  const result: components["schemas"]["TrialResult"] = await response.json();
  const row = result?.trial;
  if (row === null && method === "GET") return null;
  if (
    !row ||
    typeof row.id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(row.id) ||
    typeof row.createdAt !== "string" ||
    !Number.isFinite(Date.parse(row.createdAt))
  )
    throw new Error(tr.invalid);
  return row;
}
