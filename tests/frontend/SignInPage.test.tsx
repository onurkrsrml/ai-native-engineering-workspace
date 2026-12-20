import { fireEvent, render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, it, vi } from "vitest";
import { SignInPage } from "../../src/frontend/src/features/identity/SignInPage";
import { server } from "./setup";

const origin = "https://127.0.0.1:8443/api/v1/identity/";
const failure = "Giriş doğrulanamadı. Yeniden deneyin.";

function enterCredentials() {
  fireEvent.change(screen.getByLabelText("Kullanıcı adı"), {
    target: { value: "sentetik-kullanici" },
  });
  fireEvent.change(screen.getByLabelText("Parola"), {
    target: { value: "yalıtılmış-test-girdisi" },
  });
  fireEvent.submit(
    screen.getByRole("button", { name: "Oturum aç" }).closest("form")!,
  );
}

it.each(["unknown", "password", "locked"])(
  "ortak hata ve yeniden deneme %s",
  async () => {
    server.use(
      http.post(origin + "sign-in", () =>
        HttpResponse.json({}, { status: 401 }),
      ),
    );
    render(<SignInPage onSignedIn={vi.fn()} />);
    enterCredentials();
    expect((await screen.findByRole("alert")).textContent).toBe(failure);
    expect(
      screen.getByLabelText("Kullanıcı adı").getAttribute("aria-describedby"),
    ).toBe("sign-in-error");
    expect(screen.getByLabelText("Parola").getAttribute("aria-invalid")).toBe(
      "true",
    );
    expect(
      screen
        .getByRole("button", { name: "Oturum aç" })
        .getAttribute("aria-disabled"),
    ).toBe("false");
  },
);

it("parola ve kod gönderilirken aynı form ikinci kez gönderilemez", async () => {
  let passwords = 0;
  let codes = 0;
  let releasePassword!: () => void;
  let releaseCode!: () => void;
  const passwordGate = new Promise<void>((resolve) => {
    releasePassword = resolve;
  });
  const codeGate = new Promise<void>((resolve) => {
    releaseCode = resolve;
  });
  server.use(
    http.post(origin + "sign-in", async ({ request }) => {
      expect(request.headers.get("X-Inventory-Action")).toBe("submit");
      passwords++;
      await passwordGate;
      return HttpResponse.json({ requiresVerification: true });
    }),
    http.post(origin + "verification", async () => {
      if (++codes === 1) {
        await codeGate;
        return HttpResponse.json({}, { status: 401 });
      }
      return HttpResponse.json({ requiresVerification: false });
    }),
  );
  const signedIn = vi.fn();
  render(<SignInPage onSignedIn={signedIn} />);
  enterCredentials();
  let pending = await screen.findByRole("button", { name: "İşlem sürüyor…" });
  expect(pending.getAttribute("aria-disabled")).toBe("true");
  fireEvent.submit(pending.closest("form")!);
  releasePassword();
  const code = await screen.findByLabelText("Doğrulama kodu");
  expect(document.activeElement).toBe(code);
  expect(passwords).toBe(1);
  fireEvent.change(code, { target: { value: "123456" } });
  fireEvent.submit(code.closest("form")!);
  pending = await screen.findByRole("button", { name: "İşlem sürüyor…" });
  expect(pending.getAttribute("aria-disabled")).toBe("true");
  fireEvent.submit(pending.closest("form")!);
  releaseCode();
  expect((await screen.findByRole("alert")).textContent).toBe(failure);
  expect(code.getAttribute("aria-describedby")).toBe("sign-in-error");
  expect(codes).toBe(1);
  fireEvent.submit(code.closest("form")!);
  await vi.waitFor(() => expect(signedIn).toHaveBeenCalledTimes(1));
});

it("kod adımından girişe dönülebilir", async () => {
  server.use(
    http.post(origin + "sign-in", () =>
      HttpResponse.json({ requiresVerification: true }),
    ),
  );
  render(<SignInPage onSignedIn={vi.fn()} />);
  enterCredentials();
  fireEvent.click(await screen.findByRole("button", { name: "Girişe dön" }));
  expect(screen.queryByLabelText("Doğrulama kodu")).toBeNull();
  expect(screen.getByLabelText("Kullanıcı adı")).toBeTruthy();
});
