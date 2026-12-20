import {
  test,
  expect,
} from "../../src/frontend/node_modules/@playwright/test/index.js";
import { stack } from "./stack";
import { readFileSync } from "node:fs";
// Chromium başlatılmadan önce Compose ağını kur.
let app: Awaited<ReturnType<typeof stack>> | undefined;
test.beforeAll(async () => {
  app = await stack();
  app.up();
});
test.afterAll(() => app?.close());

test("yerel kurulum, yanıt kaybı ve kalıcı tek kayıt", async ({ page }) => {
  if (!app) throw new Error("Test ortamı kurulamadı.");
  await page.clock.setFixedTime(new Date("2026-12-19T08:00:00Z"));
  await page.addInitScript(() => {
    let seed = 17;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  });
  const axe = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
  const verify = async (status: string) => {
    const section = page.locator("section");
    await expect(section).toHaveAttribute("data-status", status);
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() =>
          [...document.querySelectorAll("body,section,aside,button,dd")].every(
            (el) =>
              el.scrollWidth <= el.clientWidth + 1 &&
              el.scrollHeight <= el.clientHeight + 1,
          ),
        ),
      ).toBe(true);
      const button = page.getByRole("button");
      if (await button.evaluate((el) => el === document.activeElement)) {
        await page.keyboard.press("Shift+Tab");
        await expect(button).not.toBeFocused();
      }
      await page.keyboard.press("Tab");
      await expect(button).toBeFocused();
      await expect(button).toBeInViewport({ ratio: 1 });
      await expect(button).toHaveCSS("outline-style", "solid");
      await expect(button).toHaveCSS("outline-width", "3px");
      await expect(button).toHaveCSS("outline-color", "rgb(16, 91, 182)");
      const errors = await page.evaluate(async (source) => {
        const check = window as typeof window & {
          axe: {
            run: (
              doc: Document,
              opts: object,
            ) => Promise<{ violations: { id: string }[] }>;
          };
        };
        if (!check.axe) window.eval(source);
        return (
          await check.axe.run(document, {
            runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          })
        ).violations.map((v) => v.id);
      }, axe);
      expect(errors).toEqual([]);
    }
  };
  let release!: () => void;
  const wait = new Promise<void>((r) => {
    release = r;
  });
  const path = "**/api/v1/trial";
  await page.route(
    path,
    async (route) => {
      await wait;
      await route.continue();
    },
    { times: 1 },
  );
  // Docker ağ bildirimleri Chromium'un ilk gezinmesini kesebiliyor.
  // Yalnız ilk belgeyi gerçek HTTPS uç noktasından tek seferde al.
  // Statik dosyalar, API ve sonraki gezinmeler Chromium üzerinden devam eder.
  await page.route(
    app.base + "/",
    async (route) => {
      const response = await route.fetch({ maxRedirects: 0, maxRetries: 0 });
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain("text/html");
      await route.fulfill({ response });
    },
    { times: 1 },
  );
  await page.goto(app.base);
  await expect(page.getByText("IT Envanter", { exact: true })).toBeVisible();
  await expect(page.getByText("v0.1.0")).toBeVisible();
  await verify("busy");
  release();
  await verify("empty");
  expect(app.count()).toBe("0");
  let finishWrite!: () => void;
  const writing = new Promise<void>((resolve) => {
    finishWrite = resolve;
  });
  let id = "";
  await page.route(
    path,
    async (route) => {
      const response = await route.fetch();
      expect(response.ok()).toBeTruthy();
      id = (await response.json()).trial.id;
      await writing;
      await route.abort();
    },
    { times: 1 },
  );
  await page.keyboard.press("Enter");
  try {
    await expect(
      page.getByRole("heading", { name: "Kayıt oluşturuluyor…" }),
    ).toBeVisible();
    await verify("busy");
  } finally {
    finishWrite();
  }
  await verify("error");
  expect(app.count()).toBe("1");
  await page.getByRole("button", { name: "Yeniden dene" }).click();
  await verify("success");
  await expect(page.locator("code")).toHaveText(id);
  await page.reload();
  await expect(page.locator("code")).toHaveText(id);
  app.restart();
  await page.reload();
  await expect(page.locator("code")).toHaveText(id);
  expect(app.count()).toBe("1");
});
