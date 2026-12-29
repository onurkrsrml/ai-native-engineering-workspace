import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { accessApi, AccessError } from "../identity/accessApi";
import { SignInPage } from "../identity/SignInPage";
import tr from "../../shared/tr.json";

const labels = tr.access;
type View =
  | { kind: "check" | "sign-in" | "expired" | "denied" | "error" }
  | { kind: "inventory"; content: string };

export function InventoryPage() {
  const [view, setView] = useState<View>({ kind: "check" });
  const [signingOut, setSigningOut] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const generation = useRef(0);
  const exiting = useRef(false);

  const showSignIn = useCallback((expired: boolean) => {
    if (location.pathname !== "/oturum-ac") history.replaceState(null, "", "/oturum-ac");
    setView({ kind: expired ? "expired" : "sign-in" });
  }, []);

  const check = useCallback(async () => {
    const version = ++generation.current;
    if (exiting.current) return;
    setView({ kind: "check" });
    try {
      const preview = await accessApi.inventory();
      if (version !== generation.current) return;
      if (location.pathname !== "/envanter") history.replaceState(null, "", "/envanter");
      setView({ kind: "inventory", content: preview.content });
    } catch (error) {
      if (version !== generation.current) return;
      if (error instanceof AccessError && error.status === 401)
        showSignIn(error.code === "session_expired");
      else
        setView({
          kind: error instanceof AccessError && error.status === 403 ? "denied" : "error",
        });
    }
  }, [showSignIn]);

  useEffect(() => {
    const refresh = () => void check();
    const hide = () => {
      ++generation.current;
      flushSync(() => setView({ kind: "check" }));
    };
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) refresh();
    };
    refresh();
    window.addEventListener("popstate", refresh);
    window.addEventListener("pageshow", restore);
    window.addEventListener("pagehide", hide);
    return () => {
      ++generation.current;
      window.removeEventListener("popstate", refresh);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("pagehide", hide);
    };
  }, [check]);

  async function signOut() {
    if (exiting.current) return;
    exiting.current = true;
    ++generation.current;
    setSigningOut(true);
    setSignOutFailed(false);
    try {
      await accessApi.signOut();
      showSignIn(false);
    } catch {
      setSignOutFailed(true);
    } finally {
      exiting.current = false;
      setSigningOut(false);
    }
  }

  return (
    <main className="wrap">
      {view.kind === "check" && <p role="status">{labels.waiting}</p>}
      {(view.kind === "sign-in" || view.kind === "expired") && (
        <>
          {view.kind === "expired" && <p role="status">{labels.expired}</p>}
          <SignInPage onSignedIn={() => void check()} />
        </>
      )}
      {view.kind === "error" && (
        <section>
          <p role="alert">{labels.unavailable}</p>
          <button onClick={() => void check()}>{labels.retry}</button>
        </section>
      )}
      {(view.kind === "inventory" || view.kind === "denied") && (
        <section aria-labelledby="inventory-heading">
          <h1 id="inventory-heading">{labels.inventory}</h1>
          {view.kind === "inventory" && !signingOut && !signOutFailed && <p>{view.content}</p>}
          {view.kind === "denied" && <p role="alert">{labels.denied}</p>}
          {signOutFailed && <p role="alert">{labels.unavailable}</p>}
          <button onClick={() => void signOut()} aria-disabled={signingOut}>
            {signingOut ? labels.waiting : labels.signOut}
          </button>
        </section>
      )}
    </main>
  );
}
