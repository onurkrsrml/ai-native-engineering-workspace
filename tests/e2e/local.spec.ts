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
            (el) => el.scrollWidth <= el.clientWidth + 1,
          ),
        ),
      ).toBe(true);
      await page.getByRole("button").focus();
      await expect(page.getByRole("button")).toBeFocused();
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
  await page.goto(app.base);
  await expect(page.getByText("IT Envanter", { exact: true })).toBeVisible();
  await expect(page.getByText("v0.1.0")).toBeVisible();
  await verify("busy");
  release();
  await verify("empty");
  expect(app.count()).toBe("0");
  let id = "";
  await page.route(
    path,
    async (route) => {
      const response = await route.fetch();
      expect(response.ok()).toBeTruthy();
      id = (await response.json()).trial.id;
      await route.abort();
    },
    { times: 1 },
  );
  await page.keyboard.press("Enter");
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
