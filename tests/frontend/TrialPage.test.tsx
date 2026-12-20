import { expect, it } from "vitest";
import { screen, render, fireEvent } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import axe from "axe-core";
import { server } from "./setup";
import { TrialPage } from "../../src/frontend/src/features/settings/TrialPage";
const url = "https://127.0.0.1:8443/api/v1/trial";
const trial = {
  id: "01949347-7878-789a-babc-0123456789ab",
  createdAt: "2026-01-01T00:00:00Z",
};
function start() {
  document.title = "IT Envanter";
  document.documentElement.lang = "tr";
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TrialPage />
    </QueryClientProvider>,
  );
}
it("boş okuma ve tek yazma", async () => {
  let count = 0;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.get(url, () => HttpResponse.json({ trial: null })),
    http.post(url, async ({ request }) => {
      count++;
      expect(request.headers.get("X-Trial-Action")).toBe("create");
      await gate;
      return HttpResponse.json({ trial });
    }),
  );
  start();
  expect(screen.getByRole("button").getAttribute("aria-disabled")).toBe("true");
  const button = await screen.findByRole("button", {
    name: "Deneme kaydı oluştur",
  });
  expect(screen.queryByRole("textbox")).toBeNull();
  button.focus();
  expect(document.activeElement).toBe(button);
  expect(
    (await axe.run(document, { runOnly: ["wcag2a", "wcag21a"] })).violations,
  ).toEqual([]);
  fireEvent.click(button);
  fireEvent.click(button);
  await screen.findByRole("heading", { name: "Kayıt oluşturuluyor…" });
  fireEvent.click(button);
  release();
  await screen.findByText(trial.id);
  expect(count).toBe(1);
  fireEvent.click(
    screen.getByRole("button", { name: "Kaydı yeniden kontrol et" }),
  );
  await screen.findByText("Henüz deneme kaydı yok");
});
it("yanıt kaybında yeniden okur", async () => {
  let stored = false;
  let attempts = 0;
  server.use(
    http.get(url, () => HttpResponse.json({ trial: stored ? trial : null })),
    http.post(url, () => {
      attempts++;
      stored = true;
      return HttpResponse.error();
    }),
  );
  start();
  fireEvent.click(
    await screen.findByRole("button", { name: "Deneme kaydı oluştur" }),
  );
  fireEvent.click(await screen.findByRole("button", { name: "Yeniden dene" }));
  await screen.findByText(trial.id);
  expect(attempts).toBe(1);
});
it.each([400, 403, 503, 200])(
  "hatalı yanıtı boş kayıt saymaz %i",
  async (status) => {
    server.use(
      http.get(url, () => HttpResponse.json({ detail: "private" }, { status })),
    );
    start();
    await screen.findByRole("button", { name: "Yeniden dene" });
    expect(document.body.textContent).not.toContain("private");
    expect(screen.queryByText("Henüz deneme kaydı yok")).toBeNull();
  },
);

it("çevrimdışıyken yerel okumayı, yeniden denemeyi ve yazmayı bekletmez", async () => {
  const previous = onlineManager.isOnline();
  let reads = 0;
  let writes = 0;
  server.use(
    http.get(url, () =>
      ++reads === 1 ? HttpResponse.error() : HttpResponse.json({ trial: null }),
    ),
    http.post(url, () => {
      writes++;
      return HttpResponse.json({ trial });
    }),
  );
  try {
    onlineManager.setOnline(false);
    start();
    fireEvent.click(
      await screen.findByRole("button", { name: "Yeniden dene" }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Deneme kaydı oluştur" }),
    );
    await screen.findByText(trial.id);
    expect(reads).toBe(2);
    expect(writes).toBe(1);
  } finally {
    onlineManager.setOnline(previous);
  }
});
