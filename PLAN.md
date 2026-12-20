# PLAN

## Deferred

- [ ] Profile and reduce `./test` wall time without weakening its independent unit, CLI, package, or static-analysis controls. Deferred at owner request 2026-10-21. Curiosity poke: avoid paying separately for equivalent compilation or analysis evidence.

## Recent Completed

- [x] Verify the native CLI and browser example, fix a busy database read during result printing, and publish the [interactive README](https://pmarreck.github.io/fsearch/README.html). Confirmed live desktop, mobile, reset and fallback behavior. (id: 01a293cc8743770a9d02e9f093e3c5ce, impact: 5, exposure: 8, upfront: 5, carrying: 3, done: 2026-12-20T11:01:00-05:00, commit: bc593738)

- [x] Review documentation and data contracts. Retain the existing GLib settings, binary index, JSON inspection output and TSV history; document their roles without migrating user data. (id: 01a29400a7ed7b0bbb59db973e5c6d09, impact: 5, exposure: 6, upfront: 2, carrying: 1, done: 2026-12-20T10:10:03-05:00)

- [x] Repoint stale dirtree notes and annotate all 324 entries visible in the default tree. Completed 2026-10-21 14:31 EDT.
- [x] Classify and remove the obsolete historical translation patch from the inbox. Completed 2026-10-21 14:24 EDT.
- [x] Correct the canonical Mechatron Prime CI badge and record replacement-coverage gaps for the disabled legacy workflow. Completed 2026-10-21 14:18 EDT.
- [x] Retire the handled historical CI receipt from the tracked inbox. Completed 2026-10-14 14:55 EDT.
- [x] Add the exact-commit Mechatron Prime CI target manifest and prove each declared flake target locally. Completed 2026-10-14 14:47 EDT.
- [x] Document `FSEARCH_UI=CLI` and `--gui`/`--cli` frontend selection in the live command-line help. Completed 2026-07-24 13:00 EDT.
- [x] Prevent exported caller shell functions from crossing the isolated-test boundary. Completed 2026-07-24 13:00 EDT.
- [x] Add one shared GUI/CLI database-refresh policy with auto, always, and never modes. Completed 2026-07-22 22:00 EDT.
