import { fireEvent, render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, expect, it } from "vitest";
import { InventoryPage } from "../../src/frontend/src/features/asset/InventoryPage";
import { server } from "./setup";

const api = "https://127.0.0.1:8443/api/v1/";
const preview = api + "inventory-preview";
const content = "Kuzey kurumu deneme envanteri";
afterEach(() => history.replaceState(null, "", "/"));

it.each([
  ["session_required", false],
  ["session_expired", true],
] as const)("oturum yokken girişe döner %s", async (code, expired) => {
  history.replaceState(null, "", "/envanter");
  server.use(
    http.get(preview, () => HttpResponse.json({ code }, { status: 401 })),
  );
  render(<InventoryPage />);
  await screen.findByRole("heading", { name: "Oturum aç" });
  expect(location.pathname).toBe("/oturum-ac");
  expect(
    Boolean(screen.queryByText("Oturumunuz sona erdi. Yeniden giriş yapın.")),
  ).toBe(expired);
  expect(screen.queryByText(content)).toBeNull();
});

it("izin reddini gösterir ve çıkışa izin verir", async () => {
  server.use(
    http.get(preview, () => HttpResponse.json({}, { status: 403 })),
    http.post(
      api + "identity/sign-out",
      () => new HttpResponse(null, { status: 204 }),
    ),
  );
  render(<InventoryPage />);
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Envanteri görüntüleme izniniz yok.",
  );
  fireEvent.click(screen.getByRole("button", { name: "Oturumu kapat" }));
  await screen.findByRole("heading", { name: "Oturum aç" });
});

it("çıkış ve geri gezinmede korumalı içeriği temizler", async () => {
  let active = true;
  server.use(
    http.get(preview, () =>
      active
        ? HttpResponse.json({ content })
        : HttpResponse.json({ code: "session_required" }, { status: 401 }),
    ),
    http.post(api + "identity/sign-out", () => {
      active = false;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  render(<InventoryPage />);
  await screen.findByText(content);
  fireEvent.click(screen.getByRole("button", { name: "Oturumu kapat" }));
  await screen.findByRole("heading", { name: "Oturum aç" });
  expect(screen.queryByText(content)).toBeNull();
  window.dispatchEvent(new PopStateEvent("popstate"));
  await screen.findByRole("heading", { name: "Oturum aç" });
  expect(screen.queryByText(content)).toBeNull();
});

it("hizmet hatasında yeniden okur ve çıkış başarısızsa içeriği gizler", async () => {
  let reads = 0;
  server.use(
    http.get(preview, () =>
      ++reads === 1
        ? new HttpResponse(null, { status: 503 })
        : HttpResponse.json({ content }),
    ),
    http.post(api + "identity/sign-out", () => HttpResponse.error()),
  );
  render(<InventoryPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Yeniden dene" }));
  await screen.findByText(content);
  fireEvent.click(screen.getByRole("button", { name: "Oturumu kapat" }));
  await screen.findByRole("alert");
  expect(screen.queryByText(content)).toBeNull();
});
