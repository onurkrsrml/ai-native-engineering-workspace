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

const historyTest = test.extend({
  page: async (
    {
      playwright,
      contextOptions,
      locale,
      timezoneId,
      reducedMotion,
      ignoreHTTPSErrors,
    },
    use,
  ) => {
    const browser = await playwright.chromium.launch({
      channel: "chromium",
      ignoreDefaultArgs: ["--disable-back-forward-cache"],
    });
    try {
      await use(
        await browser.newPage({
          ...contextOptions,
          locale,
          timezoneId,
          reducedMotion,
          ignoreHTTPSErrors,
        }),
      );
    } finally {
      await browser.close();
    }
  },
});

const inventoryJourney = "klavyeyle doğrulama, kurum içeriği ve çıkış";
historyTest(inventoryJourney, async ({ page, request }) => {
  if (!app) throw new Error("Test ortamı kurulamadı.");
  const { createHmac } = await import("node:crypto");
  const account = app.privilegedAccount();
  const inventoryText = "Kuzey kurumu deneme envanteri";
  const content = page.getByText(inventoryText);
  await page.addInitScript((protectedText) => {
    window.addEventListener("pageshow", (event) => {
      if (!event.persisted) return;
      const restoredDocument = document.documentElement;
      restoredDocument.dataset.restoredFromHistory = "true";
      restoredDocument.dataset.inventoryPresentOnRestore = String(
        document.body.textContent.includes(protectedText),
      );
    });
  }, inventoryText);
  const axe = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
  const contrast = async () => {
    const violations = await page.evaluate(async (source) => {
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
          runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        })
      ).violations.map((violation) => violation.id);
    }, axe);
    expect(violations).toEqual([]);
  };
  await page.goto(app.base);
  await page.goto(app.base + "/envanter");
  await expect(page).toHaveURL(/\/oturum-ac$/);
  await contrast();
  const username = page.getByLabel("Kullanıcı adı");
  await page.keyboard.press("Tab");
  await expect(username).toBeFocused();
  await expect(username).toHaveCSS("outline-width", "3px");
  await page.keyboard.insertText(account.account);
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Parola")).toBeFocused();
  await page.keyboard.insertText(account.password);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Oturum aç" })).toBeFocused();
  await page.keyboard.press("Enter");

  const code = page.getByLabel("Doğrulama kodu");
  await expect(code).toBeFocused();
  await expect(code).toHaveCSS("outline-style", "solid");
  await contrast();
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...account.authenticator]
    .map((character) =>
      alphabet.indexOf(character).toString(2).padStart(5, "0"),
    )
    .join("");
  const secret = Buffer.from(
    bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)),
  );
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac("sha1", secret).update(counter).digest();
  const token = (
    (digest.readUInt32BE(digest[digest.length - 1] & 15) & 0x7fffffff) %
    1_000_000
  )
    .toString()
    .padStart(6, "0");
  await page.keyboard.insertText(token);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Doğrula" })).toBeFocused();

  const sessionPath = "/api/v1/identity/session";
  const signedOutResponse = await request.get(app.base + sessionPath);
  expect(signedOutResponse.status()).toBe(401);
  const { promise: waitForSignIn, resolve: releaseSessionResponse } =
    Promise.withResolvers<void>();
  await page.route(
    "**" + sessionPath,
    async (route) => {
      await waitForSignIn;
      await route.fulfill({ response: signedOutResponse });
    },
    { times: 1 },
  );
  const sessionRequested = page.waitForRequest("**" + sessionPath);
  const sessionResponse = page.waitForResponse("**" + sessionPath);
  try {
    await page.evaluate((path) => {
      void fetch(path);
    }, sessionPath);
    await sessionRequested;
    await page.keyboard.press("Enter");
    await expect(content).toBeVisible();
  } finally {
    releaseSessionResponse();
  }
  expect((await sessionResponse).status()).toBe(401);
  const releaseEvent = "test:release-inventory-revalidation";
  await page.evaluate((eventName) => {
    const browserFetch = window.fetch.bind(window);
    const { promise, resolve } = Promise.withResolvers<void>();
    document.addEventListener(eventName, () => resolve(), { once: true });

    // Bekletme yalnız geri dönülecek belgeye ve tarayıcının gerçek yanıtına uygulanır.
    window.fetch = async (...args) => {
      const response = await browserFetch(...args);
      if (args[0] === "/api/v1/inventory-preview") {
        document.documentElement.dataset.revalidationStatus = String(
          response.status,
        );
        await promise;
      }
      return response;
    };
  }, releaseEvent);
  await page.goto(app.base + "/envanter?visit=2");
  await expect(content).toBeVisible();
  await contrast();
  await page.keyboard.press("Tab");
  const logout = page.getByRole("button", { name: "Oturumu kapat" });
  await expect(logout).toBeFocused();
  await expect(logout).toHaveCSS("outline-color", "rgb(16, 91, 182)");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Oturum aç" })).toBeVisible();
  try {
    await page.goBack({ waitUntil: "commit" });
    const restoredDocument = page.locator("html");
    await expect(restoredDocument).toHaveAttribute(
      "data-restored-from-history",
      "true",
    );
    await expect(restoredDocument).toHaveAttribute(
      "data-revalidation-status",
      "401",
    );
    await expect(restoredDocument).toHaveAttribute(
      "data-inventory-present-on-restore",
      "false",
    );
    await expect(page.getByRole("status")).toHaveText("İşlem sürüyor…");
    await expect(content).toHaveCount(0);
  } finally {
    await page.evaluate((eventName) => {
      document.dispatchEvent(new Event(eventName));
    }, releaseEvent);
  }
  await expect(page.getByRole("heading", { name: "Oturum aç" })).toBeVisible();
  await expect(content).toHaveCount(0);
  await page.goForward({ waitUntil: "commit" });
  await expect(page.getByRole("heading", { name: "Oturum aç" })).toBeVisible();
  await expect(content).toHaveCount(0);
});
