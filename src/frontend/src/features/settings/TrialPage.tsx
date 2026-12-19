import tr from "../../shared/tr.json";
import { useTrial } from "./useTrial";
const version = "v0.1.0";
export function TrialPage() {
  const { trial, error, pending, saving, action } = useTrial();
  const status = pending ? "busy" : error ? "error" : trial ? "success" : "empty";
  const title = pending
    ? saving
      ? tr.saving
      : tr.wait
    : error
      ? tr.error
      : trial
        ? tr.success
        : tr.empty;
  const label = error ? tr.retry : trial ? tr.refresh : tr.create;
  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between">
          <strong>
            <svg
              aria-hidden="true"
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M16 2 29 9v14l-13 7L3 23V9zM3 9l13 7 13-7M16 16v14M10 6l13 7v5" />
            </svg>
            {tr.brand}
          </strong>
          <span>{tr.product}</span>
        </div>
      </header>
      <main className="wrap">
        <p className="eyebrow">{tr.section}</p>
        <h1>{tr.title}</h1>
        <p className="intro">{tr.intro}</p>
        <div className="columns">
          <section aria-labelledby="status" data-status={status}>
            <div role="status" aria-atomic="true">
              <div className="icon" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path
                    d={
                      pending
                        ? "M12 3a9 9 0 1 1-9 9M12 7v5l4 2"
                        : error
                          ? "M12 3 2 21h20L12 3zM12 10v4m0 3v.1"
                          : trial
                            ? "M4 12l5 5L20 6"
                            : "M4 4h16v16H4zM8 12h8M12 8v8"
                    }
                  />
                </svg>
              </div>
              <h2 id="status">{title}</h2>
              {!pending && <p>{error ?? (trial ? tr.successText : tr.emptyText)}</p>}
              {!pending && !error && trial && (
                <dl>
                  <dt>{tr.id}</dt>
                  <dd>
                    <code>{trial.id}</code>
                  </dd>
                  <dt>{tr.date}</dt>
                  <dd>
                    <time dateTime={trial.createdAt}>
                      {new Intl.DateTimeFormat("tr-TR", {
                        dateStyle: "long",
                        timeStyle: "medium",
                        timeZone: "Europe/Istanbul",
                      }).format(new Date(trial.createdAt))}{" "}
                      (UTC+3)
                    </time>
                  </dd>
                </dl>
              )}
            </div>
            <button type="button" aria-disabled={pending} onClick={action}>
              {pending ? title : label}
              {!pending && <span aria-hidden="true">→</span>}
            </button>
          </section>
          <aside>
            <h2>{tr.context}</h2>
            <dl>
              {[
                [tr.area, tr.local],
                [tr.type, tr.synthetic],
                [tr.version, version],
              ].map(([key, value]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <small>{tr.note}</small>
          </aside>
        </div>
      </main>
    </>
  );
}
