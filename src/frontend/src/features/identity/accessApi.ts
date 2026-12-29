import type { components } from "../../shared/api.generated";

export class AccessError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super("Erişim isteği tamamlanamadı.");
  }
}

async function request<T>(path: string, method = "GET", body?: unknown) {
  const response = await fetch("/api/v1/" + path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    ...(method === "POST" && {
      headers: {
        "X-Inventory-Action": "submit",
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  });
  if (!response.ok) {
    const problem = (await response.json().catch(() => null)) as {
      code?: string;
    } | null;
    throw new AccessError(response.status, problem?.code);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

type Schemas = components["schemas"];

export const accessApi = {
  signIn: (account: string, password: string) =>
    request<Schemas["SignInResponse"]>("identity/sign-in", "POST", {
      account,
      password,
    }),
  verify: (code: string) =>
    request<Schemas["SignInResponse"]>("identity/verification", "POST", { code }),
  inventory: () => request<Schemas["InventoryPreview"]>("inventory-preview"),
  signOut: () => request<void>("identity/sign-out", "POST"),
};
