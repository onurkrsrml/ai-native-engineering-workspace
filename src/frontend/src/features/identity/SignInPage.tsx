import { useEffect, useRef, useState, type FormEvent } from "react";
import { accessApi } from "./accessApi";
import tr from "../../shared/tr.json";

const labels = tr.access;

export function SignInPage({ onSignedIn }: { onSignedIn: () => void }) {
  const [verification, setVerification] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const submitting = useRef(false);
  const codeInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (verification) codeInput.current?.focus();
  }, [verification]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setFailed(false);
    const data = new FormData(event.currentTarget);
    try {
      const result = verification
        ? await accessApi.verify(String(data.get("code")))
        : await accessApi.signIn(String(data.get("account")), String(data.get("password")));
      if (result.requiresVerification) setVerification(true);
      else onSignedIn();
    } catch {
      setFailed(true);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const errorAttributes = {
    "aria-invalid": failed || undefined,
    "aria-describedby": failed ? "sign-in-error" : undefined,
  };

  return (
    <section aria-labelledby="sign-in-heading" className="access-card">
      <h1 id="sign-in-heading">{verification ? labels.verification : labels.signIn}</h1>
      <form key={String(verification)} onSubmit={(event) => void submit(event)} aria-busy={busy}>
        {verification ? (
          <div className="access-field">
            <label htmlFor="access-code">{labels.code}</label>
            <input
              id="access-code"
              name="code"
              ref={codeInput}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              maxLength={6}
              {...errorAttributes}
            />
          </div>
        ) : (
          <>
            <div className="access-field">
              <label htmlFor="access-account">{labels.account}</label>
              <input
                id="access-account"
                name="account"
                autoComplete="username"
                required
                maxLength={256}
                {...errorAttributes}
              />
            </div>
            <div className="access-field">
              <label htmlFor="access-password">{labels.password}</label>
              <input
                id="access-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={1024}
                {...errorAttributes}
              />
            </div>
          </>
        )}
        {failed && (
          <p className="access-error" role="alert" id="sign-in-error">
            {labels.signInError}
          </p>
        )}
        <button type="submit" aria-disabled={busy}>
          {busy ? labels.waiting : verification ? labels.verify : labels.signIn}
        </button>
        {verification && (
          <button
            type="button"
            aria-disabled={busy}
            onClick={() => {
              if (submitting.current) return;
              setFailed(false);
              setVerification(false);
            }}
          >
            {labels.startAgain}
          </button>
        )}
      </form>
    </section>
  );
}
