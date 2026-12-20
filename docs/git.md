# Git

## Branching
- `feature/<spec-no>-<short-name>` — **no branch without a spec.** Also for CHANGE-lane mini-specs.
- Refactors: `refactor/<spec-no>-<short-name>` (mini-spec with Changed behavior = none).
- Fixes: `fix/<report-id>-<short-name>` (bug fixes carry a report, not a spec number);
  incidents: `incident/<date>-<short-name>`; trivial changes: `trivial/<short-name>` (see below).
- Bootstrap: `chore/bootstrap` — the bootstrap output (`workflows/bootstrap.md`), merged like
  any branch.

## Commits
- Conventional Commits, with a plan reference: `feat(catalog): paging endpoint [plan 0001/3]`.
  Review fixes name their fix round instead of the step:
  `fix(catalog): empty page size [plan 0001/fix-2]` — the reviewer counts rounds from these
  (R-06 after round 3).
- Agent commits follow the same standard: the agent writes the message, the human approves it
  through the gate before the commit, not one by one — an approved plan covers its
  `[plan NNNN/n]` and `[plan NNNN/fix-k]` commits, the ship approval the ship commit. Every
  message stays visible in the branch and the PR. Lite and strict alike.
- Only `./scripts/check`'s own exit code gates a commit or a push. Never pipe its output into
  another command in the chain that decides it: in `./scripts/check | grep … && git commit` the
  chain takes grep's exit code, so a red check commits. Keep the output aside and gate on check
  alone: `./scripts/check > check.log 2>&1 && git commit …` (then show `check.log`).
- Commit named paths only: `git commit -- <paths>`, never `git add -A`, `git add .` or
  `commit -a`. Another session or tool may have written or staged files in the same tree.

## Spec and ADR numbers
- A new spec or ADR number comes from `./scripts/number spec|adr`, never from "the highest + 1"
  on your branch: two people branching from the same `main` would both take it. The script
  reserves the number as the tag `spec/NNNN` or `adr/NNNN` on the shared remote (any git host);
  the server refuses a tag that exists, so a number is given out once.
- The tags are reservations: never deleted (an abandoned number stays a gap), never moved, never
  pushed with `--tags`. CI does not run for them: `.github/workflows/check.yml` ignores `spec/**`
  and `adr/**`; on another host, exclude those tags from the pipeline the same way.
- Offline, `--offline` takes a local number without reserving it. doctor's number check (CI,
  against the pull request's target) catches a collision; it sees the target as it was when CI
  last ran, so require branches to be up to date before merge where the host offers it. On GitHub
  the target is `origin/$GITHUB_BASE_REF`; on another host set `ANEW_TARGET_REF` to the target
  branch's tip (e.g. `origin/main`) for `./scripts/doctor --strict`.

## Forbidden
- Direct commits to the default branch.
- Force push, history rewriting on shared branches. Undo = `git revert` (see recovery R-11).

## Trivial changes
Seçenek 1 uygulanır. Yalnız tek dosyalık yazım veya etiket düzeltmesi için trivial/<short-name> dalında tek dar commit, tam check, PR ve bir bağımsız inceleyici onayı gerekir. Spec ve plan gerekmez. İkinci dosya, yeni test, davranış, güvenlik, doğrulama, veritabanı, API, ortak kod veya kabul kriteri değişikliği yeniden sınıflandırılır.

## Pull requests
Kısa ömürlü dallar main üzerinden açılır. Kalıcı develop kullanılmaz. Conventional Commits kapsamı İngilizce, açıklama Türkçedir. Örnek `feat(asset): varlık kaydını ekle [plan 0001/1]`. PR kontrol listesi, güncel dal, bağımsız inceleme, kritik bulguların çözümü, tam yeşil CI ve insan teslim onayı gerekir. Squash merge sonrası birleşen çalışma dalı temizlenir. main doğrudan ve zorla göndermeye karşı korunmalıdır.

## CI/CD
Hedef GitHub Actions ile her dal gönderiminde doğrulama, PR'da tam kalite kontrolü, main birleşiminde sürüm ve Docker imajı üretimi, test ortamına otomatik dağıtımdır. Üretim dağıtımı ve migration insan onaylıdır. Önceki kararlı sürüme dönüş planı hazırlanır. SemVer ve değişiklik geçmişi kullanılır. İlk çalışan iskelet 0.1.0, ilk kararlı üretim 1.0.0 hedefidir. Bu hedefler depo ayarlarının veya dağıtımın etkin olduğunu göstermez.
